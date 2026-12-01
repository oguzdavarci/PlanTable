const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const core = require('../core');

const ROOT = path.join(__dirname, '..');
const EXAMPLE = path.join(ROOT, 'examples/coffee-shop/ROADMAP.md');
const OWN = path.join(ROOT, 'docs/02-ROADMAP.md');
const read = f => fs.readFileSync(f, 'utf8');
const TODAY = new Date(2026, 11, 1); // 01.12.2026

const SMALL = `---
project: Demo
status: active
---

# Demo · Plan

Intro text.

## Faz 1 · Başlangıç

**Hedef:** Çalışan iskelet.

- [x] 1.1 Repo (20.11.2026)
- [/] 1.2 Şema
  - yarım kaldı
- [ ] 1.3 Giriş ekranı

**Bitti sayılır:** Uygulama açılıyor.

## Faz 2 · Özellikler

- [?] 2.1 Ödeme
  - Karar: hangi sağlayıcı?
- [-] 2.2 Rozetler (21.11.2026)
- [ ] 2.3 Bildirim

## Notlar

- [ ] bu bir faz değil
`;

test('parses frontmatter, title, phases and steps', () => {
  const p = core.parsePlan(SMALL);
  assert.equal(p.project, 'Demo');
  assert.equal(p.status, 'active');
  assert.equal(p.title, 'Demo · Plan');
  assert.deepEqual(p.phases.map(x => [x.number, x.title]), [[1, 'Başlangıç'], [2, 'Özellikler']]);
  assert.equal(p.phases[0].goal, 'Çalışan iskelet.');
  assert.equal(p.phases[0].doneWhen, 'Uygulama açılıyor.');
  assert.deepEqual(p.steps.map(s => [s.id, s.status]), [
    ['1.1', 'done'], ['1.2', 'doing'], ['1.3', 'todo'], ['2.1', 'waiting'], ['2.2', 'dropped'], ['2.3', 'todo'],
  ]);
  const s11 = p.steps[0];
  assert.equal(s11.text, 'Repo');
  assert.equal(s11.date, '20.11.2026');
  assert.deepEqual(p.steps[3].notes.map(n => n.text), ['Karar: hangi sağlayıcı?']);
  assert.equal(p.stray.length, 1, 'checkbox under a non-phase heading is stray');
});

test('project name falls back to the title, then the folder name', () => {
  assert.equal(core.parsePlan('# Kafe · Yol Haritası\n\n## Faz 1 · A\n').project, 'Kafe');
  assert.equal(core.parsePlan('## Phase 1: A\n', { fallbackName: 'folder' }).project, 'folder');
});

test('numbered or generic titles are not names: the repo folder is used', () => {
  assert.equal(core.nameFromTitle('King · Yol Haritası'), 'King');
  assert.equal(core.nameFromTitle('01 · Yol Haritası (28.11.2026)'), null);
  assert.equal(core.nameFromTitle('02 · Roadmap'), null);
  assert.equal(core.nameFromTitle('Weather App · Roadmap'), 'Weather App');
  assert.equal(core.parsePlan('# 01 · Yol Haritası\n\n## Faz 1 · A\n', { fallbackName: 'Batak' }).project, 'Batak');
  assert.equal(core.repoName('/x/batak/docs/01-ROADMAP.md'), 'batak');
  assert.equal(core.repoName('/x/batak/ROADMAP.md'), 'batak');
});

test('accepts English phase headings and separators', () => {
  const p = core.parsePlan('## Phase 3: Launch\n\n**Goal:** ship\n\n- [X] 3.1 Store page\n\n**Done when:** live\n');
  assert.equal(p.phases[0].number, 3);
  assert.equal(p.phases[0].title, 'Launch');
  assert.equal(p.phases[0].goal, 'ship');
  assert.equal(p.phases[0].doneWhen, 'live');
  assert.equal(p.steps[0].status, 'done');
});

