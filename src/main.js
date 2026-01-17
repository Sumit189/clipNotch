const { app, BrowserWindow, screen, ipcMain, clipboard, nativeImage, Tray, Menu } = require('electron');
const path = require('path');
const db = require('./database');

let mainWindow = null;
let tray = null;
let clipboardWatcher = null;
let lastClipboardContent = '';
let isWindowVisible = false;

const NOTCH_WIDTH = 220;
const WINDOW_WIDTH = 380;
const WINDOW_HEIGHT = 480;
const HOVER_ZONE_HEIGHT = 10;

function createWindow() {
  const primaryDisplay = screen.getPrimaryDisplay();
  const { width: screenWidth } = primaryDisplay.workAreaSize;
  
  const windowX = Math.round((screenWidth - WINDOW_WIDTH) / 2);
  
  mainWindow = new BrowserWindow({
    width: WINDOW_WIDTH,
    height: WINDOW_HEIGHT,
    x: windowX,
    y: 0,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: false,
    movable: false,
    hasShadow: true,
    visibleOnAllWorkspaces: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  mainWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  
  hideWindow();
  setupMouseTracking();
}

function safeSend(channel, ...args) {
  try {
    if (mainWindow && !mainWindow.isDestroyed() && mainWindow.webContents && !mainWindow.webContents.isDestroyed()) {
      mainWindow.webContents.send(channel, ...args);
    }
  } catch (e) {}
}

function hideWindow() {
  if (mainWindow && !mainWindow.isDestroyed()) {
    try {
      mainWindow.setIgnoreMouseEvents(true, { forward: true });
    } catch (e) {}
    safeSend('hide-window');
    isWindowVisible = false;
  }
}

function showWindow() {
  if (mainWindow && !mainWindow.isDestroyed() && !isWindowVisible) {
    try {
      mainWindow.setIgnoreMouseEvents(false);
      mainWindow.focus();
    } catch (e) {}
    safeSend('show-window');
    isWindowVisible = true;
  }
}

function setupMouseTracking() {
  const primaryDisplay = screen.getPrimaryDisplay();
  const { width: screenWidth } = primaryDisplay.workAreaSize;
  const notchLeft = (screenWidth - NOTCH_WIDTH) / 2;
  const notchRight = notchLeft + NOTCH_WIDTH;

  setInterval(() => {
    const mousePos = screen.getCursorScreenPoint();
    
    const isInNotchArea = 
      mousePos.x >= notchLeft && 
      mousePos.x <= notchRight && 
      mousePos.y <= HOVER_ZONE_HEIGHT;
    
    const isInWindowArea = 
      mousePos.x >= (screenWidth - WINDOW_WIDTH) / 2 &&
      mousePos.x <= (screenWidth + WINDOW_WIDTH) / 2 &&
      mousePos.y <= WINDOW_HEIGHT;

    if (isInNotchArea && !isWindowVisible) {
      showWindow();
    } else if (!isInWindowArea && isWindowVisible) {
      hideWindow();
    }
  }, 50);
}

function startClipboardWatcher() {
  clipboardWatcher = setInterval(() => {
    const text = clipboard.readText();
    const image = clipboard.readImage();
    
    if (text && text !== lastClipboardContent) {
      lastClipboardContent = text;
      const item = { type: 'text', content: text, timestamp: Date.now() };
      db.addToHistory(item);
      notifyHistoryUpdate();
    } else if (!image.isEmpty()) {
      const imageDataUrl = image.toDataURL();
      if (imageDataUrl !== lastClipboardContent) {
        lastClipboardContent = imageDataUrl;
        const item = { type: 'image', content: imageDataUrl, timestamp: Date.now() };
        db.addToHistory(item);
        notifyHistoryUpdate();
      }
    }
  }, 500);
}

function notifyHistoryUpdate() {
  safeSend('history-updated', db.getHistory());
}

function createTray() {
  const iconPath = path.join(__dirname, '..', 'assets', 'trayIcon.png');
  try {
    tray = new Tray(nativeImage.createFromPath(iconPath));
  } catch (e) {
    const emptyIcon = nativeImage.createEmpty();
    tray = new Tray(emptyIcon);
  }
  
  const contextMenu = Menu.buildFromTemplate([
    { label: 'Show ClipNotch', click: () => showWindow() },
    { type: 'separator' },
    { label: 'Clear History', click: () => {
      db.clearHistory();
      notifyHistoryUpdate();
    }},
    { type: 'separator' },
    { label: 'Quit', click: () => app.quit() }
  ]);
  
  tray.setToolTip('ClipNotch');
  tray.setContextMenu(contextMenu);
}

ipcMain.handle('get-history', () => {
  return db.getHistory();
});

ipcMain.handle('get-settings', () => {
  return db.getSettings();
});

ipcMain.handle('save-settings', (event, settings) => {
  db.saveSettings(settings);
  return true;
});

ipcMain.handle('copy-item', (event, content) => {
  clipboard.writeText(content);
  lastClipboardContent = content;
  return true;
});

ipcMain.handle('copy-image', (event, dataUrl) => {
  const image = nativeImage.createFromDataURL(dataUrl);
  clipboard.writeImage(image);
  lastClipboardContent = dataUrl;
  return true;
});

ipcMain.handle('delete-item', (event, timestamp) => {
  db.deleteItem(timestamp);
  return db.getHistory();
});

ipcMain.handle('clear-history', () => {
  db.clearHistory();
  return [];
});

ipcMain.on('hide-window-request', () => {
  hideWindow();
});

app.whenReady().then(() => {
  db.initDatabase();
  createWindow();
  createTray();
  startClipboardWatcher();
  
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', () => {
  if (clipboardWatcher) {
    clearInterval(clipboardWatcher);
  }
  db.closeDatabase();
});

app.dock?.hide();
