console.log("[PRELOAD] Loaded preload.js");

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  copyToClipboard: (text) => ipcRenderer.invoke('copy-to-clipboard', text),
  onFocusInput: (cb) => ipcRenderer.on('focus-input', (...args) => cb(...args)),
  onMeetingMode: (cb) => ipcRenderer.on('meeting-mode', (e, v) => cb(v)),
  onCopyLast: (cb) => ipcRenderer.on('copy-last', (...args) => cb(...args)),
  openLink: (url) => ipcRenderer.invoke('open-link', url),
  askAI: (question) => ipcRenderer.invoke('ask-ai', question),
});
