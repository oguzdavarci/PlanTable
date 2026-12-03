// Ideas (ideas.md next to the project list): core edits, the file guard, "start project", and the CLI.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const core = require('../core');

const BIN = path.join(__dirname, '..', 'bin', 'plantable.js');
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'plantable-ideas-'));

test('add puts the newest idea first; the file starts with a header', () => {
  let t = core.addIdea('', 'Recipe scaler', 'Multiplies ingredients.', { date: '29.11.2026' }).text;
  t = core.addIdea(t, 'Habit grid', '', { date: '01.12.2026' }).text;
  assert.match(t, /^# Fikirler\n/);
  const ideas = core.parseIdeas(t).ideas;
  assert.deepEqual(ideas.map(i => [i.title, i.date, i.description]), [
    ['Habit grid', '01.12.2026', ''],
    ['Recipe scaler', '29.11.2026', 'Multiplies ingredients.'],
  ]);
  assert.ok(t.endsWith('Multiplies ingredients.\n'));
});

test('a description line starting with # stays in the description', () => {
  const t = core.addIdea('', 'A', 'line one\n## not a heading\n# nor this', { date: '01.12.2026' }).text;
  const ideas = core.parseIdeas(t).ideas;
  assert.equal(ideas.length, 1);
  assert.equal(ideas[0].description, 'line one\n## not a heading\n# nor this');
});

test('edit keeps the date and the other ideas; remove takes one out', () => {
  let t = core.addIdea('', 'One', 'first', { date: '01.12.2026' }).text;
  t = core.addIdea(t, 'Two', 'second\n\nmore', { date: '02.12.2026' }).text;
  t = core.editIdea(t, 1, { title: 'One!', description: 'changed' }).text;
  let ideas = core.parseIdeas(t).ideas;
  assert.deepEqual(ideas.map(i => [i.title, i.date, i.description]), [['Two', '02.12.2026', 'second\n\nmore'], ['One!', '01.12.2026', 'changed']]);
  t = core.removeIdea(t, 0).text;
  ideas = core.parseIdeas(t).ideas;
  assert.deepEqual(ideas.map(i => i.title), ['One!']);
  assert.throws(() => core.removeIdea(t, 5), { code: 'idea-not-found' });
  assert.throws(() => core.addIdea(t, '   '), { code: 'empty-title' });
});

test('text before the first idea is kept', () => {
  const start = '# My ideas\n\nSome intro I wrote.\n\n## Old (01.01.2026)\n\nold one\n';
  const t = core.addIdea(start, 'New', 'new one', { date: '03.12.2026' }).text;
  assert.ok(t.startsWith('# My ideas\n\nSome intro I wrote.\n\n## New (03.12.2026)\n\nnew one\n\n## Old (01.01.2026)'));
});

test('updateIdeas refuses to write over a change made meanwhile', async () => {
  const dir = tmp();
  await core.updateIdeas(t => core.addIdea(t, 'First'), { dir });
  const { hash } = await core.readIdeas(dir);
  fs.appendFileSync(core.ideasFile(dir), '\n## Written by someone else\n');
  await assert.rejects(core.updateIdeas(t => core.addIdea(t, 'Second'), { dir, expectedHash: hash }), { code: 'conflict' });
  assert.equal((await core.readIdeas(dir)).ideas.length, 2);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('startIdea creates a plan with the idea as its main idea, registers it and removes the idea', async () => {
  const dir = tmp();
  const folder = path.join(dir, 'recipe-scaler');
  await core.updateIdeas(t => core.addIdea(t, 'Recipe scaler', 'Multiplies ingredients.'), { dir });
  await core.updateIdeas(t => core.addIdea(t, 'Other'), { dir });
  const r = await core.startIdea(1, folder, { dir });
  assert.equal(r.file, path.join(folder, 'docs', 'ROADMAP.md'));
  const plan = core.parsePlan(fs.readFileSync(r.file, 'utf8'));
  assert.equal(plan.project, 'Recipe scaler');
  assert.match(fs.readFileSync(r.file, 'utf8'), /\*\*Ana ilke:\*\* Multiplies ingredients\./);
  assert.deepEqual(core.readRegistry(dir), [r.file]);
  assert.deepEqual((await core.readIdeas(dir)).ideas.map(i => i.title), ['Other']);
  // A folder that already has a plan is refused and the idea stays.
  await assert.rejects(core.startIdea(0, folder, { dir }), { code: 'exists' });
  assert.equal((await core.readIdeas(dir)).ideas.length, 1);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('CLI: idea add, edit, ideas, remove, start', () => {
  const root = tmp(), home = path.join(root, 'home');
  const run = (...args) => {
    const r = spawnSync(process.execPath, [BIN, ...args], { cwd: root, env: { ...process.env, PLANTABLE_HOME: home }, encoding: 'utf8' });
    return { code: r.status, out: r.stdout, err: r.stderr, json: () => JSON.parse(r.stdout) };
  };
  assert.match(run('ideas').out, /No ideas yet/);
  assert.equal(run('idea', 'add', 'Book tracker', '--description', 'What I read').code, 0);
  assert.equal(run('idea', 'add', 'Habit grid').code, 0);
  assert.equal(run('idea', 'edit', '2', '--title', 'Book log').code, 0);
  const list = run('ideas', '--json').json().ideas;
  assert.deepEqual(list.map(i => [i.number, i.title, i.description]), [[1, 'Habit grid', undefined], [2, 'Book log', 'What I read']]);
  const bad = run('idea', 'remove', '9');
  assert.equal(bad.code, 2);
  assert.match(bad.err, /Idea 9 not found/);
  assert.equal(run('idea', 'remove', '1').code, 0);
  const started = run('idea', 'start', '1', path.join(root, 'book'), '--json');
  assert.equal(started.code, 0, started.err);
  assert.equal(started.json().title, 'Book log');
  assert.match(run('list').out, /Book log/);
  assert.match(run('ideas').out, /No ideas yet/);
  fs.rmSync(root, { recursive: true, force: true });
});
