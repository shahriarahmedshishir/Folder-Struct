# folderstruct

A CLI tool and VS Code extension (`shishir.folder-struct`) for two-way synchronization between a plain-text `folderstruct.fs` specification and your project's live filesystem.

## Overview

- **Two-way sync:** Generate `folderstruct.fs` from an existing directory, or edit `folderstruct.fs` to create and remove folders and files on disk.
- **Strict 2-space syntax:** Enforces `0, 2, 4, 6...` space indentation per nesting level with validation and live VS Code diagnostics.
- **Automatic ignores:** Excludes `node_modules`, `.git`, `.DS_Store`, and common build artifacts during scans.
- **Interactive VS Code sidebar:** Browse the project tree (including folders on disk not listed in `folderstruct.fs`), add folders or files, delete items, and trigger syncs directly from the Activity Bar.

---

## `folderstruct.fs` Syntax Rules

1. **Indentation:** Use exactly **2 spaces per nesting level** (`0`, `2`, `4`, `6`, ...). Tabs and odd space counts fail validation.
2. **Folders:** End folder names with a trailing slash (`/`).
3. **Files:** Write file names without a trailing slash.

### Valid Example

```text
src/
  core.js
  cli.js
  utils/
    helpers.js
package.json
README.md