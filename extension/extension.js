const vscode = require('vscode');
const path = require('path');
const fsp = require('fs/promises');
const fs = require('fs');
const {
  FS_FILENAME,
  scanTree,
  scanPanelTree,
  validateFs,
  applyTree
} = require(fs.existsSync(path.join(__dirname, 'core.js')) ? './core' : '../src/core');

class FsTreeProvider {
  constructor() {
    this._onDidChangeTreeData = new vscode.EventEmitter();
    this.onDidChangeTreeData = this._onDidChangeTreeData.event;
    this.items = [];
  }

  refresh(items) {
    this.items = items;
    this._onDidChangeTreeData.fire();
  }

  getTreeItem(element) {
    const collapsible = element.isDir
      ? vscode.TreeItemCollapsibleState.Collapsed
      : vscode.TreeItemCollapsibleState.None;
    const item = new vscode.TreeItem(element.label, collapsible);
    item.description = element.inFsFile
      ? element.relPath
      : `${element.relPath} (not in .fs)`;
    item.contextValue = element.isDir ? 'fsDir' : 'fsFile';
    return item;
  }

  getChildren(element) {
    const parentPrefix = element ? element.relPath + '/' : '';
    const depth = element ? element.relPath.split('/').length : 0;

    return this.items
      .filter((entry) => {
        const parts = entry.relPath.split('/');
        if (parts.length !== depth + 1) return false;
        return parentPrefix ? entry.relPath.startsWith(parentPrefix) : true;
      })
      .map((entry) => ({
        relPath: entry.relPath,
        label: entry.relPath.split('/').pop(),
        isDir: entry.isDir,
        inFsFile: entry.inFsFile
      }));
  }
}

function insertNodeIntoFs(content, parentRelPath, name, isDir) {
  const cleanName = name.trim().replace(/^\/+|\/+$/g, '');
  if (!cleanName) throw new Error('Name cannot be empty.');
  if (cleanName.includes('/')) throw new Error('Enter a single folder or file name.');

  const lines = content ? content.split(/\r?\n/) : [];
  if (lines.length === 1 && lines[0] === '') lines.length = 0;

  if (!parentRelPath) {
    const entryLine = `${cleanName}${isDir ? '/' : ''}`;
    lines.push(entryLine);
    return lines.join('\n') + '\n';
  }

  const parts = parentRelPath.split('/');
  const parentDepth = parts.length - 1;
  const parentIndent = '  '.repeat(parentDepth);
  const parentLabel = `${parts[parts.length - 1]}/`;

  // Match the parent line in order along its ancestor chain
  let searchFrom = 0;
  let parentIdx = -1;
  for (let d = 0; d < parts.length; d++) {
    const expectedIndent = '  '.repeat(d);
    const expectedName = d === parts.length - 1 ? `${parts[d]}/` : `${parts[d]}/`;
    let found = -1;
    for (let i = searchFrom; i < lines.length; i++) {
      const clean = lines[i].replace(/\r$/, '');
      if (!clean.trim() || clean.trimStart().startsWith('#')) continue;
      const spaces = (clean.match(/^ */) || [''])[0].length;
      if (spaces < d * 2 && d > 0) break;
      if (spaces === d * 2 && clean.trim() === expectedName) {
        found = i;
        break;
      }
    }
    if (found === -1) {
      throw new Error(`Parent "${parentRelPath}" not found in ${FS_FILENAME}.`);
    }
    searchFrom = found + 1;
    if (d === parts.length - 1) parentIdx = found;
  }

  const childIndent = '  '.repeat(parentDepth + 1);
  let insertAt = parentIdx + 1;
  while (insertAt < lines.length) {
    const clean = lines[insertAt].replace(/\r$/, '');
    if (!clean.trim()) {
      insertAt++;
      continue;
    }
    const spaces = (clean.match(/^ */) || [''])[0].length;
    if (spaces <= parentIndent.length) break;
    insertAt++;
  }

  lines.splice(insertAt, 0, `${childIndent}${cleanName}${isDir ? '/' : ''}`);
  return lines.join('\n') + '\n';
}

