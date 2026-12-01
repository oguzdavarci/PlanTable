// CLI and MCP server, run as separate processes against a temporary registry (PLANTABLE_HOME).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync, spawn } = require('child_process');

const BIN = path.join(__dirname, '..', 'bin', 'plantable.js');
const EXAMPLE = path.join(__dirname, '..', 'examples', 'coffee-shop', 'ROADMAP.md');

function sandbox() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'plantable-cli-'));
  const home = path.join(root, 'home');
  const repo = path.join(root, 'coffee');
  fs.mkdirSync(path.join(repo, 'docs'), { recursive: true });
  fs.mkdirSync(path.join(repo, '.git'));
  fs.copyFileSync(EXAMPLE, path.join(repo, 'docs', 'ROADMAP.md'));
  const run = (args, cwd = repo) => {
    const r = spawnSync(process.execPath, [BIN, ...args], { cwd, env: { ...process.env, PLANTABLE_HOME: home }, encoding: 'utf8' });
    return { code: r.status, out: r.stdout, err: r.stderr, json: () => JSON.parse(r.stdout) };
  };
  const plan = () => fs.readFileSync(path.join(repo, 'docs', 'ROADMAP.md'), 'utf8');
  return { root, home, repo, run, plan, done: () => fs.rmSync(root, { recursive: true, force: true }) };
}

test('next finds the plan of the current repo, also from a subfolder', () => {
  const sb = sandbox();
  const r = sb.run(['next', '--json']);
  assert.equal(r.code, 0, r.err);
  assert.equal(r.json().project, 'Coffee Shop');
  assert.equal(r.json().next_step.id, '1.3');
  fs.mkdirSync(path.join(sb.repo, 'src', 'deep'), { recursive: true });
  assert.equal(sb.run(['next', '--json'], path.join(sb.repo, 'src', 'deep')).json().next_step.id, '1.3');
  sb.done();
});

test('edits: done, start, wait (needs a question), add, note, edit, move, phase', () => {
  const sb = sandbox();
  assert.equal(sb.run(['done', '1.3']).code, 0);
  assert.match(sb.plan(), /^- \[x\] 1\.3 Sepet \(\d{2}\.\d{2}\.\d{4}\)$/m);
  assert.equal(sb.run(['start', '1.5']).code, 0);
  assert.match(sb.plan(), /^- \[\/\] 1\.5 /m);

  const noQuestion = sb.run(['set', '2.1', 'waiting']);
  assert.equal(noQuestion.code, 2);
  assert.match(noQuestion.err, /needs a note/);
  assert.equal(sb.run(['wait', '2.1', 'Hangi tablet?']).code, 0);
  assert.match(sb.plan(), /- \[\?\] 2\.1 Gelen siparişler listesi\n {2}- Hangi tablet\?/);

  const added = sb.run(['add', '1', 'Kampanya kodu', '--note', 'yüzde ya da tutar', '--json']).json();
  assert.equal(added.id, '1.7');
  assert.equal(sb.run(['note', '1.7', 'kod büyük harf']).code, 0);
  assert.equal(sb.run(['edit', '1.7', 'İndirim kodu']).code, 0);
  assert.match(sb.plan(), /- \[ \] 1\.7 İndirim kodu\n {2}- yüzde ya da tutar\n {2}- kod büyük harf/);
  assert.equal(sb.run(['move', '1.7', '2', '--json']).json().id, '2.4');
  assert.equal(sb.run(['phase', 'Paket servis', '--goal', 'Eve teslim', '--json']).json().number, 4);
  assert.equal(sb.run(['validate']).code, 0, sb.run(['validate']).out);
  sb.done();
});

test('errors are clear and use exit code 2', () => {
  const sb = sandbox();
  const bad = sb.run(['set', '9.9', 'done']);
  assert.equal(bad.code, 2);
  assert.match(bad.err, /Step 9\.9 not found/);
  assert.match(sb.run(['set', '1.1', 'banana']).err, /Unknown status/);
  const nowhere = sb.run(['next'], sb.root);
  assert.equal(nowhere.code, 2);
  assert.match(nowhere.err, /No plan in this folder/);
  const j = sb.run(['next', '--project', 'Nope', '--json']);
  assert.equal(j.json().error, 'not-found');
  sb.done();
});

