// PlanTable main process: window, IPC, command line.
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fsp = require('fs').promises;

const UI = path.join(__dirname, 'ui', 'index.html');
const PRELOAD = path.join(__dirname, 'preload.js');

function createWindow({ show = true, width = 1280, height = 820 } = {}) {
  const win = new BrowserWindow({
    width, height, show,
    minWidth: 720, minHeight: 480,
    title: 'PlanTable',
    backgroundColor: '#f7f7f5',
    webPreferences: { preload: PRELOAD, contextIsolation: true, sandbox: true },
  });
  win.loadFile(UI);
  return win;
}

const wait = ms => new Promise(r => setTimeout(r, ms));

// Renders the UI off-screen and writes a PNG, so changes can be checked without a person looking.
async function screenshot(out, width, height) {
  const win = createWindow({ show: false, width, height });
  try {
    await new Promise(r => win.webContents.once('did-finish-load', r));
    await win.webContents.executeJavaScript('document.fonts.ready.then(() => true)');
    await wait(300);
    win.webContents.invalidate();
    await wait(100);
    const img = await win.webContents.capturePage();
    await fsp.writeFile(out, img.toPNG());
    console.log('saved:', path.resolve(out));
  } finally {
    win.destroy();
  }
}

// Usage: electron . --screenshot <out.png> [--width=1280] [--height=820]
function flag(argv, name) {
  const a = argv.find(x => x.startsWith(`--${name}=`));
  return a ? a.slice(name.length + 3) : undefined;
}

app.setName('PlanTable');
app.whenReady().then(async () => {
  const argv = process.argv.slice(app.isPackaged ? 1 : 2);
  const i = argv.indexOf('--screenshot');
  if (i >= 0) {
    try {
      await screenshot(argv[i + 1] || 'screenshot.png', +flag(argv, 'width') || 1280, +flag(argv, 'height') || 820);
      app.exit(0);
    } catch (err) { console.error('ERROR:', err.message); app.exit(1); }
    return;
  }
  createWindow();
  app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