function removeNodeFromFs(content, targetRelPath) {
  const parts = targetRelPath.split('/');
  const targetDepth = parts.length - 1;
  const targetIndent = targetDepth * 2;
  const lines = content.split(/\r?\n/);

  let searchFrom = 0;
  let startIdx = -1;
  for (let d = 0; d < parts.length; d++) {
    const expectedName = parts[d];
    let found = -1;
    for (let i = searchFrom; i < lines.length; i++) {
      const clean = lines[i].replace(/\r$/, '');
      if (!clean.trim() || clean.trimStart().startsWith('#')) continue;
      const spaces = (clean.match(/^ */) || [''])[0].length;
      if (spaces < d * 2 && d > 0) break;
      const name = clean.trim().replace(/\/$/, '');
      if (spaces === d * 2 && name === expectedName) {
        found = i;
        break;
      }
    }
    if (found === -1) {
      throw new Error(`"${targetRelPath}" not found in ${FS_FILENAME}.`);
    }
    searchFrom = found + 1;
    if (d === parts.length - 1) startIdx = found;
  }

  let endIdx = startIdx + 1;
  while (endIdx < lines.length) {
    const clean = lines[endIdx].replace(/\r$/, '');
    if (!clean.trim()) {
      endIdx++;
      continue;
    }
    const spaces = (clean.match(/^ */) || [''])[0].length;
    if (spaces <= targetIndent) break;
    endIdx++;
  }

  lines.splice(startIdx, endIdx - startIdx);
  const out = lines.join('\n').replace(/\n+$/, '');
  return out ? out + '\n' : '';
}

