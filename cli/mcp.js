// PlanTable MCP server: JSON-RPC 2.0 over stdio (one JSON message per line), no dependencies.
// Tools read and edit plans through cli/service.js; the PlanTable app sees every change live.

const readline = require('readline');
const svc = require('./service');
const core = require('../core');
const { version } = require('../package.json');

const PROTOCOL_VERSIONS = ['2025-06-18', '2025-03-26', '2024-11-05'];

const INSTRUCTIONS = `PlanTable keeps each project's roadmap as a markdown file in its repo: phases ("## Faz N · Name") with numbered steps ("- [ ] N.M Text").
Work with it like this:
- Before starting work, call next_step (no project needed inside a repo) to see the current phase, the next step and what is waiting for the user.
- When you start a step, set it to "doing". When it is finished and checked, set it to "done" (today's date is added).
- If you need the user's decision, test or approval, set the step to "waiting" with the question as the note, and tell the user.
- New work: add_step to the right phase; it gets the next number. Never renumber or delete steps; use "dropped" with a reason note.
- Keep notes short: results, measurements, links to docs.
- Ideas are projects the user may start one day (list_ideas). When the user mentions such a project, offer to add_idea.
Format: ${core.FORMAT_URL}`;

const PROJECT = { type: 'string', description: 'Project name (as in list_projects), repo folder or plan file path. Leave out inside a repo that has a plan.' };
const STEP = { type: 'string', description: 'Step number, e.g. "2.3"' };
const STATUS = { type: 'string', enum: ['todo', 'doing', 'done', 'waiting', 'dropped'] };

const TOOLS = [
  {
    name: 'list_projects',
    description: 'All projects registered in PlanTable with progress, current phase, next step and how many steps wait for the user.',
    inputSchema: { type: 'object', properties: {} },
    annotations: { readOnlyHint: true },
    run: () => ({ projects: svc.listProjects() }),
  },
  {
    name: 'next_step',
    description: 'The step to work on now in a project (first in progress, else first to do), the current phase with its goal and "done when", steps in progress and steps waiting for the user.',
    inputSchema: { type: 'object', properties: { project: PROJECT } },
    annotations: { readOnlyHint: true },
    run: a => svc.summary(svc.resolveProject(a.project)),
  },
  {
    name: 'get_plan',
    description: 'The whole plan of a project: every phase with goal, "done when" and steps (status, date, notes, subtasks), plus format warnings.',
    inputSchema: { type: 'object', properties: { project: PROJECT } },
    annotations: { readOnlyHint: true },
    run: a => svc.summary(svc.resolveProject(a.project), { phases: true }),
  },
  {
    name: 'list_waiting',
    description: 'Steps waiting for the user (decision, test or approval), across all projects or in one project.',
    inputSchema: { type: 'object', properties: { project: PROJECT } },
    annotations: { readOnlyHint: true },
    run: a => ({ waiting: svc.listWaiting(a.project) }),
  },
  {
    name: 'set_step_status',
    description: 'Change a step\'s status: "doing" when you start it, "done" when finished (adds today\'s date), "waiting" when the user must decide, test or approve (note required: the question), "dropped" when abandoned (add the reason as note), "todo" to reopen.',
    inputSchema: { type: 'object', properties: { step: STEP, status: STATUS, note: { type: 'string', description: 'Added under the step. Required for "waiting".' }, project: PROJECT }, required: ['step', 'status'] },
    run: a => svc.setStatus(a.project, a.step, a.status, a.note),
  },
  {
    name: 'add_step',
    description: 'Add a step at the end of a phase. It gets the next number in that phase (returned as id).',
    inputSchema: { type: 'object', properties: { phase: { type: 'integer', description: 'Phase number' }, text: { type: 'string' }, status: STATUS, note: { type: 'string' }, project: PROJECT }, required: ['phase', 'text'] },
    run: a => svc.addStep(a.project, a.phase, a.text, { status: a.status, note: a.note }),
  },
  {
    name: 'add_note',
    description: 'Add a note under a step (results, measurements, decisions, links).',
    inputSchema: { type: 'object', properties: { step: STEP, note: { type: 'string' }, project: PROJECT }, required: ['step', 'note'] },
    run: a => svc.addNote(a.project, a.step, a.note),
  },
  {
    name: 'edit_step',
    description: 'Change a step\'s text. Number, status and date stay.',
    inputSchema: { type: 'object', properties: { step: STEP, text: { type: 'string' }, project: PROJECT }, required: ['step', 'text'] },
    run: a => svc.editStep(a.project, a.step, a.text),
  },
  {
    name: 'move_step',
    description: 'Move a step with its notes to another phase; it gets the next number there (returned as id).',
    inputSchema: { type: 'object', properties: { step: STEP, phase: { type: 'integer' }, project: PROJECT }, required: ['step', 'phase'] },
    run: a => svc.moveStep(a.project, a.step, a.phase),
  },
  {
    name: 'add_phase',
    description: 'Add a new phase after the last one (returned as number).',
    inputSchema: { type: 'object', properties: { title: { type: 'string' }, goal: { type: 'string' }, project: PROJECT }, required: ['title'] },
    run: a => svc.addPhase(a.project, a.title, a.goal),
  },
  {
    name: 'list_ideas',
    description: 'Ideas: projects the user may start one day, numbered, newest first, each with title, date added and description.',
    inputSchema: { type: 'object', properties: {} },
    annotations: { readOnlyHint: true },
    run: () => svc.listIdeas(),
  },
  {
    name: 'add_idea',
    description: 'Add an idea (a project the user may start one day) at the top of the list. Returns its number.',
    inputSchema: { type: 'object', properties: { title: { type: 'string' }, description: { type: 'string', description: 'What it is, why, for whom. Markdown.' } }, required: ['title'] },
    run: a => svc.addIdea(a.title, a.description),
  },
  {
    name: 'edit_idea',
    description: 'Change an idea\'s title and/or description. The date added stays.',
    inputSchema: { type: 'object', properties: { number: { type: 'integer', description: 'Idea number from list_ideas' }, title: { type: 'string' }, description: { type: 'string' } }, required: ['number'] },
    run: a => svc.editIdea(a.number, { title: a.title, description: a.description }),
  },
  {
    name: 'validate_plan',
    description: 'Check a plan file for format problems (duplicate or missing numbers, unknown markers, steps outside phases).',
    inputSchema: { type: 'object', properties: { project: PROJECT } },
    annotations: { readOnlyHint: true },
    run: a => svc.validate(a.project),
  },
];

