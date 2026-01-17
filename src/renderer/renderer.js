const app = document.getElementById('app');
const historyList = document.getElementById('historyList');
const emptyState = document.getElementById('emptyState');
const clearBtn = document.getElementById('clearBtn');
const settingsBtn = document.getElementById('settingsBtn');
const backBtn = document.getElementById('backBtn');
const historyPanel = document.getElementById('historyPanel');
const settingsPanel = document.getElementById('settingsPanel');

const maxItemsInput = document.getElementById('maxItems');
const showTextInput = document.getElementById('showText');
const showImagesInput = document.getElementById('showImages');
const launchAtLoginInput = document.getElementById('launchAtLogin');

let currentHistory = [];
let expandedTimestamp = null;

async function init() {
  currentHistory = await window.clipNotch.getHistory();
  renderHistory(currentHistory);
  
  const settings = await window.clipNotch.getSettings();
  loadSettings(settings);
  
  setupEventListeners();
}

function setupEventListeners() {
  window.clipNotch.onHistoryUpdated((history) => {
    currentHistory = history;
    renderHistory(history);
  });
  
  window.clipNotch.onShowWindow(() => {
    app.classList.remove('hidden');
  });
  
  window.clipNotch.onHideWindow(() => {
    app.classList.add('hidden');
    showHistoryPanel();
    expandedTimestamp = null;
  });
  
  settingsBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    showSettingsPanel();
  });
  backBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    showHistoryPanel();
  });
  
  clearBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    showConfirmDialog();
  });
  
  maxItemsInput.addEventListener('change', saveSettings);
  showTextInput.addEventListener('change', saveSettings);
  showImagesInput.addEventListener('change', saveSettings);
  launchAtLoginInput.addEventListener('change', saveSettings);
}

function showSettingsPanel() {
  historyPanel.classList.remove('active');
  settingsPanel.classList.add('active');
}

function showHistoryPanel() {
  settingsPanel.classList.remove('active');
  historyPanel.classList.add('active');
}

function renderHistory(history) {
  historyList.innerHTML = '';
  
  if (history.length === 0) {
    emptyState.classList.remove('hidden');
    historyList.style.display = 'none';
    return;
  }
  
  emptyState.classList.add('hidden');
  historyList.style.display = 'flex';
  
  history.forEach((item, index) => {
    const el = createHistoryItem(item, index);
    historyList.appendChild(el);
  });
}

function createHistoryItem(item, index) {
  const div = document.createElement('div');
  const isExpanded = expandedTimestamp === item.timestamp;
  div.className = `history-item${isExpanded ? ' expanded' : ''}`;
  div.style.animationDelay = `${index * 30}ms`;
  
  let iconHtml = '';
  let contentHtml = '';
  let expandedContentHtml = '';
  
  if (item.type === 'text') {
    iconHtml = `
      <div class="item-icon">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
          <polyline points="14 2 14 8 20 8"/>
          <line x1="16" y1="13" x2="8" y2="13"/>
          <line x1="16" y1="17" x2="8" y2="17"/>
        </svg>
      </div>
    `;
    contentHtml = `<div class="text-content">${escapeHtml(item.content)}</div>`;
    expandedContentHtml = `<div class="expanded-content">${escapeHtml(item.content)}</div>`;
  } else if (item.type === 'image') {
    iconHtml = `
      <div class="item-icon image-icon">
        <img src="${item.content}" alt="" />
      </div>
    `;
    contentHtml = `<div class="text-content">Image</div>`;
    expandedContentHtml = `<div class="expanded-content expanded-image"><img src="${item.content}" alt="Clipboard image" /></div>`;
  }
  
  const timeAgo = getTimeAgo(item.timestamp);
  
  div.innerHTML = `
    <div class="item-header">
      <div class="item-content">
        ${iconHtml}
        <div class="item-text">
          ${contentHtml}
          <div class="item-meta">${timeAgo}</div>
        </div>
      </div>
      <div class="item-actions">
        <button class="copy-btn" title="Copy">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
          </svg>
        </button>
        <button class="delete-btn" title="Delete">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="18" y1="6" x2="6" y2="18"/>
            <line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        </button>
      </div>
    </div>
    ${expandedContentHtml}
  `;
  
  const copyBtn = div.querySelector('.copy-btn');
  const deleteBtn = div.querySelector('.delete-btn');
  
  copyBtn.addEventListener('click', async (e) => {
    e.stopPropagation();
    if (item.type === 'text') {
      await window.clipNotch.copyItem(item.content);
    } else if (item.type === 'image') {
      await window.clipNotch.copyImage(item.content);
    }
    div.classList.add('copied');
    setTimeout(() => div.classList.remove('copied'), 400);
  });
  
  deleteBtn.addEventListener('click', async (e) => {
    e.stopPropagation();
    currentHistory = await window.clipNotch.deleteItem(item.timestamp);
    if (expandedTimestamp === item.timestamp) {
      expandedTimestamp = null;
    }
    renderHistory(currentHistory);
  });
  
  div.addEventListener('click', (e) => {
    if (e.target.closest('.copy-btn') || e.target.closest('.delete-btn')) return;
    
    if (expandedTimestamp === item.timestamp) {
      expandedTimestamp = null;
    } else {
      expandedTimestamp = item.timestamp;
    }
    renderHistory(currentHistory);
  });
  
  return div;
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function getTimeAgo(timestamp) {
  const seconds = Math.floor((Date.now() - timestamp) / 1000);
  
  if (seconds < 60) return 'Just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;
  
  return new Date(timestamp).toLocaleDateString();
}

function loadSettings(settings) {
  maxItemsInput.value = settings.maxItems;
  showTextInput.checked = settings.showText;
  showImagesInput.checked = settings.showImages;
  launchAtLoginInput.checked = settings.launchAtLogin;
}

async function saveSettings() {
  const settings = {
    maxItems: parseInt(maxItemsInput.value, 10),
    showText: showTextInput.checked,
    showImages: showImagesInput.checked,
    launchAtLogin: launchAtLoginInput.checked
  };
  
  await window.clipNotch.saveSettings(settings);
}

function showConfirmDialog() {
  const overlay = document.createElement('div');
  overlay.className = 'dialog-overlay';
  
  overlay.innerHTML = `
    <div class="dialog">
      <div class="dialog-title">Clear All History?</div>
      <div class="dialog-message">This will permanently delete all clipboard items. This action cannot be undone.</div>
      <div class="dialog-actions">
        <button class="dialog-btn cancel">Cancel</button>
        <button class="dialog-btn confirm">Delete All</button>
      </div>
    </div>
  `;
  
  document.body.appendChild(overlay);
  
  requestAnimationFrame(() => overlay.classList.add('visible'));
  
  const cancelBtn = overlay.querySelector('.cancel');
  const confirmBtn = overlay.querySelector('.confirm');
  
  const closeDialog = () => {
    overlay.classList.remove('visible');
    setTimeout(() => overlay.remove(), 200);
  };
  
  cancelBtn.addEventListener('click', closeDialog);
  
  confirmBtn.addEventListener('click', async () => {
    currentHistory = await window.clipNotch.clearHistory();
    renderHistory([]);
    closeDialog();
  });
  
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeDialog();
  });
}

init();