test('ignores checkboxes and headings inside code fences', () => {
  const p = core.parsePlan('## Faz 1 · A\n\n```markdown\n## Faz 9 · Fake\n- [ ] 9.1 fake\n```\n\n- [ ] 1.1 real\n');
  assert.deepEqual(p.phases.map(x => x.number), [1]);
  assert.deepEqual(p.steps.map(s => s.id), ['1.1']);
});

test('subtasks in notes are not counted as steps', () => {
  const p = core.parsePlan(read(EXAMPLE));
  const s = p.steps.find(x => x.id === '1.3');
  assert.deepEqual(s.notes.map(n => [n.kind, n.done ?? null, n.text]), [
    ['note', null, 'Adet değiştirme kaldı'],
    ['subtask', true, 'Ekleme ve silme'],
    ['subtask', false, 'Adet değiştirme'],
  ]);
  assert.equal(p.steps.length, 14);
});

test('summary: progress, next step, current phase, waiting', () => {
  const sum = core.summarize(core.parsePlan(SMALL));
  assert.equal(sum.counts.total, 6);
  assert.equal(sum.counts.done, 1);
  assert.equal(sum.counts.dropped, 1);
  assert.equal(sum.counts.progress, 1 / 5);
  assert.equal(sum.next.id, '1.2');
  assert.equal(sum.currentPhase.number, 1);
  assert.deepEqual(sum.waiting.map(s => s.id), ['2.1']);
  assert.deepEqual(sum.phases.map(p => p.state), ['active', 'active']);
});

test('next step: first doing, else first todo; all done → last phase', () => {
  const t = '## Faz 1 · A\n- [x] 1.1 a (01.01.2026)\n- [ ] 1.2 b\n## Faz 2 · B\n- [/] 2.1 c\n';
  assert.equal(core.summarize(core.parsePlan(t)).next.id, '2.1');
  const all = core.summarize(core.parsePlan('## Faz 1 · A\n- [x] 1.1 a\n## Faz 2 · B\n- [-] 2.1 b\n'));
  assert.equal(all.next, null);
  assert.equal(all.currentPhase.number, 2);
  assert.deepEqual(all.phases.map(p => p.state), ['done', 'dropped']);
});

// ---------------------------------------------------------------- edits

function onlyChanged(before, after) {
  const a = before.split('\n'), b = after.split('\n');
  return { removed: a.filter(l => !b.includes(l)), added: b.filter(l => !a.includes(l)) };
}

test('setStatus to done stamps the date and touches only that line', () => {
  const out = core.setStatus(SMALL, '1.2', 'done', { today: TODAY });
  assert.deepEqual(onlyChanged(SMALL, out), { removed: ['- [/] 1.2 Şema'], added: ['- [x] 1.2 Şema (01.12.2026)'] });
});

test('setStatus back to todo removes the date; keeps an existing date when re-closing', () => {
  const reopened = core.setStatus(SMALL, '1.1', 'todo');
  assert.match(reopened, /^- \[ \] 1\.1 Repo$/m);
  const dropped = core.setStatus(SMALL, '1.1', 'dropped', { today: TODAY });
  assert.match(dropped, /^- \[-\] 1\.1 Repo \(20\.11\.2026\)$/m);
});

test('dates follow the ISO style when the file already uses it', () => {
  const t = '## Faz 1 · A\n- [x] 1.1 a (2026-11-20)\n- [ ] 1.2 b\n';
  assert.match(core.setStatus(t, '1.2', 'done', { today: TODAY }), /1\.2 b \(2026-12-01\)/);
});

test('setText keeps marker, id and date', () => {
  const out = core.setText(SMALL, '1.1', 'Depo ve CI');
  assert.match(out, /^- \[x\] 1\.1 Depo ve CI \(20\.11\.2026\)$/m);
});

