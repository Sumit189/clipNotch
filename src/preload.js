const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('clipNotch', {
  getHistory: () => ipcRenderer.invoke('get-history'),
  getSettings: () => ipcRenderer.invoke('get-settings'),
  saveSettings: (settings) => ipcRenderer.invoke('save-settings', settings),
  copyItem: (content) => ipcRenderer.invoke('copy-item', content),
  copyImage: (dataUrl) => ipcRenderer.invoke('copy-image', dataUrl),
  deleteItem: (timestamp) => ipcRenderer.invoke('delete-item', timestamp),
  clearHistory: () => ipcRenderer.invoke('clear-history'),
  hideWindow: () => ipcRenderer.send('hide-window-request'),
  
  onHistoryUpdated: (callback) => {
    ipcRenderer.on('history-updated', (event, history) => callback(history));
  },
  onShowWindow: (callback) => {
    ipcRenderer.on('show-window', () => callback());
  },
  onHideWindow: (callback) => {
    ipcRenderer.on('hide-window', () => callback());
  }
});
