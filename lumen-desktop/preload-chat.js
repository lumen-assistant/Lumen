'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('lumenApp', {
  version: () => ipcRenderer.invoke('app:version'),
  checkUpdates: () => ipcRenderer.invoke('update:check'),
  tool: (name, args) => ipcRenderer.invoke('lumen:tool', { name, args }),
  pointer: (action) => ipcRenderer.invoke('lumen:pointer', { action }),
  setAlwaysOnTop: (value) => ipcRenderer.invoke('app:setAlwaysOnTop', value),
  openSetup: () => ipcRenderer.invoke('app:open-setup'),
  toolsEnabled: true,
});