test('register, list, waiting by name; init creates and registers a plan with AI rules', () => {
  const sb = sandbox();
  assert.match(sb.run(['register']).out, /Registered/);
  const list = sb.run(['list', '--json'], sb.root).json();
  assert.equal(list.length, 1);
  assert.equal(list[0].waiting, 2);
  assert.equal(sb.run(['next', '--project', 'coffee shop', '--json'], sb.root).json().project, 'Coffee Shop');
  assert.equal(sb.run(['waiting', '--json'], sb.root).json().length, 2);

  const fresh = path.join(sb.root, 'weather');
  fs.mkdirSync(fresh);
  fs.writeFileSync(path.join(fresh, 'AGENTS.md'), '# Agents\n');
  const r = sb.run(['init', fresh, '--name', 'Weather', '--rules', '--json'], sb.root).json();
  assert.equal(r.file, path.join(fresh, 'docs', 'ROADMAP.md'));
  assert.match(fs.readFileSync(path.join(fresh, 'AGENTS.md'), 'utf8'), /# Agents\n\n## Yol haritası \(PlanTable biçimi\)\n- Plan: `docs\/ROADMAP\.md`/);
  assert.equal(sb.run(['list', '--json'], sb.root).json().length, 2);
  assert.equal(sb.run(['init', fresh], sb.root).code, 2, 'never overwrites');
  sb.done();
});

// ---------------------------------------------------------------- MCP

function mcp(sb) {
  const child = spawn(process.execPath, [BIN, 'mcp'], { cwd: sb.repo, env: { ...process.env, PLANTABLE_HOME: sb.home } });
  let buf = '';
  const waiting = new Map();
  child.stdout.on('data', d => {
    buf += d;
    let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const msg = JSON.parse(buf.slice(0, i));
      buf = buf.slice(i + 1);
      waiting.get(msg.id)(msg);
    }
  });
  let n = 0;
  const call = (method, params) => new Promise(res => { const id = ++n; waiting.set(id, res); child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n'); });
  const notify = (method, params) => child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method, params }) + '\n');
  const tool = async (name, args) => (await call('tools/call', { name, arguments: args })).result;
  return { call, notify, tool, close: () => new Promise(r => { child.on('close', r); child.stdin.end(); }) };
}

test('MCP: handshake, tools, resources, edits and errors', async () => {
  const sb = sandbox();
  const m = mcp(sb);
  const init = await m.call('initialize', { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 'test', version: '0' } });
  assert.equal(init.result.protocolVersion, '2025-03-26');
  assert.equal(init.result.serverInfo.name, 'plantable');
  assert.match(init.result.instructions, /set it to "doing"/);
  m.notify('notifications/initialized');

  const tools = (await m.call('tools/list')).result.tools.map(t => t.name);
  assert.ok(['next_step', 'set_step_status', 'add_step', 'list_waiting', 'get_plan'].every(x => tools.includes(x)));
  for (const t of (await m.call('tools/list')).result.tools) assert.equal(t.run, undefined);

  const next = await m.tool('next_step', {});
  assert.equal(next.structuredContent.next_step.id, '1.3');
  assert.equal((await m.tool('set_step_status', { step: '1.3', status: 'done' })).structuredContent.step.status, 'done');
  const add = await m.tool('add_step', { phase: 2, text: 'Ses uyarısı', status: 'doing' });
  assert.equal(add.structuredContent.id, '2.4');
  assert.match(sb.plan(), /- \[\/\] 2\.4 Ses uyarısı/);

  const bad = await m.tool('set_step_status', { step: '2.2', status: 'waiting' });
  assert.equal(bad.isError, true);
  assert.match(bad.content[0].text, /needs a note/);

  const rules = await m.call('resources/read', { uri: 'plantable://rules' });
  assert.match(rules.result.contents[0].text, /PlanTable biçimi/);
  assert.equal((await m.call('nope/method')).error.code, -32601);
  await m.close();
  sb.done();
});
