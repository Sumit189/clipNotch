# ClipNotch

A sleek macOS clipboard history app that reveals smoothly from the MacBook notch area.

## Features

- **Notch Integration** - Hover over the notch area to reveal your clipboard history with a smooth animation
- **Clipboard History** - Automatically stores all copied text and images
- **SQLite Storage** - Persistent local storage that survives app restarts and reboots
- **Expand to View** - Click any item to expand and see the full content
- **Quick Actions** - Copy or delete items with always-visible action buttons
- **Settings** - Configure max items, toggle text/image storage, launch at login
- **Modern UI** - Beautiful dark theme designed to look like the notch is expanding

## Installation

```bash
# Install dependencies
npm install

# Rebuild native modules for Electron
npx electron-rebuild -f -w better-sqlite3

# Run the app
npm start
```

## Usage

1. Launch the app (runs in background with a menu bar icon)
2. Copy any text or image as you normally would
3. Hover your mouse over the MacBook notch area (top center of screen)
4. The clipboard history panel smoothly reveals
5. **Click an item** to expand and view full content
6. **Copy button** (blue) - copies the item back to clipboard
7. **Delete button** (red) - removes the item
8. **Clear All** (trash icon) - deletes all history with confirmation dialog
9. Move your mouse away to hide the panel

## Settings

Access settings by clicking the gear icon:

- **Max items** - Number of items to store (10-500)
- **Store text** - Enable/disable text clipboard tracking
- **Store images** - Enable/disable image clipboard tracking
- **Launch at login** - Start ClipNotch automatically

## Data Storage

Clipboard history is stored in a SQLite database at:
```
~/Library/Application Support/ClipNotch/clipnotch.db
```

## Tech Stack

- Electron 28
- better-sqlite3 for persistent storage
- Pure HTML/CSS/JS renderer

## Project Structure

```
clipNotch/
├── package.json
├── src/
│   ├── main.js          # Electron main process
│   ├── preload.js       # Secure IPC bridge
│   ├── database.js      # SQLite database module
│   └── renderer/
│       ├── index.html   # UI structure
│       ├── styles.css   # Styling & animations
│       └── renderer.js  # UI logic
└── assets/
    └── trayIcon.png     # Menu bar icon
```

## License

MIT
