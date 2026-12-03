// plantable: command line for PlanTable plans. Every command takes --json for machine-readable output.
const path = require('path');
const svc = require('./service');
const core = require('../core');

const HELP = `plantable: track roadmaps (phases and steps) kept as markdown in your repos

Usage: plantable <command> [args] [--project <name|path>] [--json]

Reading
  list                         registered projects: progress, current phase, next step, waiting
  show [project]               the whole plan: phases, steps, notes, warnings
  next [project]               the step to work on now (and what is in progress / waiting)
  waiting [project]            steps waiting for the user, across all projects
  validate [project]           check the plan file; exit code 1 if there are warnings

Editing (the PlanTable app updates live)
  start <step>                 mark a step in progress            (same as: set <step> doing)
  done <step>                  mark a step done, adds today's date (same as: set <step> done)
  set <step> <status>          status: todo | doing | done | waiting | dropped  [--note "..."]
  wait <step> "<question>"     mark a step waiting for the user, with the question as a note
  add <phase> "<text>"         add a step at the end of a phase (gets the next number) [--status s] [--note "..."]
  note <step> "<text>"         add a note under a step
  edit <step> "<text>"         change a step's text
  move <step> <phase>          move a step (with its notes) to another phase
  phase "<title>"              add a phase at the end [--goal "..."]

Ideas (projects you may start one day; kept in ideas.md next to the project list)
  ideas                        list ideas, numbered, newest first
  idea add "<title>"           add an idea [--description "..."]
  idea edit <n>                change an idea [--title "..."] [--description "..."]
  idea remove <n>              delete an idea
  idea start <n> [folder]      turn an idea into a project: creates docs/ROADMAP.md in the folder,
                               registers it and removes the idea [--path ...] [--rules]

Setup
  init [folder]                create docs/ROADMAP.md from the template and register it
                               [--name "..."] [--path docs/ROADMAP.md] [--rules: add AI rules to CLAUDE.md]
  register [project]           add a plan to the list the app shows
  rules [plan path]            print the rules to paste into CLAUDE.md / AGENTS.md
  mcp                          run the MCP server on stdio (for Claude Code and other MCP clients)

Without --project, the plan of the current repo is used (docs/*ROADMAP*.md, searched upward).
Format: ${core.FORMAT_URL}`;

function parseArgs(argv) {
  const args = [], opts = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--json') opts.json = true;
    else if (a === '-h' || a === '--help') opts.help = true;
    else if (a.startsWith('--')) {
      const [k, v] = a.slice(2).split(/=(.*)/s);
      if (v !== undefined) opts[k] = v;
      else if (argv[i + 1] !== undefined && !argv[i + 1].startsWith('--')) opts[k] = argv[++i];
      else opts[k] = true;
    } else args.push(a);
  }
  return { args, opts };
}

const MARK = { todo: '[ ]', doing: '[/]', done: '[x]', waiting: '[?]', dropped: '[-]' };
const stepLine = s => `${MARK[s.status] || '[ ]'} ${s.id} ${s.text}${s.date ? ` (${s.date})` : ''}`;
const notesOf = (s, pad = '    ') => [...(s.notes || []).map(n => `${pad}- ${n}`), ...(s.subtasks || []).map(n => `${pad}- [${n.done ? 'x' : ' '}] ${n.text}`)];

function printSummary(s) {
  const out = [`${s.project} · ${s.progress}% (${s.counts.done}/${s.counts.total - s.counts.dropped})`, `  ${path.relative(process.cwd(), s.file) || s.file}`];
  if (s.current_phase) out.push(`  Phase ${s.current_phase.number} · ${s.current_phase.title}`);
  if (s.next_step) out.push(`  Next: ${stepLine(s.next_step)}`, ...notesOf(s.next_step, '        '));
  else out.push('  Next: (nothing to do)');
  for (const w of s.waiting) out.push(`  Waiting for you: ${stepLine(w)}`, ...notesOf(w, '        '));
  return out.join('\n');
}

function printPlan(s) {
  const out = [printSummary(s), ''];
  for (const p of s.phases) {
    out.push(`## Phase ${p.number} · ${p.title}  [${p.state}]`);
    if (p.goal) out.push(`   Goal: ${p.goal}`);
    for (const st of p.steps) out.push(`   ${stepLine(st)}`, ...notesOf(st, '       '));
    if (p.done_when) out.push(`   Done when: ${p.done_when}`);
    out.push('');
  }
  for (const i of s.issues) out.push(`! line ${i.line}: ${i.message}`);
  return out.join('\n').trimEnd();
}

