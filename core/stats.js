// Values computed from a parsed plan. Nothing here is ever written to the file.

function count(steps) {
  const c = { total: 0, todo: 0, doing: 0, done: 0, waiting: 0, dropped: 0 };
  for (const s of steps) {
    if (!s.status) continue;
    c.total++;
    c[s.status]++;
  }
  const counted = c.total - c.dropped;
  c.progress = counted ? c.done / counted : 0;
  return c;
}

function phaseState(c) {
  if (!c.total) return 'empty';
  if (c.done && c.done + c.dropped === c.total) return 'done';
  if (c.done || c.doing || c.waiting) return 'active';
  return c.dropped === c.total ? 'dropped' : 'todo';
}

/** First step in progress; otherwise the first step still to do. */
function nextStep(plan) {
  return plan.steps.find(s => s.status === 'doing') || plan.steps.find(s => s.status === 'todo') || null;
}

function summarize(plan) {
  const phases = plan.phases.map(p => {
    const c = count(p.steps);
    return { number: p.number, title: p.title, goal: p.goal, doneWhen: p.doneWhen, line: p.line, counts: c, state: phaseState(c) };
  });
  const next = nextStep(plan);
  const current = next
    ? phases.find(p => p.number === next.phase)
    : phases[phases.length - 1] || null;
  return {
    project: plan.project,
    status: plan.status,
    counts: count(plan.steps),
    phases,
    next,
    currentPhase: current || null,
    waiting: plan.steps.filter(s => s.status === 'waiting'),
    doing: plan.steps.filter(s => s.status === 'doing'),
  };
}

module.exports = { summarize, nextStep, count };
