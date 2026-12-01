// Line-level edits on plan text. Every function takes the full text and returns new text;
// only the lines that belong to the edited step or phase change, everything else stays byte for byte.

const { parsePlan, joinLines, MARKER_OF, STATUSES } = require('./parse');

class PlanEditError extends Error {
  constructor(code, message) { super(message); this.code = code; }
}

function pad(n) { return String(n).padStart(2, '0'); }

/** Picks the date style already used in the file (ISO or DD.MM.YYYY); defaults to DD.MM.YYYY. */
function formatDate(plan, date = new Date()) {
  const iso = plan.steps.some(s => s.date && s.date.includes('-'));
  const y = date.getFullYear(), m = pad(date.getMonth() + 1), d = pad(date.getDate());
  return iso ? `${y}-${m}-${d}` : `${d}.${m}.${y}`;
}

function findStep(plan, id) {
  const s = plan.steps.find(x => x.id === String(id));
  if (!s) throw new PlanEditError('step-not-found', `Step ${id} not found`);
  return s;
}

function findPhase(plan, number) {
  const p = plan.phases.find(x => x.number === +number);
  if (!p) throw new PlanEditError('phase-not-found', `Phase ${number} not found`);
  return p;
}

function cleanText(text) {
  const t = String(text).replace(/\s*\r?\n\s*/g, ' ').trim();
  if (!t) throw new PlanEditError('empty-text', 'Text is empty');
  return t;
}

// Rebuilds a step line, keeping the original bullet character.
function stepLine(original, { marker, id, text, date }) {
  const bullet = original ? original[0] : '-';
  return `${bullet} [${marker}] ${id ? id + ' ' : ''}${text}${date ? ` (${date})` : ''}`;
}

function render(plan) { return joinLines(plan); }

/**
 * Changes a step's status. Moving to done or dropped stamps today's date if there is none;
 * moving back to todo/doing/waiting removes the date.
 */
function setStatus(text, id, status, { today } = {}) {
  if (!STATUSES.includes(status)) throw new PlanEditError('bad-status', `Unknown status: ${status}`);
  const plan = parsePlan(text);
  const s = findStep(plan, id);
  const closed = status === 'done' || status === 'dropped';
  const date = closed ? (s.date || formatDate(plan, today)) : null;
  plan.lines[s.line] = stepLine(plan.lines[s.line], { marker: MARKER_OF[status], id: s.id, text: s.text, date });
  return render(plan);
}

function setText(text, id, newText) {
  const plan = parsePlan(text);
  const s = findStep(plan, id);
  plan.lines[s.line] = stepLine(plan.lines[s.line], { marker: s.marker, id: s.id, text: cleanText(newText), date: s.date });
  return render(plan);
}

/** Adds a note line under a step (after its existing notes). */
function addNote(text, id, note) {
  const plan = parsePlan(text);
  const s = findStep(plan, id);
  plan.lines.splice(s.endLine + 1, 0, `  - ${cleanText(note)}`);
  return render(plan);
}

function nextId(p) {
  const minors = p.steps.filter(s => s.major === p.number).map(s => s.minor);
  return `${p.number}.${minors.length ? Math.max(...minors) + 1 : 1}`;
}

// Puts step lines at the end of a phase: after the last step, else before "Done when", else at the phase end.
function placeInPhase(plan, p, block) {
  const lines = [...block];
  let at;
  if (p.steps.length) {
    at = p.steps[p.steps.length - 1].endLine + 1;
  } else if (p.doneWhenLine !== null) {
    at = p.doneWhenLine;
    lines.push('');
  } else {
    at = p.endLine + 1;
    lines.unshift('');
  }
  plan.lines.splice(at, 0, ...lines);
}

// Removes lines [from, to] and collapses the double blank line that can leave behind.
function cut(plan, from, to) {
  plan.lines.splice(from, to - from + 1);
  if (from > 0 && from < plan.lines.length && !plan.lines[from - 1].trim() && !plan.lines[from].trim()) plan.lines.splice(from, 1);
}

/**
 * Adds a step to the end of a phase and returns { text, id }.
 * The id continues from the phase's highest step number.
 */
function addStep(text, phaseNumber, stepText, { status = 'todo', note, today } = {}) {
  if (!STATUSES.includes(status)) throw new PlanEditError('bad-status', `Unknown status: ${status}`);
  const plan = parsePlan(text);
  const p = findPhase(plan, phaseNumber);
  const id = nextId(p);
  const closed = status === 'done' || status === 'dropped';
  const block = [stepLine(null, { marker: MARKER_OF[status], id, text: cleanText(stepText), date: closed ? formatDate(plan, today) : null })];
  if (note) block.push(`  - ${cleanText(note)}`);
  placeInPhase(plan, p, block);
  return { text: render(plan), id };
}

/** Removes a step and its notes. Prefer setStatus(..., 'dropped') so history stays visible. */
function removeStep(text, id) {
  const plan = parsePlan(text);
  const s = findStep(plan, id);
  cut(plan, s.line, s.endLine);
  return render(plan);
}

/**
 * Moves a step (with its notes) to the end of another phase and returns { text, id }.
 * The step gets the next number in the target phase; its status, date and notes stay.
 */
function moveStep(text, id, phaseNumber) {
  let plan = parsePlan(text);
  const s = findStep(plan, id);
  findPhase(plan, phaseNumber);
  if (s.phase === +phaseNumber) throw new PlanEditError('same-phase', `Step ${id} is already in phase ${phaseNumber}`);
  const block = plan.lines.slice(s.line, s.endLine + 1);
  cut(plan, s.line, s.endLine);
  plan = parsePlan(render(plan));
  const p = findPhase(plan, phaseNumber);
  const newId = nextId(p);
  block[0] = stepLine(block[0], { marker: s.marker, id: newId, text: s.text, date: s.date });
  placeInPhase(plan, p, block);
  return { text: render(plan), id: newId };
}

/** Appends a new phase after the last phase and returns { text, number }. */
function addPhase(text, title, { goal } = {}) {
  const plan = parsePlan(text);
  const last = plan.phases[plan.phases.length - 1];
  const number = last ? Math.max(...plan.phases.map(p => p.number)) + 1 : 1;
  const word = last ? last.word : 'Faz';
  const block = [`## ${word} ${number} · ${cleanText(title)}`];
  if (goal) block.push('', `**${word.toLowerCase() === 'phase' ? 'Goal' : 'Hedef'}:** ${cleanText(goal)}`);

  // Insert right after the last phase's content (or at the end), with exactly one blank line around it.
  let at = last ? last.endLine + 1 : plan.lines.length;
  while (at > 0 && !plan.lines[at - 1].trim()) at--;
  let blanks = 0;
  while (at + blanks < plan.lines.length && !plan.lines[at + blanks].trim()) blanks++;
  const more = at + blanks < plan.lines.length;
  plan.lines.splice(at, blanks, ...(at > 0 ? [''] : []), ...block, ...(more ? [''] : []));
  plan.finalNewline = true;
  return { text: render(plan), number };
}

module.exports = { setStatus, setText, addNote, addStep, removeStep, moveStep, addPhase, formatDate, PlanEditError };