async function run(argv) {
  const { args, opts } = parseArgs(argv);
  const [cmd, ...rest] = args;
  const project = opts.project;
  const emit = (data, text) => console.log(opts.json ? JSON.stringify(data, null, 2) : text);

  if (!cmd || opts.help || cmd === 'help') { console.log(HELP); return 0; }
  switch (cmd) {
    case 'list': {
      const list = svc.listProjects();
      emit(list, list.length ? list.map(p => p.error
        ? `${p.project}: ${p.error} (${p.file})`
        : `${p.project.padEnd(16)} ${String(p.progress).padStart(3)}%  ${p.current_phase ? `Phase ${p.current_phase.number} · ${p.current_phase.title}` : ''}${p.next_step ? `\n${' '.repeat(22)}next ${p.next_step.id} ${p.next_step.text}` : ''}${p.waiting ? `\n${' '.repeat(22)}${p.waiting} waiting for you` : ''}`).join('\n')
        : 'No projects yet. Add one with: plantable init  or  plantable register <plan.md>');
      return 0;
    }
    case 'show': { const s = svc.summary(svc.resolveProject(rest[0] || project), { phases: true }); emit(s, printPlan(s)); return 0; }
    case 'next': { const s = svc.summary(svc.resolveProject(rest[0] || project)); emit(s, printSummary(s)); return 0; }
    case 'waiting': {
      const w = svc.listWaiting(rest[0] || project);
      emit(w, w.length ? w.map(x => [`${x.project} ${stepLine(x)}`, ...notesOf(x)].join('\n')).join('\n') : 'Nothing is waiting for you.');
      return 0;
    }
    case 'validate': {
      const r = svc.validate(rest[0] || project);
      emit(r, r.issues.length ? r.issues.map(i => `line ${i.line}: ${i.message}`).join('\n') : 'OK');
      return r.issues.length ? 1 : 0;
    }
    case 'start': case 'done': case 'set': case 'wait': {
      const step = rest[0];
      const status = cmd === 'start' ? 'doing' : cmd === 'done' ? 'done' : cmd === 'wait' ? 'waiting' : rest[1];
      const note = cmd === 'wait' ? rest[1] : opts.note;
      if (!step || !status) throw new svc.UserError(`Usage: plantable ${cmd === 'set' ? 'set <step> <status>' : cmd === 'wait' ? 'wait <step> "<question>"' : `${cmd} <step>`}`);
      const r = await svc.setStatus(project, step, status, note);
      emit(r, stepLine(r.step));
      return 0;
    }
    case 'add': {
      const [phase, text] = rest;
      if (phase === undefined || !text) throw new svc.UserError('Usage: plantable add <phase> "<text>"');
      const r = await svc.addStep(project, phase, text, { status: opts.status, note: opts.note });
      emit(r, `Added ${r.id}`);
      return 0;
    }
    case 'note': {
      const [step, text] = rest;
      if (!step || !text) throw new svc.UserError('Usage: plantable note <step> "<text>"');
      emit(await svc.addNote(project, step, text), `Note added to ${step}`);
      return 0;
    }
    case 'edit': {
      const [step, text] = rest;
      if (!step || !text) throw new svc.UserError('Usage: plantable edit <step> "<text>"');
      emit(await svc.editStep(project, step, text), `Edited ${step}`);
      return 0;
    }
    case 'move': {
      const [step, phase] = rest;
      if (!step || phase === undefined) throw new svc.UserError('Usage: plantable move <step> <phase>');
      const r = await svc.moveStep(project, step, phase);
      emit(r, `Moved ${r.from} → ${r.id}`);
      return 0;
    }
    case 'phase': {
      if (!rest[0]) throw new svc.UserError('Usage: plantable phase "<title>" [--goal "..."]');
      const r = await svc.addPhase(project, rest[0], opts.goal);
      emit(r, `Added phase ${r.number}`);
      return 0;
    }
    case 'init': {
      const r = svc.init(rest[0], { name: opts.name, relPath: opts.path, rules: !!opts.rules });
      emit(r, `Created ${r.file}${r.registered ? ' (registered; the app shows it)' : ''}`);
      return 0;
    }
    case 'register': {
      const r = svc.register(rest[0] || project);
      emit(r, r.added ? `Registered ${r.file}` : `Already registered: ${r.file}`);
      return 0;
    }
    case 'ideas': {
      const r = await svc.listIdeas();
      emit(r, r.ideas.length ? r.ideas.map(i => `${String(i.number).padStart(3)}. ${i.title}${i.date ? `  (${i.date})` : ''}${i.description ? '\n' + i.description.split('\n').map(l => '     ' + l).join('\n') : ''}`).join('\n')
        : 'No ideas yet. Add one with: plantable idea add "<title>"');
      return 0;
    }
    case 'idea': {
      const [sub, a, b] = rest;
      const description = opts.description ?? opts.note;
      if (sub === 'add') {
        if (!a) throw new svc.UserError('Usage: plantable idea add "<title>" [--description "..."]');
        const r = await svc.addIdea(a, description);
        emit(r, `Added idea ${r.number}`);
      } else if (sub === 'edit') {
        if (!a || (opts.title === undefined && description === undefined)) throw new svc.UserError('Usage: plantable idea edit <n> [--title "..."] [--description "..."]');
        const r = await svc.editIdea(a, { title: opts.title, description });
        emit(r, `Edited idea ${r.number}`);
      } else if (sub === 'remove') {
        if (!a) throw new svc.UserError('Usage: plantable idea remove <n>');
        const r = await svc.removeIdea(a);
        emit(r, `Removed "${r.removed}"`);
      } else if (sub === 'start') {
        if (!a) throw new svc.UserError('Usage: plantable idea start <n> [folder]');
        const r = await svc.startIdea(a, b, { relPath: opts.path, rules: !!opts.rules });
        emit(r, `Started "${r.title}": ${r.file} (registered; the idea is removed)`);
      } else throw new svc.UserError('Usage: plantable idea add|edit|remove|start ...');
      return 0;
    }
    case 'rules': { console.log(core.aiRules(rest[0])); return 0; }
    case 'mcp': { await require('./mcp').serve(); return null; }
    default: throw new svc.UserError(`Unknown command "${cmd}". Run: plantable help`);
  }
}

async function main(argv = process.argv.slice(2)) {
  try {
    const code = await run(argv);
    if (code !== null) process.exitCode = code;
  } catch (err) {
    const json = argv.includes('--json');
    if (err instanceof svc.UserError) {
      if (json) console.log(JSON.stringify({ error: err.code, message: err.message }, null, 2));
      else console.error(`plantable: ${err.message}`);
      process.exitCode = 2;
    } else {
      console.error(err.stack || String(err));
      process.exitCode = 3;
    }
  }
}

module.exports = { main, run, parseArgs };
