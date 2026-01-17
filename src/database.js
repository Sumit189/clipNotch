const Database = require('better-sqlite3');
const path = require('path');
const { app } = require('electron');

let db = null;

function getDbPath() {
  const userDataPath = app.getPath('userData');
  return path.join(userDataPath, 'clipnotch.db');
}

function initDatabase() {
  try {
    const dbPath = getDbPath();
    db = new Database(dbPath);
    
    db.exec(`
      CREATE TABLE IF NOT EXISTS clipboard_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        type TEXT NOT NULL,
        content TEXT NOT NULL,
        timestamp INTEGER NOT NULL UNIQUE
      );
      
      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );
      
      CREATE INDEX IF NOT EXISTS idx_timestamp ON clipboard_history(timestamp DESC);
    `);
    
    const defaultSettings = {
      maxItems: 100,
      showImages: true,
      showText: true,
      launchAtLogin: false
    };
    
    const existingSettings = getSettings();
    if (!existingSettings || Object.keys(existingSettings).length === 0) {
      saveSettings(defaultSettings);
    }
    
    return db;
  } catch (err) {
    console.error('Failed to initialize database:', err);
    return null;
  }
}

function getHistory() {
  try {
    if (!db) return [];
    const rows = db.prepare('SELECT type, content, timestamp FROM clipboard_history ORDER BY timestamp DESC').all();
    return rows;
  } catch (err) {
    console.error('Failed to get history:', err);
    return [];
  }
}

function addToHistory(item) {
  try {
    if (!db) return;
    
    const existing = db.prepare('SELECT id FROM clipboard_history WHERE content = ?').get(item.content);
    if (existing) {
      db.prepare('DELETE FROM clipboard_history WHERE content = ?').run(item.content);
    }
    
    db.prepare('INSERT INTO clipboard_history (type, content, timestamp) VALUES (?, ?, ?)').run(
      item.type,
      item.content,
      item.timestamp
    );
    
    const settings = getSettings();
    const maxItems = settings.maxItems || 100;
    
    db.prepare(`
      DELETE FROM clipboard_history 
      WHERE id NOT IN (
        SELECT id FROM clipboard_history ORDER BY timestamp DESC LIMIT ?
      )
    `).run(maxItems);
  } catch (err) {
    console.error('Failed to add to history:', err);
  }
}

function deleteItem(timestamp) {
  try {
    if (!db) return;
    db.prepare('DELETE FROM clipboard_history WHERE timestamp = ?').run(timestamp);
  } catch (err) {
    console.error('Failed to delete item:', err);
  }
}

function clearHistory() {
  try {
    if (!db) return;
    db.prepare('DELETE FROM clipboard_history').run();
  } catch (err) {
    console.error('Failed to clear history:', err);
  }
}

function getSettings() {
  try {
    if (!db) return {};
    const rows = db.prepare('SELECT key, value FROM settings').all();
    const settings = {};
    rows.forEach(row => {
      try {
        settings[row.key] = JSON.parse(row.value);
      } catch {
        settings[row.key] = row.value;
      }
    });
    return settings;
  } catch (err) {
    console.error('Failed to get settings:', err);
    return {};
  }
}

function saveSettings(settings) {
  try {
    if (!db) return;
    const stmt = db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)');
    for (const [key, value] of Object.entries(settings)) {
      stmt.run(key, JSON.stringify(value));
    }
  } catch (err) {
    console.error('Failed to save settings:', err);
  }
}

function closeDatabase() {
  if (db) {
    db.close();
    db = null;
  }
}

module.exports = {
  initDatabase,
  getHistory,
  addToHistory,
  deleteItem,
  clearHistory,
  getSettings,
  saveSettings,
  closeDatabase
};
