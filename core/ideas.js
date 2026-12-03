// Ideas: projects you may start one day. One markdown file next to the project list (projects.json):
//
//   # Fikirler
//
//   ## Recipe scaler (29.11.2026)
//
//   What it is, why, for whom. Free text, any number of lines.
//
// Each "## " heading is an idea; the date in parentheses is when it was added; the text up to the next
// heading is its description. Newest first. Text before the first idea is kept as is.
// "Start" turns an idea into a project: a plan from the template (with the description as its main idea),
// registered, and the idea removed from the list.

const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const { splitLines, joinLines } = require('./parse');
const { hashOf, writePlan, PlanConflictError } = require('./io');
const { dataDir, addToRegistry } = require('./registry');
const { createPlan } = require('./template');

const HEADING = /^##\s+(.*?)\s*$/;
const DATE = /\s*\((\d{2}\.\d{2}\.\d{4}|\d{4}-\d{2}-\d{2})\)$/;
const FENCE = /^\s*(```|~~~)/;
const HEADER = ['# Fikirler', '', 'Bir gün yapmak istediğim projeler. PlanTable bu dosyayı okur ve yazar.', ''];

class IdeaError extends Error {
  constructor(code, message) { super(message); this.code = code; }
}

const ideasFile = (dir = dataDir()) => path.join(dir, 'ideas.md');

function parseIdeas(text) {
  const split = splitLines(text);
  const { lines } = split;
  const ideas = [];
  let inFence = false;
  for (let i = 0; i < lines.length; i++) {
    if (FENCE.test(lines[i])) inFence = !inFence;
    const h = !inFence && HEADING.exec(lines[i]);
    if (!h) continue;
    if (ideas.length) ideas[ideas.length - 1].endLine = i - 1;
    const d = DATE.exec(h[1]);
    ideas.push({ title: d ? h[1].slice(0, d.index).trim() : h[1], date: d ? d[1] : null, line: i, endLine: lines.length - 1 });
  }
  ideas.forEach((idea, index) => {
    idea.index = index;
    idea.body = lines.slice(idea.line + 1, idea.endLine + 1).join('\n').replace(/^\n+|\s+$/g, '');
    idea.description = idea.body.replace(/^\\(?=#)/gm, ''); // undo the escaping done in blockLines
  });
  return { ...split, ideas };
}

const pad = n => String(n).padStart(2, '0');
const today = (d = new Date()) => `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`;

function cleanTitle(title) {
  const t = String(title || '').replace(/\s+/g, ' ').trim();
  if (!t) throw new IdeaError('empty-title', 'An idea needs a title');
  return t;
}

// The lines of one idea. A description line starting with "#" is escaped so it cannot become a heading.
function blockLines(title, date, description) {
  const body = String(description || '').replace(/\r\n?/g, '\n').replace(/\s+$/, '');
  const out = [`## ${title}${date ? ` (${date})` : ''}`];
  if (body) out.push('', ...body.split('\n').map(l => (/^#/.test(l) ? '\\' + l : l)));
  out.push('');
  return out;
}

function findIdea(parsed, index) {
  const idea = parsed.ideas[index];
  if (!idea) throw new IdeaError('idea-not-found', `Idea ${Number(index) + 1} not found`);
  return idea;
}

// Joins lines back; runs of blank lines collapse to one and the file ends with a single newline.
const finish = (parsed, lines) => joinLines({ ...parsed, lines, finalNewline: false }).replace(/(\r?\n){3,}/g, parsed.eol + parsed.eol).replace(/\s+$/, '') + parsed.eol;

/** Adds an idea at the top of the list. Returns { text, index: 0 }. */
function addIdea(text, title, description, { date = today() } = {}) {
  title = cleanTitle(title);
  const parsed = parseIdeas(text || '');
  const lines = parsed.lines.length ? [...parsed.lines] : [...HEADER];
  const at = parsed.ideas.length ? parsed.ideas[0].line : lines.length;
  const block = blockLines(title, date, description);
  if (at > 0 && lines[at - 1].trim() !== '') block.unshift('');
  lines.splice(at, 0, ...block);
  return { text: finish(parsed, lines), index: 0 };
}

/** Changes an idea's title and/or description; the date stays. */
function editIdea(text, index, { title, description } = {}) {
  const parsed = parseIdeas(text);
  const idea = findIdea(parsed, index);
  const lines = [...parsed.lines];
  const next = blockLines(title === undefined ? idea.title : cleanTitle(title), idea.date, description === undefined ? idea.description : description);
  lines.splice(idea.line, idea.endLine - idea.line + 1, ...next);
  return { text: finish(parsed, lines) };
}

function removeIdea(text, index) {
  const parsed = parseIdeas(text);
  const idea = findIdea(parsed, index);
  const lines = [...parsed.lines];
  lines.splice(idea.line, idea.endLine - idea.line + 1);
  return { text: finish(parsed, lines), removed: { title: idea.title, description: idea.description } };
}

// ---------------------------------------------------------------- file

async function readIdeas(dir) {
  const file = ideasFile(dir);
  let text = '';
  try { text = await fsp.readFile(file, 'utf8'); } catch (err) { if (err.code !== 'ENOENT') throw err; }
  const { ideas } = parseIdeas(text);
  return {
    file, text, hash: text ? hashOf(text) : null,
    ideas: ideas.map(i => ({ index: i.index, title: i.title, date: i.date, description: i.description })),
  };
}

/**
 * Applies `change(text) -> { text, ... }` to the ideas file and writes it only if nobody changed it meanwhile.
 * `expectedHash` (optional) is the hash the caller's view was based on; a mismatch is a conflict too.
 */
async function updateIdeas(change, { dir, expectedHash } = {}) {
  const { file, text, hash } = await readIdeas(dir);
  if (expectedHash !== undefined && expectedHash !== hash) throw new PlanConflictError(file);
  const result = change(text);
  if (result.text === text) return { ...result, hash, changed: false };
  await fsp.mkdir(path.dirname(file), { recursive: true });
  const newHash = await writePlan(file, result.text, hash ? { expectedHash: hash } : {});
  return { ...result, hash: newHash, changed: true };
}

/**
 * Turns idea `index` into a project: creates the plan in `folder` (template, idea title as the name,
 * description as the main idea), registers it, and removes the idea. Returns { file, title }.
 */
async function startIdea(index, folder, { dir, expectedHash, relPath, addRules = false } = {}) {
  const { ideas, hash } = await readIdeas(dir);
  if (expectedHash !== undefined && expectedHash !== hash) throw new PlanConflictError(ideasFile(dir));
  const idea = ideas[index];
  if (!idea) throw new IdeaError('idea-not-found', `Idea ${Number(index) + 1} not found`);
  const file = createPlan({ folder, name: idea.title, relPath, addRules, mainIdea: idea.description });
  addToRegistry(file, dir);
  await updateIdeas(t => removeIdea(t, index), { dir, expectedHash: hash });
  return { file, title: idea.title };
}

module.exports = { ideasFile, parseIdeas, addIdea, editIdea, removeIdea, readIdeas, updateIdeas, startIdea, IdeaError };
