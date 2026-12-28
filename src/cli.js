#!/usr/bin/env node
const fs = require('fs');
const fsp = require('fs/promises');
const path = require('path');
const { FS_FILENAME, scanTree, validateFs, applyTree } = require('./core');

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
    const res = await applyTree(cwd, content, { deleteMissing: true });
    console.log(
      `Synced (+${res.created.files.length} / -${res.deleted.files.length} files, -${res.deleted.dirs.length} dirs).`
    );
    return;
  }

  if (cmd === 'watch') {
    let timer = null;
    let busy = false;
    const watchDir = path.dirname(targetFile);
    const watchName = path.basename(targetFile);

    const runSync = async () => {
      if (busy) return;
      busy = true;
      try {
        const content = await fsp.readFile(targetFile, 'utf8');
        const res = await applyTree(cwd, content, { deleteMissing: true });
        if (res.created.files.length) console.log(`Created files: ${res.created.files.join(', ')}`);
        if (res.deleted.files.length) console.log(`Deleted files: ${res.deleted.files.join(', ')}`);
        if (res.deleted.dirs.length) console.log(`Deleted dirs: ${res.deleted.dirs.join(', ')}`);
      } catch (err) {
        console.error(err.message);
      } finally {
        busy = false;
      }
    };

    console.log(`Watching ${watchName} (2-space syntax + create/delete on save)...`);
    await runSync();

    fs.watch(watchDir, (_, filename) => {
      if (filename && filename !== watchName) return;
      clearTimeout(timer);
      timer = setTimeout(runSync, 150);
    });
    return;
  }

  console.log(`Usage: folderstruct <init|check|sync|watch> [${FS_FILENAME}]`);
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});