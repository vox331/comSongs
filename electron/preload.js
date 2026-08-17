const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('comsongs', {
  getLibrary: () => ipcRenderer.invoke('comsongs:get-library'),
  rescan: () => ipcRenderer.invoke('comsongs:rescan'),
  chooseFolder: () => ipcRenderer.invoke('comsongs:choose-folder'),
  getFolder: () => ipcRenderer.invoke('comsongs:get-folder'),
  toFileUrl: (filePath) => {
    // Build a file:// URL without relying on Node's `path` module,
    // so this keeps working even under a stricter sandboxed preload.
    const normalized = String(filePath).replace(/\\/g, '/');
    const encoded = normalized.split('/').map(encodeURIComponent).join('/');
    return normalized.startsWith('/') ? 'file://' + encoded : 'file:///' + encoded;
  },
});