test('addNote goes after existing notes', () => {
  const out = core.addNote(SMALL, '1.2', 'tablolar bitti');
  assert.match(out, /- \[\/\] 1\.2 Şema\n {2}- yarım kaldı\n {2}- tablolar bitti\n- \[ \] 1\.3/);
});

test('addStep continues numbering after the last step and its notes', () => {
  const { text, id } = core.addStep(SMALL, 2, 'Arama', { note: 'sonra' });
  assert.equal(id, '2.4');
  assert.match(text, /- \[ \] 2\.3 Bildirim\n- \[ \] 2\.4 Arama\n {2}- sonra\n\n## Notlar/);
  const { text: t2, id: id2 } = core.addStep(SMALL, 1, 'Kayıt', { status: 'done', today: TODAY });
  assert.equal(id2, '1.4');
  assert.match(t2, /- \[ \] 1\.3 Giriş ekranı\n- \[x\] 1\.4 Kayıt \(01\.12\.2026\)\n\n\*\*Bitti sayılır/);
});

test('addStep into an empty phase goes before "Done when" or at the end', () => {
  const withDone = '## Faz 1 · A\n\n**Hedef:** x\n\n**Bitti sayılır:** y\n\n## Faz 2 · B\n';
  const { text } = core.addStep(withDone, 1, 'ilk');
  assert.equal(text, '## Faz 1 · A\n\n**Hedef:** x\n\n- [ ] 1.1 ilk\n\n**Bitti sayılır:** y\n\n## Faz 2 · B\n');
  const { text: t2 } = core.addStep(withDone, 2, 'ikinci');
  assert.equal(t2, withDone + '\n- [ ] 2.1 ikinci\n');
});

test('removeStep removes the step with its notes', () => {
  const out = core.removeStep(SMALL, '2.1');
  assert.ok(!out.includes('2.1 Ödeme'));
  assert.ok(!out.includes('hangi sağlayıcı'));
  assert.match(out, /## Faz 2 · Özellikler\n\n- \[-\] 2\.2/);
});

test('moveStep moves the step with its notes and renumbers it in the target phase', () => {
  const { text, id } = core.moveStep(SMALL, '1.2', 2);
  assert.equal(id, '2.4');
  assert.match(text, /- \[ \] 2\.3 Bildirim\n- \[\/\] 2\.4 Şema\n {2}- yarım kaldı\n\n## Notlar/);
  assert.match(text, /- \[x\] 1\.1 Repo \(20\.11\.2026\)\n- \[ \] 1\.3 Giriş ekranı\n\n\*\*Bitti sayılır/);
  assert.deepEqual(core.validatePlan(core.parsePlan(text)).map(i => i.code), ['step-outside-phase'], 'only the stray line in Notlar');
  const back = core.moveStep(text, '2.2', 1);
  assert.equal(back.id, '1.4');
  assert.match(back.text, /- \[-\] 1\.4 Rozetler \(21\.11\.2026\)/);
  assert.throws(() => core.moveStep(SMALL, '1.1', 1), { code: 'same-phase' });
});

test('removing the only step of a phase leaves one blank line', () => {
  const t = '## Faz 1 · A\n\n- [ ] 1.1 a\n\n**Bitti sayılır:** b\n';
  assert.equal(core.removeStep(t, '1.1'), '## Faz 1 · A\n\n**Bitti sayılır:** b\n');
});

test('addPhase appends after the last phase with blank lines around it', () => {
  const { text, number } = core.addPhase(SMALL, 'Yayın', { goal: 'Mağazada' });
  assert.equal(number, 3);
  assert.match(text, /- \[ \] 2\.3 Bildirim\n\n## Faz 3 · Yayın\n\n\*\*Hedef:\*\* Mağazada\n\n## Notlar/);
  const fresh = core.addPhase('# Plan\n', 'Hazırlık');
  assert.equal(fresh.text, '# Plan\n\n## Faz 1 · Hazırlık\n');
});

test('edits keep CRLF line endings and a missing final newline', () => {
  const crlf = SMALL.replace(/\n/g, '\r\n');
  const out = core.setStatus(crlf, '1.3', 'doing');
  assert.equal(out, crlf.replace('- [ ] 1.3 Giriş', '- [/] 1.3 Giriş'));
  const noNl = '## Faz 1 · A\n- [ ] 1.1 a';
  assert.equal(core.setStatus(noNl, '1.1', 'doing'), '## Faz 1 · A\n- [/] 1.1 a');
});

test('edit errors are explicit', () => {
  assert.throws(() => core.setStatus(SMALL, '9.9', 'done'), { code: 'step-not-found' });
  assert.throws(() => core.setStatus(SMALL, '1.1', 'finished'), { code: 'bad-status' });
  assert.throws(() => core.addStep(SMALL, 7, 'x'), { code: 'phase-not-found' });
  assert.throws(() => core.setText(SMALL, '1.1', '   '), { code: 'empty-text' });
});

test('round trip: setting every step to its own status leaves real plans unchanged', () => {
  for (const f of [EXAMPLE, OWN]) {
    const text = read(f);
    let out = text;
    for (const s of core.parsePlan(text).steps) out = core.setStatus(out, s.id, s.status);
    assert.equal(out, text, f);
  }
});

// ---------------------------------------------------------------- validation

test('real plans have no warnings', () => {
  for (const f of [EXAMPLE, OWN]) assert.deepEqual(core.validatePlan(core.parsePlan(read(f))), [], f);
});

test('validator reports each problem with its line number', () => {
  const t = '---\nstatus: shipped\n---\n## Faz 1 · A\n- [ ] 1.1 a\n- [ ] 1.1 b\n- [ ] no number\n- [~] 1.2 c\n- [ ] 2.1 d\n## Faz 1 · B\n## Other\n- [ ] x\n';
  const codes = core.validatePlan(core.parsePlan(t)).map(i => `${i.line}:${i.code}`);
  assert.deepEqual(codes, [
    '2:bad-status', '6:duplicate-id', '7:missing-id', '8:unknown-marker', '9:phase-mismatch', '10:duplicate-phase', '12:step-outside-phase',
  ]);
  assert.deepEqual(core.validatePlan(core.parsePlan('# empty\n')).map(i => i.code), ['no-phases']);
});

// ---------------------------------------------------------------- files

test('updatePlan writes atomically and refuses to overwrite a concurrent change', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'plantable-'));
  const file = path.join(dir, 'ROADMAP.md');
  fs.writeFileSync(file, SMALL);

  const r = await core.updatePlan(file, t => core.addStep(t, 1, 'Yeni'));
  assert.equal(r.id, '1.4');
  assert.equal(r.changed, true);
  assert.match(read(file), /1\.4 Yeni/);
  assert.deepEqual(fs.readdirSync(dir), ['ROADMAP.md'], 'no temp files left behind');

  const { hash } = await core.readPlan(file);
  fs.writeFileSync(file, read(file).replace('1.4 Yeni', '1.4 Başkası yazdı'));
  await assert.rejects(core.writePlan(file, 'x', { expectedHash: hash }), { code: 'conflict' });
  assert.match(read(file), /Başkası yazdı/);

  const same = await core.updatePlan(file, t => t);
  assert.equal(same.changed, false);
  fs.rmSync(dir, { recursive: true });
});

test('readPlan names an unnamed plan after its folder', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'plantable-'));
  const folder = path.join(dir, 'my-app');
  fs.mkdirSync(folder);
  fs.writeFileSync(path.join(folder, 'ROADMAP.md'), '## Faz 1 · A\n');
  assert.equal((await core.readPlan(path.join(folder, 'ROADMAP.md'))).plan.project, 'my-app');
  fs.rmSync(dir, { recursive: true });
});
