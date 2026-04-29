const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('nexus', {
  isElectron: true,
  printRaw: (bytes) => ipcRenderer.invoke('print-raw', bytes),
  openDrawer: () => ipcRenderer.invoke('open-drawer'),
  saveDialog: (defaultPath) => ipcRenderer.invoke('save-dialog', defaultPath),
  platform: process.platform,
});
