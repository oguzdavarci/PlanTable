// Checks a parsed plan for problems. Returns warnings; never throws and never changes anything.
// Line numbers in the result are 1-based, as an editor shows them.

const { PROJECT_STATUSES } = require('./parse');

const MESSAGES = {
  'duplicate-id': id => `Step ${id} appears more than once`,
  'missing-id': () => 'Step has no number (expected "N.M Text")',
  'phase-mismatch': (id, n) => `Step ${id} is in phase ${n}`,
  'unknown-marker': m => `Unknown status marker [${m}] (use [ ] [/] [x] [?] [-])`,
  'step-outside-phase': () => 'Checkbox line is not inside any phase',
  'bad-status': s => `Unknown project status "${s}" (use ${PROJECT_STATUSES.join(', ')})`,
  'duplicate-phase': n => `Phase ${n} appears more than once`,
  'no-phases': () => 'No phases found (expected "## Faz N · Name")',
};

function issue(code, line, ...args) {
  return { code, line: line + 1, message: MESSAGES[code](...args) };
}

function validatePlan(plan) {
  const out = [];
  if (plan.frontmatter && plan.frontmatter.data.status && !PROJECT_STATUSES.includes(plan.frontmatter.data.status)) {
    const line = plan.lines.findIndex((l, i) => i > 0 && i < plan.frontmatter.end && /^status\s*:/.test(l));
    out.push(issue('bad-status', line, plan.frontmatter.data.status));
  }
  if (!plan.phases.length) out.push(issue('no-phases', 0));

  const phaseSeen = new Set();
  for (const p of plan.phases) {
    if (phaseSeen.has(p.number)) out.push(issue('duplicate-phase', p.line, p.number));
    phaseSeen.add(p.number);
  }

  const seen = new Map();
  for (const s of plan.steps) {
    if (!s.status) out.push(issue('unknown-marker', s.line, s.marker));
    if (!s.id) { out.push(issue('missing-id', s.line)); continue; }
    if (seen.has(s.id)) out.push(issue('duplicate-id', s.line, s.id));
    else seen.set(s.id, s);
    if (s.major !== s.phase) out.push(issue('phase-mismatch', s.line, s.id, s.phase));
  }
  for (const s of plan.stray) out.push(issue('step-outside-phase', s.line));

  return out.sort((a, b) => a.line - b.line);
}

module.exports = { validatePlan };
