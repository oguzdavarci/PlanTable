// PlanTable main process: project registry, plan reading, file watching, theme, command line.
const { app, BrowserWindow, ipcMain, dialog, shell, nativeTheme, Menu } = require('electron');
const path = require('path');
const fs = require('fs');
const fsp = fs.promises;
const crypto = require('crypto');
const core = require('../core');

const ROOT = path.join(__dirname, '..');
const UI = path.join(__dirname, 'ui', 'index.html');
const PRELOAD = path.join(__dirname, 'preload.js');
const EXAMPLE = path.join(ROOT, 'examples', 'coffee-shop', 'ROADMAP.md');
const ICON = path.join(ROOT, 'build', 'icon-source', 'icon-1024.png');

// ---------------------------------------------------------------- settings and registry
// userData/projects.json is shared with the CLI and the MCP server (core/registry.js): it is re-read on every use,
// so projects added from outside show up, and our own changes never overwrite theirs.
// userData/settings.json: { theme: 'system'|'light'|'dark', lang: 'auto'|'tr'|'en' }
let settings = { theme: 'system', lang: 'auto' };
const temporary = new Set(); // plans opened from the command line; not saved to the registry
const dataDir = () => app.getPath('userData');
const dataFile = name => path.join(dataDir(), name);
const idOf = file => 'p' + crypto.createHash('sha1').update(path.resolve(file)).digest('hex').slice(0, 10);

function readJson(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; }
}
function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(value, null, 2));
}
function loadState() {
  settings = { ...settings, ...readJson(dataFile('settings.json'), {}) };
}
const saveSettings = () => writeJson(dataFile('settings.json'), settings);

function allFiles() {
  const list = core.readRegistry(dataDir());
  for (const t of temporary) if (!list.includes(t)) list.push(t);
  return list;
}
const fileOf = id => allFiles().find(f => idOf(f) === id);

function register(file) {
  core.addToRegistry(file, dataDir());
  watchAll();
  return idOf(path.resolve(file));
}

// ---------------------------------------------------------------- reading plans
async function loadProject(file) {
  const id = idOf(file);
  try {
    const [{ text, plan, hash }, stat] = await Promise.all([core.readPlan(file), fsp.stat(file)]);
    const summary = core.summarize(plan);
    return {
      id, file, ok: true, mtime: stat.mtimeMs, hash,
      project: plan.project, status: plan.status, title: plan.title,
      summary: {
        counts: summary.counts,
        phases: summary.phases,
        next: summary.next && pickStep(summary.next),
        currentPhase: summary.currentPhase,
        waiting: summary.waiting.map(pickStep),
        doing: summary.doing.map(pickStep),
      },
      phases: plan.phases.map(p => ({ number: p.number, title: p.title, goal: p.goal, doneWhen: p.doneWhen, steps: p.steps.map(pickStep) })),
      issues: core.validatePlan(plan),
      lines: text.split(/\r?\n/).length,
    };
  } catch (err) {
    return { id, file, ok: false, error: err.code === 'ENOENT' ? 'missing' : err.message, project: path.basename(path.dirname(file)) };
  }
}
const pickStep = s => ({ id: s.id, phase: s.phase, status: s.status, text: s.text, date: s.date, line: s.line + 1, notes: s.notes });

// ---------------------------------------------------------------- file watching
// Watches each plan's folder (not the file), so atomic writes (temp file + rename) are seen too.
const watchers = new Map();
let changeTimer = null;
const changed = new Set();
function notifyChanged(file) {
  if (process.env.PT_DEBUG) console.log('[watch]', file);
  changed.add(file);
  clearTimeout(changeTimer);
  changeTimer = setTimeout(() => {
    const ids = [...changed].map(idOf);
    changed.clear();
    for (const w of BrowserWindow.getAllWindows()) w.webContents.send('plans-changed', ids);
    if (process.env.PT_DEBUG) console.log('[watch] sent', ids.join(','));
  }, 120);
}
// projects.json changes when the CLI or MCP server registers a plan: tell the UI to reload the list.
let registryWatcher = null;
function watchRegistry() {
  if (registryWatcher) return;
  fs.mkdirSync(dataDir(), { recursive: true });
  let timer = null;
  let ideasTimer = null;
  registryWatcher = fs.watch(dataDir(), (_t, name) => {
    if (String(name) === 'ideas.md') {
      clearTimeout(ideasTimer);
      ideasTimer = setTimeout(() => { for (const w of BrowserWindow.getAllWindows()) w.webContents.send('ideas-changed'); }, 120);
      return;
    }
    if (String(name) !== 'projects.json') return;
    clearTimeout(timer);
    timer = setTimeout(() => {
      watchAll();
      for (const w of BrowserWindow.getAllWindows()) w.webContents.send('registry-changed');
    }, 150);
  });
}

