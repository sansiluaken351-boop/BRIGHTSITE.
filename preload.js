const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('orbitWindow', {
  control: action => ipcRenderer.invoke('window-control', action),
  extractPdfText: bytes => ipcRenderer.invoke('extract-pdf-text', bytes)
});
