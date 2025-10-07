const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  onLoadPreview: (callback) => ipcRenderer.on('load-preview', (_, imagePath) => callback(imagePath)),
  minimize: () => ipcRenderer.send('windowControls.minimize'),
  maximizeRestore: () => ipcRenderer.send('windowControls.maximizeRestore'),
  close: () => ipcRenderer.send('windowControls.close'),
  openImage: () => ipcRenderer.invoke('windowControls.openImage')
});