function watchAll() {
  const files = allFiles();
  const dirs = new Map();
  for (const f of files) {
    const d = path.dirname(f);
    if (!dirs.has(d)) dirs.set(d, new Set());
    dirs.get(d).add(path.basename(f));
  }
  for (const [d, w] of watchers) if (!dirs.has(d)) { w.close(); watchers.delete(d); }
  for (const [d, names] of dirs) {
    if (watchers.has(d)) { watchers.get(d).names = names; continue; }
    try {
      const w = fs.watch(d, (_type, name) => {
        if (name && w.names.has(String(name))) notifyChanged(path.join(d, String(name)));
      });
      w.names = names;
      watchers.set(d, w);
    } catch { /* folder missing; the project shows as missing */ }
  }
}

// ---------------------------------------------------------------- editing
// Every edit names the version the UI is showing (hash). If the file changed since (say an AI agent wrote to it),
// nothing is written and the UI gets the fresh plan instead. Undo writes the old text back under the same check.
const OPS = {
  setStatus: (t, a) => ({ text: core.setStatus(t, a.step, a.status) }),
  setStatusWithNote: (t, a) => {
    let x = core.setStatus(t, a.step, a.status);
    if (a.note && a.note.trim()) x = core.addNote(x, a.step, a.note);
    return { text: x };
  },
  setText: (t, a) => ({ text: core.setText(t, a.step, a.text) }),
  addStep: (t, a) => core.addStep(t, a.phase, a.text, { status: a.status, note: a.note }),
  removeStep: (t, a) => ({ text: core.removeStep(t, a.step) }),
  moveStep: (t, a) => core.moveStep(t, a.step, a.phase),
  addNote: (t, a) => ({ text: core.addNote(t, a.step, a.note) }),
  answer: (t, a) => ({ text: core.setStatus(core.addNote(t, a.step, `${a.prefix || 'Cevap'}: ${a.text}`), a.step, 'todo') }),
  addPhase: (t, a) => core.addPhase(t, a.title, { goal: a.goal }),
};

async function edit(id, op, args, expectedHash) {
  const file = fileOf(id);
  if (!file) return { error: 'not-found' };
  if (!OPS[op]) return { error: 'bad-op' };
  const { text, hash } = await core.readPlan(file);
  if (expectedHash && hash !== expectedHash) return { conflict: true, project: await loadProject(file) };
  let r;
  try { r = OPS[op](text, args || {}); } catch (err) { return { error: err.code || 'error', message: err.message }; }
  if (r.text === text) return { project: await loadProject(file), unchanged: true };
  try {
    await core.writePlan(file, r.text, { expectedHash: hash });
  } catch (err) {
    if (err.code === 'conflict') return { conflict: true, project: await loadProject(file) };
    throw err;
  }
  return { project: await loadProject(file), before: text, id: r.id, number: r.number };
}

async function restore(id, text, expectedHash) {
  const file = fileOf(id);
  if (!file) return { error: 'not-found' };
  try {
    await core.writePlan(file, text, { expectedHash });
  } catch (err) {
    if (err.code === 'conflict') return { conflict: true, project: await loadProject(file) };
    throw err;
  }
  return { project: await loadProject(file) };
}

// ---------------------------------------------------------------- ideas
// ideas.md sits next to projects.json (core/ideas.js). Edits name the version on screen (hash), like plans.
const IDEA_OPS = {
  add: (t, a) => core.addIdea(t, a.title, a.description),
  edit: (t, a) => core.editIdea(t, a.index, { title: a.title, description: a.description }),
  remove: (t, a) => core.removeIdea(t, a.index),
};

async function ideaEdit(op, args, expectedHash) {
  if (!IDEA_OPS[op]) return { error: 'bad-op' };
  try {
    const r = await core.updateIdeas(t => IDEA_OPS[op](t, args || {}), { dir: dataDir(), expectedHash: expectedHash || null });
    return { ideas: await core.readIdeas(dataDir()), index: r.index };
  } catch (err) {
    if (err.code === 'conflict') return { conflict: true, ideas: await core.readIdeas(dataDir()) };
    return { error: err.code || 'error', message: err.message };
  }
}