const RESOURCES = [
  { uri: 'plantable://rules', name: 'PlanTable working rules', description: 'How to keep a plan up to date while working', mimeType: 'text/markdown', read: () => `${INSTRUCTIONS}\n\n${core.aiRules()}` },
  { uri: 'plantable://template', name: 'New plan template', mimeType: 'text/markdown', read: () => core.planTemplate('Project') },
];

function result(id, value) { return { jsonrpc: '2.0', id, result: value }; }
function error(id, code, message) { return { jsonrpc: '2.0', id, error: { code, message } }; }

async function handle(msg) {
  const { id, method, params = {} } = msg;
  const isRequest = id !== undefined && id !== null;
  switch (method) {
    case 'initialize': {
      const v = PROTOCOL_VERSIONS.includes(params.protocolVersion) ? params.protocolVersion : PROTOCOL_VERSIONS[0];
      return result(id, {
        protocolVersion: v,
        capabilities: { tools: {}, resources: {} },
        serverInfo: { name: 'plantable', version },
        instructions: INSTRUCTIONS,
      });
    }
    case 'ping': return result(id, {});
    case 'tools/list':
      return result(id, { tools: TOOLS.map(({ run, ...t }) => t) });
    case 'tools/call': {
      const tool = TOOLS.find(t => t.name === params.name);
      if (!tool) return error(id, -32602, `Unknown tool: ${params.name}`);
      try {
        const data = await tool.run(params.arguments || {});
        return result(id, { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }], structuredContent: data });
      } catch (err) {
        const message = err instanceof svc.UserError ? err.message : `Internal error: ${err.message}`;
        return result(id, { content: [{ type: 'text', text: message }], isError: true });
      }
    }
    case 'resources/list':
      return result(id, { resources: RESOURCES.map(({ read, ...r }) => r) });
    case 'resources/read': {
      const r = RESOURCES.find(x => x.uri === params.uri);
      if (!r) return error(id, -32602, `Unknown resource: ${params.uri}`);
      return result(id, { contents: [{ uri: r.uri, mimeType: r.mimeType, text: r.read() }] });
    }
    default:
      return isRequest ? error(id, -32601, `Method not found: ${method}`) : null; // notifications need no answer
  }
}

function serve(input = process.stdin, output = process.stdout) {
  const send = m => output.write(JSON.stringify(m) + '\n');
  const rl = readline.createInterface({ input, crlfDelay: Infinity });
  let queue = Promise.resolve(); // one message at a time, so edits never overlap
  rl.on('line', line => {
    if (!line.trim()) return;
    let msg;
    try { msg = JSON.parse(line); } catch { send(error(null, -32700, 'Parse error')); return; }
    queue = queue.then(async () => {
      const reply = await handle(msg).catch(err => error(msg.id ?? null, -32603, err.message));
      if (reply) send(reply);
    });
  });
  return new Promise(resolve => rl.on('close', () => queue.then(resolve)));
}

module.exports = { serve, handle, TOOLS };
