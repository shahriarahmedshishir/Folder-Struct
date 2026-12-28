#!/usr/bin/env node
const fs = require('fs');
const fsp = require('fs/promises');
const path = require('path');
const { createInterface } = require('readline/promises');
const { FS_FILENAME, scanTree, validateFs, applyTree } = require('./core');

async function confirmDeletion({ type, relPath, dataPaths }) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const kind = type === 'file' ? 'File' : 'Folder';
  const dataText =
    type === 'file' ? '' : ` (${dataPaths.length} file${dataPaths.length === 1 ? '' : 's'} with data)`;

  try {
    const answer = await rl.question(
      `${kind} "${relPath}" contains data${dataText}. Delete it? (y/N) `
    );
    return /^y(?:es)?$/i.test(answer.trim());
  } finally {
    rl.close();
  }
}

async function main() {
  const [, , cmd, arg] = process.argv;
  const cwd = process.cwd();
  const defaultFile = path.join(cwd, FS_FILENAME);
  const targetFile = arg ? path.resolve(cwd, arg) : defaultFile;

  if (cmd === 'init') {
    const content = await scanTree(cwd);
    await fsp.writeFile(defaultFile, content, 'utf8');
    console.log(`Wrote ${FS_FILENAME}`);
    return;
  }

  if (cmd === 'check') {
    const content = await fsp.readFile(targetFile, 'utf8');
    const result = validateFs(content);
    if (result.valid) {
      console.log(`OK: ${path.basename(targetFile)} uses valid 2-space syntax.`);
      return;
    }
    for (const e of result.errors) {
      console.error(`Line ${e.line}: ${e.message}`);
      console.error(`  Wrong: ${e.wrong}`);
      console.error(`  Right: ${e.right}`);
    }
    process.exitCode = 1;
    return;
  }

  if (cmd === 'sync') {
    const content = await fsp.readFile(targetFile, 'utf8');
    const res = await applyTree(cwd, content, {
      deleteMissing: true,
      confirmDeletion
    });
    console.log(
      `Synced (+${res.created.files.length} / -${res.deleted.files.length} files, -${res.deleted.dirs.length} dirs).`
    );
    return;
  }

  if (cmd === 'watch') {
    let timer = null;
    let busy = false;
    let pending = false;
    const watchDir = path.dirname(targetFile);
    const watchName = path.basename(targetFile);

    const runSync = async () => {
      if (busy) {
        pending = true;
        return;
      }
      busy = true;
      try {
        const content = await fsp.readFile(targetFile, 'utf8');
        const res = await applyTree(cwd, content, {
          deleteMissing: true,
          confirmDeletion
        });
        if (res.created.files.length) console.log(`Created files: ${res.created.files.join(', ')}`);
        if (res.deleted.files.length) console.log(`Deleted files: ${res.deleted.files.join(', ')}`);
        if (res.deleted.dirs.length) console.log(`Deleted dirs: ${res.deleted.dirs.join(', ')}`);
      } catch (err) {
        console.error(err.message);
      } finally {
        busy = false;
        if (pending) {
          pending = false;
          clearTimeout(timer);
          timer = setTimeout(runSync, 1000);
        }
      }
    };

    console.log(
      `Watching ${watchName} (waits for edits to settle before create/delete sync)...`
    );
    await runSync();

    fs.watch(watchDir, (_, filename) => {
      const changedName = filename ? filename.toString() : '';
      if (changedName && changedName !== watchName) return;
      clearTimeout(timer);
      timer = setTimeout(runSync, 1000);
    });
    return;
  }

  console.log(`Usage: folderstruct <init|check|sync|watch> [${FS_FILENAME}]`);
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});