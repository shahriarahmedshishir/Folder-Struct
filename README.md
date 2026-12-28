# FolderStruct

**A CLI tool and VS Code extension for two-way synchronization between a plain-text `folderstruct.fs` specification and your project's live filesystem.**

[![GitHub](https://img.shields.io/badge/GitHub-FolderStruct-black?logo=github)](https://github.com/shahriarahmedshishir/Folder-Struct)
[![npm version](https://img.shields.io/npm/v/folderstruct)](https://www.npmjs.com/package/folderstruct)
[![VS Code Extension](https://img.shields.io/badge/VS%20Code-Extension-blue?logo=visualstudiocode)](https://marketplace.visualstudio.com/items?itemName=shishir.folder-struct)

FolderStruct makes managing project structures simple. Define your folders and files in a single text file, and let FolderStruct synchronize that specification with your actual filesystem.

Whether you're starting a new project, documenting an existing codebase, or reorganizing your project structure, FolderStruct provides a simple and readable way to manage it.

## Features

- **Two-way synchronization:** Generate `folderstruct.fs` from an existing directory or use the specification to create and remove filesystem entries.
- **Strict indentation validation:** Enforces exactly 2 spaces per nesting level.
- **Automatic ignores:** Excludes `node_modules`, `.git`, `.DS_Store`, and common build artifacts during scans.
- **Live VS Code diagnostics:** Detects invalid indentation and syntax directly in the editor.
- **Interactive VS Code sidebar:** Browse the project tree, including folders and files not listed in `folderstruct.fs`.
- **Sidebar management:** Create folders, create files, delete items, and trigger synchronization directly from the Activity Bar.
- **Simple plain-text format:** No JSON, YAML, or complicated configuration required.

---

# Part 1: Understanding `folderstruct.fs`

FolderStruct uses a file named `folderstruct.fs` to describe your project's directory structure.

## Syntax Rules

1. **Indentation:** Exactly 2 spaces per nesting level (`0`, `2`, `4`, `6`, etc.).
2. **Folders:** Must end with `/`.
3. **Files:** Must not end with `/`.
4. **Tabs:** Not allowed.
5. **Nesting:** Every nested item must belong to a valid parent folder.

## Example

```text
src/
  core.js
  cli.js
  utils/
    helpers.js
  components/
    Header.jsx
    Footer.jsx
public/
  index.html
package.json
README.md
```

This specification represents the following filesystem:

```text
project/
├── src/
│   ├── core.js
│   ├── cli.js
│   ├── utils/
│   │   └── helpers.js
│   └── components/
│       ├── Header.jsx
│       └── Footer.jsx
├── public/
│   └── index.html
├── package.json
└── README.md
```

---

# Part 2: CLI Tool

FolderStruct includes a command-line interface for managing project structures directly from your terminal.

## 1. Installation

### Option A: Install from NPM (Recommended)

Install FolderStruct globally using npm:

```bash
npm install -g folderstruct
```

After installation, verify that the CLI is available:

```bash
folderstruct --help
```

### Option B: Install directly from GitHub

```bash
npm install -g github:shahriarahmedshishir/Folder-Struct
```

### Option C: Install from source

Clone the repository and install its dependencies:

```bash
git clone https://github.com/shahriarahmedshishir/Folder-Struct.git

cd Folder-Struct

npm install

npm install -g .
```

## 2. CLI Commands

### Initialize a project

Generate `folderstruct.fs` from your existing project directory.

```bash
folderstruct init
```

This scans the current directory, excludes configured ignored items, and generates a corresponding structure specification.

### Check syntax

Validate the specification without changing your filesystem.

```bash
folderstruct check
```

Checks indentation, folder/file syntax, and structural validity.

### Synchronize

Apply the specification to your actual filesystem.

```bash
folderstruct sync
```

FolderStruct creates missing directories and files and removes filesystem entries that are no longer represented in the specification.

**Important:** Synchronization can delete files and directories. Review your specification and back up important data before running this command.

### Watch mode

Automatically synchronize whenever `folderstruct.fs` is saved.

```bash
folderstruct watch
```

This is useful when frequently modifying your project structure.

---

## 3. Editing `folderstruct.fs`

You can manage your project structure simply by editing the specification.

### Add a folder

Add a folder name ending with `/`:

```text
src/
  components/
  hooks/
```

### Add a file

Add a filename without a trailing slash:

```text
src/
  components/
    Header.jsx
    Footer.jsx
```

### Remove a folder or file

Remove its entry from `folderstruct.fs`.

For folders, remove their nested entries as well.

### Rename an item

Change the name in the specification.

### Move an item

Change its indentation to move it into another parent folder.

After making changes, run:

```bash
folderstruct check
folderstruct sync
```

---

# Part 3: VS Code Extension

FolderStruct also provides a VS Code extension for managing project structures visually.

## 1. Installation

### Option A: Install from VS Code Marketplace

1. Open Visual Studio Code.
2. Navigate to the Extensions panel (`Ctrl + Shift + X` / `Cmd + Shift + X`).
3. Search for **FolderStruct**.
4. Find FolderStruct by `shishir`.
5. Click **Install**.

[Install FolderStruct from VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=shishir.folder-struct)

### Option B: Download VSIX

You can also download and install the extension manually.

<badge>Version 0.1.1</badge>

[⬇️ Download FolderStruct v0.1.1 (.vsix)](https://github.com/shahriarahmedshishir/Folder-Struct/raw/refs/heads/main/folderstruct-0.1.1.vsix)

### Install Manually

1. Download the `.vsix` file using the link above.
2. Open Visual Studio Code.
3. Open the Extensions panel.
4. Click the three-dot menu (`...`).
5. Select **Install from VSIX...**.
6. Select the downloaded `folderstruct-0.1.1.vsix` file.

### Install Using Terminal

Alternatively, install the extension using the VS Code CLI:

```bash
code --install-extension folderstruct-0.1.1.vsix
```

Make sure you run the command from the directory containing the downloaded file.

## 2. Using the Extension

Once installed, open your project in VS Code.

FolderStruct provides an Activity Bar sidebar where you can browse and manage your project structure.

### Available Features

- **Project Tree:** Browse your complete project directory.
- **Create Folder:** Add new directories.
- **Create File:** Create files inside selected directories.
- **Delete Items:** Remove folders and files.
- **Sync:** Synchronize the filesystem with `folderstruct.fs`.
- **Diagnostics:** Identify invalid syntax and indentation directly inside the editor.
- **Live Updates:** Work with your project structure without constantly switching to the terminal.

The sidebar also displays filesystem items that are not currently listed in `folderstruct.fs`.

---

# Part 4: Recommended Workflow

Here is a typical workflow for using FolderStruct in an existing project.

### Step 1: Open your project

```bash
cd your-project
```

### Step 2: Generate the specification

```bash
folderstruct init
```

### Step 3: Edit the structure

Open `folderstruct.fs` and make the required changes.

### Step 4: Validate the structure

```bash
folderstruct check
```

### Step 5: Apply the changes

```bash
folderstruct sync
```

### Step 6: Automatically synchronize (Optional)

```bash
folderstruct watch
```

---

# Part 5: Ignored Files and Directories

FolderStruct automatically excludes common unnecessary directories and files during filesystem scans.

Examples include:

| Name            | Reason                  |
| --------------- | ----------------------- |
| `node_modules/` | Node.js dependencies    |
| `.git/`         | Git repository metadata |
| `.DS_Store`     | macOS metadata          |
| Build artifacts | Generated build output  |

This keeps `folderstruct.fs` clean and focused on your actual project structure.

The exact ignore list depends on the implementation's configured patterns.

---

# Part 6: Troubleshooting

### Command not found

If your terminal cannot recognize `folderstruct`, verify the global installation:

```bash
npm list -g --depth=0
```

You can also reinstall the package:

```bash
npm install -g folderstruct
```

### Invalid indentation

Make sure:

- You use spaces instead of tabs.
- Each nesting level uses exactly 2 additional spaces.
- You do not skip indentation levels.
- Every nested item has a valid parent folder.

### Files or folders are not appearing

Check that:

- The item exists in `folderstruct.fs`.
- Its indentation is correct.
- Folder names end with `/`.
- You have successfully run `folderstruct sync`.

### Unexpected file deletion

Review `folderstruct.fs` before synchronization. Entries missing from the specification may be removed from the filesystem.

Always keep backups of important project data.

---

# Contributing

Contributions, suggestions, and bug reports are welcome!

If you want to improve FolderStruct:

1. Fork this repository.
2. Create a new feature branch.
3. Make your changes.
4. Test your changes.
5. Submit a Pull Request.

For bugs or feature requests, open an issue on GitHub.

---

# Author

**Shahriar Ahmed Shishir**

- GitHub: [@shahriarahmedshishir](https://github.com/shahriarahmedshishir)
- Repository: [FolderStruct](https://github.com/shahriarahmedshishir/Folder-Struct)
- NPM: [folderstruct](https://www.npmjs.com/package/folderstruct)
- VS Code Marketplace: [FolderStruct](https://marketplace.visualstudio.com/items?itemName=shishir.folder-struct)

---

**If FolderStruct helps you manage your projects, consider giving the repository a ⭐ on GitHub!**