function activate(context) {
  const folders = vscode.workspace.workspaceFolders;
  if (!folders || !folders.length) return;

  const rootDir = folders[0].uri.fsPath;
  const fsFilePath = path.join(rootDir, FS_FILENAME);
  const fsUri = vscode.Uri.file(fsFilePath);
  const provider = new FsTreeProvider();
  const diagnostics = vscode.languages.createDiagnosticCollection('folderstruct');

  vscode.window.registerTreeDataProvider('folderStructTree', provider);

  const updateDiagnostics = (content) => {
    const { errors, items } = validateFs(content);
    const diags = errors.map((e) => {
      const lineIdx = Math.max(0, e.line - 1);
      const range = new vscode.Range(lineIdx, 0, lineIdx, 200);
      const indentMatch = e.right.match(/^ */);
      const spaces = indentMatch ? indentMatch[0].length : 0;
      const msg = `${e.message} Right: ${e.right.trimStart()} (indent ${spaces} spaces)`;
      return new vscode.Diagnostic(range, msg, vscode.DiagnosticSeverity.Error);
    });
    diagnostics.set(fsUri, diags);
    return { errors, items };
  };

  const reloadTree = async () => {
    let fsItems = [];
    try {
      const content = await fsp.readFile(fsFilePath, 'utf8');
      const parsed = updateDiagnostics(content);
      fsItems = parsed.items;
    } catch {
      diagnostics.delete(fsUri);
    }

    const panelItems = await scanPanelTree(rootDir, 2);
    const byPath = new Map();

    for (const item of panelItems) {
      byPath.set(item.relPath, { ...item, inFsFile: false });
    }
    for (const item of fsItems) {
      byPath.set(item.relPath, { ...item, inFsFile: true });
    }

    provider.refresh(Array.from(byPath.values()));
  };

  const writeAndSync = async (content) => {
    const { valid } = updateDiagnostics(content);
    if (!valid) {
      vscode.window.showErrorMessage(`Fix syntax errors in ${FS_FILENAME} before syncing.`);
      return;
    }
    await fsp.writeFile(fsFilePath, content, 'utf8');
    const res = await applyTree(rootDir, content, { deleteMissing: true });
    await reloadTree();
    vscode.window.setStatusBarMessage(
      `${FS_FILENAME}: +${res.created.files.length} / -${res.deleted.files.length} files, -${res.deleted.dirs.length} dirs`,
      3500
    );
  };

  const addNode = async (element, isDir) => {
    const parentRel = element && element.isDir ? element.relPath : '';
    const name = await vscode.window.showInputBox({
      prompt: isDir
        ? `New folder inside ${parentRel || 'root'}`
        : `New file inside ${parentRel || 'root'}`,
      placeHolder: isDir ? 'subproject' : 'index.js'
    });
    if (!name) return;

    try {
      const current = await fsp.readFile(fsFilePath, 'utf8').catch(() => '');
      const updated = insertNodeIntoFs(current, parentRel, name, isDir);
      await writeAndSync(updated);
    } catch (err) {
      vscode.window.showErrorMessage(err.message);
    }
  };

  const changeWatcher = vscode.workspace.onDidChangeTextDocument((event) => {
    if (path.resolve(event.document.fileName) !== path.resolve(fsFilePath)) return;
    updateDiagnostics(event.document.getText());
  });

  const generateCmd = vscode.commands.registerCommand('folderStruct.generateFs', async () => {
    try {
      const content = await scanTree(rootDir);
      await fsp.writeFile(fsFilePath, content, 'utf8');
      await reloadTree();
      vscode.window.showInformationMessage(`Generated ${FS_FILENAME}`);
    } catch (err) {
      vscode.window.showErrorMessage(`folderstruct generate failed: ${err.message}`);
    }
  });

  const syncCmd = vscode.commands.registerCommand('folderStruct.syncFs', async () => {
    try {
      const content = await fsp.readFile(fsFilePath, 'utf8');
      await writeAndSync(content);
    } catch (err) {
      vscode.window.showErrorMessage(`folderstruct sync failed: ${err.message}`);
    }
  });

  const addFolderCmd = vscode.commands.registerCommand('folderStruct.addFolder', (el) =>
    addNode(el, true)
  );
  const addFileCmd = vscode.commands.registerCommand('folderStruct.addFile', (el) =>
    addNode(el, false)
  );
  const deleteNodeCmd = vscode.commands.registerCommand('folderStruct.deleteNode', async (el) => {
    if (!el) return;
    const confirm = await vscode.window.showWarningMessage(
      `Delete "${el.relPath}" from ${FS_FILENAME} and disk?`,
      { modal: true },
      'Delete'
    );
    if (confirm !== 'Delete') return;

    try {
      const current = await fsp.readFile(fsFilePath, 'utf8');
      const updated = removeNodeFromFs(current, el.relPath);
      await writeAndSync(updated);
    } catch (err) {
      vscode.window.showErrorMessage(err.message);
    }
  });

  const saveWatcher = vscode.workspace.onDidSaveTextDocument(async (doc) => {
    if (path.resolve(doc.fileName) !== path.resolve(fsFilePath)) return;
    const content = doc.getText();
    const { valid } = updateDiagnostics(content);
    if (!valid) {
      vscode.window.showErrorMessage(`Fix syntax errors in ${FS_FILENAME} before syncing.`);
      return;
    }
    try {
      const res = await applyTree(rootDir, content, { deleteMissing: true });
      await reloadTree();
      vscode.window.setStatusBarMessage(
        `${FS_FILENAME}: +${res.created.files.length} / -${res.deleted.files.length} files, -${res.deleted.dirs.length} dirs`,
        3500
      );
    } catch (err) {
      vscode.window.showErrorMessage(`folderstruct sync failed: ${err.message}`);
    }
  });

  reloadTree();
  context.subscriptions.push(
    diagnostics,
    changeWatcher,
    generateCmd,
    syncCmd,
    addFolderCmd,
    addFileCmd,
    deleteNodeCmd,
    saveWatcher
  );
}

function deactivate() {}

module.exports = { activate, deactivate };