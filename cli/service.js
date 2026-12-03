// What the CLI and the MCP server do, in one place: find a project, summarize it, edit it.
// Edits go through core.updatePlan: atomic writes that refuse to overwrite a change made in between.

const fs = require('fs');
const path = require('path');
const core = require('../core');

class UserError extends Error {
  constructor(message, code = 'user') { super(message); this.code = code; }
}

// ---------------------------------------------------------------- finding projects

function parseFile(file) {
  const text = fs.readFileSync(file, 'utf8');
  return core.parsePlan(text, { fallbackName: core.repoName(file) });
}

const repoName = core.repoName;

/** Registered plans with their names; unreadable files are listed with ok: false. */
function registered() {
  return core.readRegistry().map(file => {
    try { return { file, name: parseFile(file).project || repoName(file), ok: true }; } catch { return { file, name: repoName(file), ok: false }; }
  });
}

/**
 * Resolves a project reference to a plan file:
 *   a .md path, a folder (its docs/*ROADMAP*.md), a registered project's name (case-insensitive) or repo folder name;
 *   nothing: the plan of the current repo (walking up from cwd), else the only registered plan.
 */
function resolveProject(ref, { cwd = process.cwd() } = {}) {
  if (ref) {
    const p = path.resolve(cwd, ref);
    if (fs.existsSync(p)) {
      if (fs.statSync(p).isFile()) return p;
      const plans = core.findPlans(p);
      if (plans.length === 1) return plans[0];
      if (plans.length > 1) throw new UserError(`More than one plan in ${p}: ${plans.map(f => path.relative(p, f)).join(', ')}. Pass the file.`);
      throw new UserError(`No plan (docs/*ROADMAP*.md) in ${p}. Create one with: plantable init ${p}`);
    }
    const want = ref.toLowerCase();
    const all = registered();
    const hit = all.find(x => x.name.toLowerCase() === want) || all.find(x => repoName(x.file).toLowerCase() === want);
    if (hit) return hit.file;
    throw new UserError(`No project named "${ref}". Known: ${all.map(x => x.name).join(', ') || '(none)'}`, 'not-found');
  }
  const here = core.findPlansUp(cwd);
  if (here.length) return here[0];
  const all = registered();
  if (all.length === 1) return all[0].file;
  throw new UserError(`No plan in this folder. Name a project (${all.map(x => x.name).join(', ') || 'none registered'}) or run: plantable init`, 'no-project');
}

// ---------------------------------------------------------------- summaries

const stepView = s => {
  const v = { id: s.id, status: s.status, text: s.text };
  if (s.date) v.date = s.date;
  const notes = s.notes.filter(n => n.kind === 'note').map(n => n.text);
  const subtasks = s.notes.filter(n => n.kind === 'subtask').map(n => ({ done: n.done, text: n.text }));
  if (notes.length) v.notes = notes;
  if (subtasks.length) v.subtasks = subtasks;
  return v;
};

function summary(file, { phases = false } = {}) {
  const plan = parseFile(file);
  const s = core.summarize(plan);
  const out = {
    project: plan.project,
    file,
    status: plan.status,
    progress: Math.round(s.counts.progress * 100),
    counts: { done: s.counts.done, doing: s.counts.doing, waiting: s.counts.waiting, todo: s.counts.todo, dropped: s.counts.dropped, total: s.counts.total },
    current_phase: s.currentPhase ? { number: s.currentPhase.number, title: s.currentPhase.title, goal: s.currentPhase.goal || undefined, done_when: s.currentPhase.doneWhen || undefined } : null,
    next_step: s.next ? stepView(s.next) : null,
    in_progress: s.doing.map(stepView),
    waiting: s.waiting.map(stepView),
  };
  if (phases) {
    out.phases = plan.phases.map((p, i) => ({
      number: p.number, title: p.title, state: s.phases[i].state,
      goal: p.goal || undefined, done_when: p.doneWhen || undefined,
      steps: p.steps.map(stepView),
    }));
    out.issues = core.validatePlan(plan);
  }
  return out;
}

function listProjects() {
  return registered().map(x => {
    if (!x.ok) return { project: x.name, file: x.file, error: 'plan file not found' };
    const s = summary(x.file);
    return { project: s.project, file: x.file, status: s.status, progress: s.progress, current_phase: s.current_phase, next_step: s.next_step, waiting: s.waiting.length };
  });
}

function listWaiting(ref) {
  const files = ref ? [resolveProject(ref)] : registered().filter(x => x.ok).map(x => x.file);
  const out = [];
  for (const file of files) {
    const s = summary(file);
    for (const w of s.waiting) out.push({ project: s.project, file, ...w });
  }
  return out;
}

// ---------------------------------------------------------------- edits

