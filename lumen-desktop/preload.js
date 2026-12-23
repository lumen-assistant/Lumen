'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('lumenSetup', {
  check: () => ipcRenderer.invoke('setup:check'),
  openOllama: () => ipcRenderer.invoke('setup:open-ollama'),
  installOllama: () => ipcRenderer.invoke('setup:install-ollama'),
  pull: () => ipcRenderer.invoke('setup:pull'),
  pullModel: (id) => ipcRenderer.invoke('setup:pull-model', id),
  removeModel: (id) => ipcRenderer.invoke('setup:remove-model', id),
  start: () => ipcRenderer.invoke('setup:start'),
  onLog: (callback) => {
    ipcRenderer.on('setup:log', (_event, line) => callback(line));
  },
  onDone: (callback) => {
    ipcRenderer.on('setup:done', (_event, state) => callback(state));
  },
  onOllamaProgress: (callback) => {
    ipcRenderer.on('setup:ollama-progress', (_event, data) => callback(data));
  },
});
