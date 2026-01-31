# Project Finder for Raycast

Quickly browse and open your projects in your preferred IDE.

## Features

- Scans configured directories for project folders
- Two-step flow: select project, then pick editor
- Projects sorted alphabetically
- Shows parent directory for each project
- Supports Cursor, VS Code, Zed, Xcode, and Terminal

## Setup

1. Add a 512x512 PNG icon named `extension-icon.png` in the `assets/` folder
2. Install dependencies and run in development mode:

```bash
cd raycast-extension
npm install
npm run dev
```

3. Configure your project directories in Raycast preferences

## Configuration

In Raycast preferences for this extension:

- **Project Directories**: Comma-separated list of directories (e.g., `~/projects, ~/work`)

## Adding More Editors

Edit `src/index.tsx` and add entries to the `EDITORS` array with the app's bundle ID.

To find an app's bundle ID:
```bash
osascript -e 'id of app "App Name"'
```