const STATUS_ALIASES = {
  todo: 'todo', ' ': 'todo', open: 'todo',
  doing: 'doing', '/': 'doing', 'in-progress': 'doing', in_progress: 'doing', start: 'doing', started: 'doing',
  done: 'done', x: 'done', finished: 'done', complete: 'done',
  waiting: 'waiting', '?': 'waiting', blocked: 'waiting', wait: 'waiting',
  dropped: 'dropped', '-': 'dropped', cancelled: 'dropped', canceled: 'dropped', drop: 'dropped',
};
function normStatus(s) {
  const v = STATUS_ALIASES[String(s || '').toLowerCase()];
  if (!v) throw new UserError(`Unknown status "${s}". Use todo, doing, done, waiting or dropped.`);
  return v;
}

async function change(file, fn) {
  try {
    return await core.updatePlan(file, fn);
  } catch (err) {
    if (err instanceof core.PlanEditError) throw new UserError(err.message, err.code);
    if (err.code === 'conflict') throw new UserError('The plan changed while editing; nothing was written. Try again.', 'conflict');
    throw err;
  }
}

async function setStatus(ref, step, status, note) {
  const file = resolveProject(ref);
  status = normStatus(status);
  if (status === 'waiting' && !(note && note.trim())) {
    throw new UserError('Setting "waiting" needs a note: what decision, test or approval is needed from the user?');
  }
  await change(file, t => {
    let x = core.setStatus(t, step, status);
    if (note && note.trim()) x = core.addNote(x, step, note);
    return x;
  });
  return { file, step: stepView(core.parsePlan(fs.readFileSync(file, 'utf8')).steps.find(s => s.id === String(step))) };
}

async function addStep(ref, phase, text, { status = 'todo', note } = {}) {
  const file = resolveProject(ref);
  const r = await change(file, t => core.addStep(t, phase, text, { status: normStatus(status), note }));
  return { file, id: r.id };
}

async function addNote(ref, step, note) {
  const file = resolveProject(ref);
  await change(file, t => core.addNote(t, step, note));
  return { file, step: String(step) };
}

async function editStep(ref, step, text) {
  const file = resolveProject(ref);
  await change(file, t => core.setText(t, step, text));
  return { file, step: String(step) };
}

async function moveStep(ref, step, phase) {
  const file = resolveProject(ref);
  const r = await change(file, t => core.moveStep(t, step, phase));
  return { file, from: String(step), id: r.id };
}

async function addPhase(ref, title, goal) {
  const file = resolveProject(ref);
  const r = await change(file, t => core.addPhase(t, title, { goal }));
  return { file, number: r.number };
}

function validate(ref) {
  const file = resolveProject(ref);
  return { file, issues: core.validatePlan(parseFile(file)) };
}

function init(folder, { name, relPath, rules, register = true } = {}) {
  let file;
  try {
    file = core.createPlan({ folder: folder || process.cwd(), name, relPath, addRules: rules });
  } catch (err) {
    throw new UserError(err.message, err.code);
  }
  if (register) core.addToRegistry(file);
  return { file, registered: register };
}

// ---------------------------------------------------------------- ideas
// Ideas are numbered from 1 here (CLI and MCP); core uses 0-based indexes.

const ideaView = i => ({ number: i.index + 1, title: i.title, date: i.date || undefined, description: i.description || undefined });
const ideaIndex = n => {
  const i = Number(n);
  if (!Number.isInteger(i) || i < 1) throw new UserError(`"${n}" is not an idea number. See: plantable ideas`);
  return i - 1;
};

async function ideaChange(fn) {
  try {
    return await fn();
  } catch (err) {
    if (err instanceof core.IdeaError || err.code === 'exists' || err.code === 'outside') throw new UserError(err.message, err.code);
    if (err.code === 'conflict') throw new UserError('The ideas file changed meanwhile; nothing was written. Try again.', 'conflict');
    throw err;
  }
}

async function listIdeas() {
  const r = await core.readIdeas();
  return { file: r.file, ideas: r.ideas.map(ideaView) };
}

async function addIdea(title, description) {
  const r = await ideaChange(() => core.updateIdeas(t => core.addIdea(t, title, description)));
  return { file: core.ideasFile(), number: r.index + 1 };
}

async function editIdea(number, { title, description } = {}) {
  const index = ideaIndex(number);
  await ideaChange(() => core.updateIdeas(t => core.editIdea(t, index, { title, description })));
  return { file: core.ideasFile(), number: index + 1 };
}

async function removeIdea(number) {
  const index = ideaIndex(number);
  const r = await ideaChange(() => core.updateIdeas(t => core.removeIdea(t, index)));
  return { file: core.ideasFile(), removed: r.removed.title };
}

async function startIdea(number, folder, { relPath, rules } = {}) {
  const index = ideaIndex(number);
  return ideaChange(() => core.startIdea(index, path.resolve(folder || process.cwd()), { relPath, addRules: !!rules }));
}

function register(ref) {
  const file = resolveProject(ref);
  return { file, added: core.addToRegistry(file) };
}

module.exports = {
  UserError, resolveProject, summary, listProjects, listWaiting,
  setStatus, addStep, addNote, editStep, moveStep, addPhase, validate, init, register, normStatus,
  listIdeas, addIdea, editIdea, removeIdea, startIdea,
};
