// Reads a PlanTable plan (markdown) into a structure. Pure: no file system, no Electron.
// The format is described in docs/PLAN-FORMAT.md.

const MARKERS = { ' ': 'todo', '/': 'doing', x: 'done', X: 'done', '?': 'waiting', '-': 'dropped' };
const MARKER_OF = { todo: ' ', doing: '/', done: 'x', waiting: '?', dropped: '-' };
const STATUSES = Object.keys(MARKER_OF);
const PROJECT_STATUSES = ['active', 'paused', 'done'];

const RE = {
  heading: /^(#{1,6})\s+(.*?)\s*#*\s*$/,
  phase: /^(Faz|Phase)\s+(\d+)\s*(?:[·:\-–—]\s*(.*))?$/i,
  step: /^[-*+] \[(.)\] ?(.*)$/,
  id: /^(\d+)\.(\d+)(?:\s+(.*))?$/,
  date: /\s*\((\d{2}\.\d{2}\.\d{4}|\d{4}-\d{2}-\d{2})\)\s*$/,
  goal: /^\*\*(?:Hedef|Goal):\*\*\s*(.*)$/i,
  doneWhen: /^\*\*(?:Bitti sayılır|Done when):\*\*\s*(.*)$/i,
  fence: /^\s*(```|~~~)/,
  indented: /^(?: {2,}|\t)\S/,
  noteItem: /^[-*+] (?:\[(.)\] )?(.*)$/,
};

// "King · Yol Haritası" -> "King". Numbers ("01 · …") and generic words ("Yol Haritası", "Roadmap") are not names;
// a title made only of those gives null, so the caller falls back to the repo folder name.
const GENERIC_TITLE = /^(yol haritas[ıi]|roadmap|plan)(?![\p{L}\p{N}])/iu;
function nameFromTitle(title) {
  if (!title) return null;
  const parts = title.split(/\s+·\s+/).map(s => s.trim()).filter(p => p && !/^\d+$/.test(p) && !GENERIC_TITLE.test(p));
  return parts[0] || null;
}

function splitLines(text) {
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const finalNewline = text.endsWith('\n');
  const body = finalNewline ? text.slice(0, -eol.length) : text;
  return { lines: body === '' && !finalNewline ? [] : body.split(/\r?\n/), eol, finalNewline };
}

function joinLines({ lines, eol, finalNewline }) {
  return lines.join(eol) + (finalNewline ? eol : '');
}

function parseFrontmatter(lines) {
  if (lines[0] !== '---') return null;
  const end = lines.indexOf('---', 1);
  if (end < 0) return null;
  const data = {};
  for (let i = 1; i < end; i++) {
    const m = /^([A-Za-z0-9_-]+)\s*:\s*(.*?)\s*(?:#.*)?$/.exec(lines[i]);
    if (m) data[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
  }
  return { start: 0, end, data };
}

// Splits "1.2 Some text (25.11.2026)" into its parts.
function parseStepBody(body) {
  const out = { id: null, major: null, minor: null, text: body.trim(), date: null };
  const m = RE.id.exec(out.text);
  if (m) {
    out.id = `${m[1]}.${m[2]}`;
    out.major = +m[1];
    out.minor = +m[2];
    out.text = (m[3] || '').trim();
  }
  const d = RE.date.exec(out.text);
  if (d) {
    out.date = d[1];
    out.text = out.text.slice(0, d.index).trim();
  }
  return out;
}

function parseNotes(noteLines) {
  const notes = [];
  for (const { raw, line } of noteLines) {
    const s = raw.replace(/^\s+/, '');
    if (!s) continue;
    const m = RE.noteItem.exec(s);
    if (m && m[1] !== undefined && m[1] in MARKERS) {
      notes.push({ line, kind: 'subtask', done: MARKERS[m[1]] === 'done', text: m[2] });
    } else if (m) {
      notes.push({ line, kind: 'note', text: m[2] });
    } else if (notes.length) {
      notes[notes.length - 1].text += ' ' + s; // wrapped continuation line
    } else {
      notes.push({ line, kind: 'note', text: s });
    }
  }
  return notes;
}

/**
 * Parses plan text. Line numbers in the result are 0-based indexes into `lines`.
 * @param {string} text
 * @param {{ fallbackName?: string }} [opts]
 */
function parsePlan(text, opts = {}) {
  const split = splitLines(text);
  const { lines } = split;
  const frontmatter = parseFrontmatter(lines);
  const phases = [];
  const steps = [];
  const stray = []; // checkbox lines outside any phase
  let title = null;
  let phase = null;
  let step = null; // step whose note block may still continue
  let inFence = false;

  const closeStep = () => {
    if (!step) return;
    // Trailing blank lines do not belong to the step block.
    while (step.noteLines.length && !step.noteLines[step.noteLines.length - 1].raw.trim()) step.noteLines.pop();
    step.endLine = step.noteLines.length ? step.noteLines[step.noteLines.length - 1].line : step.line;
    step.notes = parseNotes(step.noteLines);
    delete step.noteLines;
    step = null;
  };
  const closePhase = endLine => {
    closeStep();
    if (phase) phase.endLine = endLine;
    phase = null;
  };

  for (let i = frontmatter ? frontmatter.end + 1 : 0; i < lines.length; i++) {
    const raw = lines[i];

    if (RE.fence.test(raw)) inFence = !inFence;
    if (inFence || RE.fence.test(raw)) {
      if (step && (RE.indented.test(raw) || !raw.trim())) step.noteLines.push({ raw, line: i });
      else closeStep();
      continue;
    }

    // Note lines of the current step: indented, or blank lines between indented ones.
    if (step && (RE.indented.test(raw) || !raw.trim())) {
      step.noteLines.push({ raw, line: i });
      continue;
    }
    closeStep();

    const h = RE.heading.exec(raw);
    if (h) {
      const level = h[1].length;
      if (level <= 2) {
        closePhase(i - 1);
        if (level === 1 && title === null) title = h[2];
        if (level === 2) {
          const pm = RE.phase.exec(h[2]);
          if (pm) {
            phase = { number: +pm[2], word: pm[1], title: (pm[3] || '').trim(), line: i, endLine: i, goal: null, doneWhen: null, doneWhenLine: null, steps: [] };
            phases.push(phase);
          }
        }
      }
      continue;
    }

    const sm = RE.step.exec(raw);
    if (sm) {
      const body = parseStepBody(sm[2]);
      const s = {
        ...body,
        marker: sm[1],
        status: MARKERS[sm[1]] || null,
        phase: phase ? phase.number : null,
        line: i,
        endLine: i,
        noteLines: [],
        notes: [],
      };
      if (phase) { phase.steps.push(s); steps.push(s); } else stray.push(s);
      step = s;
      continue;
    }

    if (phase) {
      const g = RE.goal.exec(raw);
      if (g) phase.goal = g[1];
      const d = RE.doneWhen.exec(raw);
      if (d) { phase.doneWhen = d[1]; phase.doneWhenLine = i; }
    }
  }
  closePhase(lines.length - 1);
  // Tighten phase ends so they do not include trailing blank lines.
  for (const p of phases) while (p.endLine > p.line && !lines[p.endLine].trim()) p.endLine--;

  const fm = frontmatter ? frontmatter.data : {};
  return {
    ...split,
    frontmatter,
    title,
    project: fm.project || nameFromTitle(title) || opts.fallbackName || null,
    status: fm.status || 'active',
    phases,
    steps,
    stray,
  };
}

module.exports = { parsePlan, nameFromTitle, splitLines, joinLines, parseStepBody, MARKERS, MARKER_OF, STATUSES, PROJECT_STATUSES, RE };