// Turns an idea into a project: pick a folder, create the plan there, register it, remove the idea.
async function startIdea(sender, index, expectedHash) {
  const r = await dialog.showOpenDialog(BrowserWindow.fromWebContents(sender), {
    title: 'PlanTable', properties: ['openDirectory', 'createDirectory'],
  });
  if (r.canceled || !r.filePaths.length) return null;
  try {
    const { file } = await core.startIdea(index, r.filePaths[0], { dir: dataDir(), expectedHash: expectedHash || null, addRules: true });
    watchAll();
    return { id: idOf(file), ideas: await core.readIdeas(dataDir()) };
  } catch (err) {
    if (err.code === 'conflict') return { conflict: true, ideas: await core.readIdeas(dataDir()) };
    return { error: err.code || 'error', message: err.message };
  }
}

// ---------------------------------------------------------------- IPC
function setupIpc() {
  ipcMain.handle('state', () => ({
    settings, example: EXAMPLE,
    theme: nativeTheme.shouldUseDarkColors ? 'dark' : 'light',
    locale: app.getLocale(),
  }));
  ipcMain.handle('projects', async () => { const r = await Promise.all(allFiles().map(loadProject)); if (process.env.PT_DEBUG) console.log('DBG', JSON.stringify(r.map(x => [x.file, x.ok, x.error]))); return r; });
  ipcMain.handle('project', async (_e, id) => {
    const f = fileOf(id);
    return f ? loadProject(f) : null;
  });

  // Add: pick a folder or a .md file. Returns { id } or { folder, plans: [] } when the folder has none or several.
  ipcMain.handle('add-project', async (e, given) => {
    let target = given;
    if (!target) {
      const r = await dialog.showOpenDialog(BrowserWindow.fromWebContents(e.sender), {
        title: 'PlanTable', properties: ['openFile', 'openDirectory'], filters: [{ name: 'Markdown', extensions: ['md'] }],
      });
      if (r.canceled || !r.filePaths.length) return null;
      target = r.filePaths[0];
    }
    const stat = await fsp.stat(target);
    if (stat.isFile()) return { id: register(target) };
    const plans = core.findPlans(target);
    if (plans.length === 1) return { id: register(plans[0]) };
    return { folder: target, name: path.basename(target), plans };
  });
  ipcMain.handle('add-file', (_e, file) => ({ id: register(file) }));
  ipcMain.handle('create-plan', (_e, opts) => ({ id: register(core.createPlan(opts)) }));
  ipcMain.handle('remove-project', (_e, id) => {
    const file = fileOf(id);
    if (file) core.removeFromRegistry(file, dataDir());
    for (const t of temporary) if (idOf(t) === id) temporary.delete(t);
    watchAll();
    return true;
  });
  ipcMain.handle('ideas', () => core.readIdeas(dataDir()));
  ipcMain.handle('idea-edit', (_e, op, args, expectedHash) => ideaEdit(op, args, expectedHash));
  ipcMain.handle('idea-start', (e, index, expectedHash) => startIdea(e.sender, index, expectedHash));
  ipcMain.handle('edit', (_e, id, op, args, expectedHash) => edit(id, op, args, expectedHash));
  ipcMain.handle('restore', (_e, id, text, expectedHash) => restore(id, text, expectedHash));
  // The example is copied to userData first: inside a packaged app it cannot be edited, and in a checkout
  // editing it would change the repo's own example.
  ipcMain.handle('open-example', () => {
    const copy = path.join(dataDir(), 'example', 'ROADMAP.md');
    if (!fs.existsSync(copy)) {
      fs.mkdirSync(path.dirname(copy), { recursive: true });
      fs.writeFileSync(copy, fs.readFileSync(EXAMPLE, 'utf8'));
    }
    return { id: register(copy) };
  });

  ipcMain.handle('set-setting', (_e, key, value) => {
    settings[key] = value;
    saveSettings();
    if (key === 'theme') nativeTheme.themeSource = value;
    return settings;
  });
  ipcMain.handle('open-file', (_e, id) => {
    const f = fileOf(id);
    return f ? shell.openPath(f) : false;
  });
  ipcMain.handle('show-in-folder', (_e, id) => { const f = fileOf(id); if (f) shell.showItemInFolder(f); });
  ipcMain.handle('open-url', (_e, url) => /^https:\/\//.test(url) && shell.openExternal(url));
}

nativeTheme.on('updated', () => {
  for (const w of BrowserWindow.getAllWindows()) w.webContents.send('theme', nativeTheme.shouldUseDarkColors ? 'dark' : 'light');
});

// ---------------------------------------------------------------- windows
function createWindow({ show = true, width = 1280, height = 800, query = {} } = {}) {
  const win = new BrowserWindow({
    width, height, show,
    minWidth: 900, minHeight: 560,
    title: 'PlanTable',
    titleBarStyle: 'hiddenInset',
    trafficLightPosition: { x: 16, y: 18 },
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#14130F' : '#EFEADF',
    webPreferences: { preload: PRELOAD, contextIsolation: true, sandbox: true },
  });
  win.loadFile(UI, { query });
  return win;
}

const wait = ms => new Promise(r => setTimeout(r, ms));

// Renders the UI off-screen and writes a PNG, so changes can be checked without a person looking.
async function screenshot(out, { width, height, query }) {
  const win = createWindow({ show: false, width, height, query });
  win.webContents.on('console-message', (e) => { if (e.level === 'error' || e.level === 'warning' || process.env.PT_DEBUG) console.log('[ui]', e.message); });
  try {
    await new Promise(r => win.webContents.once('did-finish-load', r));
    await win.webContents.executeJavaScript('window.__ready || new Promise(r => addEventListener("pt-ready", () => r(true), { once: true }))');
    // PT_EVAL: JS to run in the page before capture (used to test flows like adding a project)
    if (process.env.PT_EVAL) await win.webContents.executeJavaScript(`(async () => { ${process.env.PT_EVAL} })()`);
    await win.webContents.executeJavaScript('document.fonts.ready.then(() => true)');
    await wait(250);
    win.webContents.invalidate();
    await wait(100);
    const img = await win.webContents.capturePage();
    await fsp.writeFile(out, img.toPNG());
    console.log('saved:', path.resolve(out));
  } finally {
    win.destroy();
  }
}

// Usage:
//   electron . --screenshot <out.png> [--plan=<file>]... [--view=dashboard|waiting|project|ideas|welcome] [--project=<n>]
//              [--step=2.1] [--idea=<n>] [--theme=light|dark] [--lang=tr|en] [--width=1280] [--height=800]
// --plan opens a plan for this run only (not saved). Use --user-data-dir=<tmp> to hide your own projects.
function flags(argv) {
  const out = { plans: [] };
  for (const a of argv) {
    const m = /^--([a-z-]+)=(.*)$/.exec(a);
    if (!m) continue;
    if (m[1] === 'plan') out.plans.push(path.resolve(m[2]));
    else out[m[1]] = m[2];
  }
  return out;
}

const menu = () => Menu.setApplicationMenu(Menu.buildFromTemplate([
  { role: 'appMenu' },
  { role: 'fileMenu' },
  { label: 'Edit', submenu: [
    // Undo goes to the page: inside a text field it undoes typing, elsewhere it undoes the last plan edit.
    { label: 'Undo', accelerator: 'CmdOrCtrl+Z', click: (_i, w) => w && w.webContents.send('undo') },
    { role: 'redo' }, { type: 'separator' }, { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' },
  ] },
  { label: 'View', submenu: [
    { label: 'Reload plans', accelerator: 'CmdOrCtrl+R', click: (_i, w) => w && w.webContents.send('refresh') },
    { role: 'toggleDevTools' }, { type: 'separator' }, { role: 'togglefullscreen' },
  ] },
  { role: 'windowMenu' },
]));

app.setName('PlanTable');
app.whenReady().then(async () => {
  loadState();
  nativeTheme.themeSource = settings.theme || 'system';
  setupIpc();
  menu();
  if (process.platform === 'darwin' && !app.isPackaged && fs.existsSync(ICON)) app.dock.setIcon(ICON);

  const argv = process.argv.slice(app.isPackaged ? 1 : 2);
  const f = flags(argv);
  for (const p of f.plans) temporary.add(p);
  watchAll();
  watchRegistry();

  const i = argv.indexOf('--screenshot');
  if (i >= 0) {
    try {
      if (f.theme) nativeTheme.themeSource = f.theme;
      const query = {};
      for (const k of ['view', 'project', 'step', 'lang', 'idea']) if (f[k]) query[k] = f[k];
      await screenshot(argv[i + 1] || 'screenshot.png', { width: +f.width || 1280, height: +f.height || 800, query });
      app.exit(0);
    } catch (err) { console.error('ERROR:', err.message); app.exit(1); }
    return;
  }
  const main = createWindow();
  if (process.env.PT_DEBUG) main.webContents.on('console-message', e => console.log('[ui]', e.message));
  app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
