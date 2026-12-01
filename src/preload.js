// The only bridge between the UI and the main process. The UI never touches Node directly.
const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('pt', {
  version: '0.1.0',
});
