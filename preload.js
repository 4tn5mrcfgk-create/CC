const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  updateTray: (timeText) => ipcRenderer.send('update-tray', timeText),
  timerComplete: (mode) => ipcRenderer.send('timer-complete', mode)
});
