// The list of plans PlanTable knows about (projects.json), shared by the app, the CLI and the MCP server,
// plus finding plan files in a project folder.
//
// Location: the Electron app's userData folder, so all three see the same list:
//   macOS   ~/Library/Application Support/PlanTable/projects.json
//   Windows %APPDATA%\PlanTable\projects.json
//   Linux   $XDG_CONFIG_HOME/PlanTable/projects.json (default ~/.config)
// PLANTABLE_HOME overrides the folder (tests, portable setups).

const fs = require('fs');
const os = require('os');
const path = require('path');

function dataDir() {
  if (process.env.PLANTABLE_HOME) return path.resolve(process.env.PLANTABLE_HOME);
  const home = os.homedir();
  if (process.platform === 'darwin') return path.join(home, 'Library', 'Application Support', 'PlanTable');
  if (process.platform === 'win32') return path.join(process.env.APPDATA || path.join(home, 'AppData', 'Roaming'), 'PlanTable');
  return path.join(process.env.XDG_CONFIG_HOME || path.join(home, '.config'), 'PlanTable');
}

const registryFile = (dir = dataDir()) => path.join(dir, 'projects.json');

/** Plan files in the registry, as absolute paths, in order. */
function readRegistry(dir) {
  try {
    const list = JSON.parse(fs.readFileSync(registryFile(dir), 'utf8'));
    return Array.isArray(list) ? list.filter(p => p && typeof p.file === 'string').map(p => path.resolve(p.file)) : [];
  } catch {
    return [];
  }
}

// Re-reads before every change so edits made by another process (app, CLI, MCP) are not lost.
function writeRegistry(files, dir) {
  const f = registryFile(dir);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  const tmp = `${f}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(files.map(file => ({ file })), null, 2));
  fs.renameSync(tmp, f);
}

function addToRegistry(file, dir) {
  file = path.resolve(file);
  const list = readRegistry(dir);
  if (!list.includes(file)) { list.push(file); writeRegistry(list, dir); return true; }
  return false;
}

function removeFromRegistry(file, dir) {
  file = path.resolve(file);
  const list = readRegistry(dir);
  const next = list.filter(f => f !== file);
  if (next.length !== list.length) { writeRegistry(next, dir); return true; }
  return false;
}

const PLAN_NAME = n => /roadmap.*\.md$/i.test(n) || /^plan\.md$/i.test(n);

/** Plan files directly in <folder>/docs or <folder>. */
function findPlans(folder) {
  const found = [];
  for (const dir of ['docs', '.']) {
    let names = [];
    try { names = fs.readdirSync(path.join(folder, dir)); } catch { continue; }
    for (const n of names.sort()) if (PLAN_NAME(n)) found.push(path.resolve(folder, dir, n));
  }
  return found;
}

/** Walks up from `start` (stopping at a git root or the file system root) and returns the first folder's plans. */
function findPlansUp(start = process.cwd()) {
  let dir = path.resolve(start);
  for (;;) {
    const plans = findPlans(dir);
    if (plans.length) return plans;
    const parent = path.dirname(dir);
    if (parent === dir || fs.existsSync(path.join(dir, '.git'))) return [];
    dir = parent;
  }
}

module.exports = { dataDir, registryFile, readRegistry, writeRegistry, addToRegistry, removeFromRegistry, findPlans, findPlansUp };
