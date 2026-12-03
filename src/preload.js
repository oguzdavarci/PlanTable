// The only bridge between the UI and the main process. The UI never touches Node directly.
const { contextBridge, ipcRenderer, webUtils } = require('electron');

const call = (ch, ...args) => ipcRenderer.invoke(ch, ...args);

contextBridge.exposeInMainWorld('pt', {
  state: () => call('state'),
  projects: () => call('projects'),
  project: id => call('project', id),
  addProject: target => call('add-project', target),
  addFile: file => call('add-file', file),
  createPlan: opts => call('create-plan', opts),
  removeProject: id => call('remove-project', id),
  edit: (id, op, args, hash) => call('edit', id, op, args, hash),
  restore: (id, text, hash) => call('restore', id, text, hash),
  openExample: () => call('open-example'),
  ideas: () => call('ideas'),
  ideaEdit: (op, args, hash) => call('idea-edit', op, args, hash),
  startIdea: (index, hash) => call('idea-start', index, hash),
  setSetting: (key, value) => call('set-setting', key, value),
  openFile: (id, line) => call('open-file', id, line),
  showInFolder: id => call('show-in-folder', id),
  openUrl: url => call('open-url', url),
  pathOfDropped: file => webUtils.getPathForFile(file),
  onPlansChanged: cb => ipcRenderer.on('plans-changed', (_e, ids) => cb(ids)),
  onTheme: cb => ipcRenderer.on('theme', (_e, t) => cb(t)),
  onRefresh: cb => ipcRenderer.on('refresh', () => cb()),
  onUndo: cb => ipcRenderer.on('undo', () => cb()),
  onRegistryChanged: cb => ipcRenderer.on('registry-changed', () => cb()),
  onIdeasChanged: cb => ipcRenderer.on('ideas-changed', () => cb()),
});
