// PlanTable UI: dashboard, waiting list, project view and step details. Read-only in phase 2.
// Everything comes from window.pt (preload). Plan text is untrusted: always pass it through esc()/md().

const S = {
  projects: [],
  view: 'dashboard',     // welcome | dashboard | waiting | project
  projectId: null,
  stepId: null,
  filter: 'active',      // active | paused | done | all
  open: {},              // projectId -> { phaseNumber: true|false }
  settings: { theme: 'system', lang: 'auto' },
  systemTheme: 'light',
  example: null,
  modal: null,           // { kind: 'template' | 'choose', ... }
  settingsOpen: false,
};

const $root = () => document.getElementById('root');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Minimal inline markdown for step text and notes: `code` and **bold**. Escapes first.
const md = s => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
const pct = x => Math.round(x * 100);
const ico = (name, size = 15, style = '') => `<pt-ikon ad="${name}" style="width:${size}px;height:${size}px;${style}"></pt-ikon>`;
const box = (status, size = 16, style = '') => `<pt-durum d="${status}" style="width:${size}px;height:${size}px;${style}"></pt-durum>`;
const project = id => S.projects.find(p => p.id === id);
const theme = () => (S.settings.theme === 'system' ? S.systemTheme : S.settings.theme);

function todayStrings() {
  const d = new Date(), p = n => String(n).padStart(2, '0');
  return [`${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()}`, `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`];
}

// ---------------------------------------------------------------- shared parts

function titleBar() {
  return `<div class="row drag" style="height:52px;padding-left:72px;gap:8px;flex:none">
    <div class="stripes grow"></div>${LOGO}<span style="font-family:var(--Mono);font-weight:700;font-size:13px">PlanTable</span><div class="stripes grow"></div></div>`;
}

function tools() {
  const dark = theme() === 'dark';
  return `<span style="width:1px;height:22px;background:var(--Line);margin:0 4px"></span>
    <button class="btn icon" data-act="refresh" title="${t('refresh')} (⌘R)">${ico('refresh')}</button>
    <button class="btn icon" data-act="toggle-theme" title="${dark ? t('toLight') : t('toDark')}">${ico(dark ? 'sun' : 'moon')}</button>`;
}

function waitingCount() {
  return S.projects.reduce((n, p) => n + (p.ok ? p.summary.waiting.length : 0), 0);
}

function sidebar() {
  const sel = on => on ? 'background:var(--Ink);color:var(--Bg)' : 'color:var(--Text)';
  const nav = (view, icon, text, extra) => `
    <div class="row nav-item" data-go="${view}" style="height:30px;gap:9px;padding:0 10px;border-radius:2px;font-weight:700;${sel(S.view === view)}">
      ${ico(icon, 16)}<span class="grow">${text}</span>${extra}</div>`;
  const w = waitingCount();
  const projects = S.projects.map(p => {
    const on = S.view === 'project' && S.projectId === p.id;
    const prog = p.ok ? p.summary.counts.progress : 0;
    const waits = p.ok && p.summary.waiting.length;
    return `<div class="row nav-item" data-go="project:${p.id}" title="${esc(p.file)}" style="height:30px;gap:9px;padding:0 10px;border-radius:2px;${sel(on)};${p.ok && p.status !== 'active' ? 'opacity:.55' : ''}">
      ${p.ok ? meter(prog) : `<span style="width:22px;color:var(--Danger)">${ico('close', 14)}</span>`}
      <span class="grow ellipsis" style="font-weight:${on ? 700 : 400}">${esc(p.project)}</span>
      ${waits ? '<span style="width:7px;height:7px;background:var(--Waiting);outline:1px solid var(--Ink)"></span>' : ''}</div>`;
  }).join('');
  return `<aside style="width:232px;flex:none;height:100%;background:var(--Sidebar);border-right:1.5px solid var(--Ink);display:flex;flex-direction:column;padding:0 0 12px">
    <div style="padding:0 12px;border-bottom:1.5px solid var(--Ink);background:var(--Surface)">${titleBar()}</div>
    <div class="col" style="gap:2px;margin-top:12px;padding:0 10px">
      ${nav('dashboard', 'grid', t('dashboard'), `<span class="mono" style="opacity:.6">${S.projects.length}</span>`)}
      ${nav('waiting', 'inbox', t('waiting'), w ? `<span class="chip waiting" style="height:18px;padding:0 5px">${w}</span>` : '')}
    </div>
    <div class="label" style="margin:22px 20px 6px">${t('projects')}</div>
    <div class="col" style="gap:2px;padding:0 10px;overflow-y:auto;min-height:0">${projects}</div>
    <div class="grow"></div>
    <div class="col" style="gap:2px;padding:0 10px;position:relative">
      <div class="row nav-item" data-act="add" style="height:30px;gap:9px;padding:0 10px;border-radius:2px;font-weight:700">${ico('plus', 16)}<span class="grow">${t('addProject')}</span></div>
      <div class="row nav-item" data-act="settings" style="height:30px;gap:9px;padding:0 10px;border-radius:2px;font-weight:700;${sel(S.settingsOpen)}">${ico('gear', 16)}<span class="grow">${t('settings')}</span></div>
      ${S.settingsOpen ? settingsPopover() : ''}
    </div>
  </aside>`;
}

function settingsPopover() {
  const opt = (v, label, cur) => `<option value="${v}"${v === cur ? ' selected' : ''}>${label}</option>`;
  return `<div class="popover col" style="position:absolute;left:12px;bottom:40px;width:240px;padding:12px;gap:10px;z-index:5">
    <label class="col" style="gap:4px"><span class="label">${t('theme')}</span>
      <select class="input" data-setting="theme">${opt('system', t('themeSystem'), S.settings.theme)}${opt('light', t('themeLight'), S.settings.theme)}${opt('dark', t('themeDark'), S.settings.theme)}</select></label>
    <label class="col" style="gap:4px"><span class="label">${t('language')}</span>
      <select class="input" data-setting="lang">${opt('auto', t('langAuto'), S.settings.lang)}${opt('tr', 'Türkçe', S.settings.lang)}${opt('en', 'English', S.settings.lang)}</select></label>
  </div>`;
}

function progressBar(c, style = '') {
  const counted = c.total - c.dropped || 1;
  return `<div class="bar grow" style="${style}"><i style="width:${(c.done / counted) * 100}%"></i><i class="doing" style="width:${(c.doing / counted) * 100}%"></i></div>`;
}

function phaseStrip(phases) {
  return `<div class="phases">${phases.map(p => `<i class="${p.state === 'done' ? 'done' : p.state === 'active' ? 'active' : ''}" title="${esc(t('phase'))} ${p.number} · ${esc(p.title)}"></i>`).join('')}</div>`;
}

// ---------------------------------------------------------------- dashboard

function projectCard(p) {
  if (!p.ok) {
    return `<div class="card pcard" style="border-color:var(--Danger)">
      <div class="row" style="gap:8px;height:36px;padding:0 14px;border-bottom:1.5px solid var(--Ink);background:var(--Surface2)">
        <div class="h2" style="font-family:var(--Mono)">${esc(p.project)}</div><div class="stripes grow" style="opacity:.25"></div></div>
      <div class="col" style="gap:8px;padding:0 16px">
        <b style="color:var(--Danger)">${t('missing')}</b><span class="mono faint" style="word-break:break-all">${esc(p.file)}</span></div>
      <div class="row" style="margin-top:auto;padding:0 16px"><button class="btn" data-act="remove:${p.id}">${ico('trash')}${t('remove')}</button></div>
    </div>`;
  }
  const s = p.summary, w = s.waiting.length;
  const cur = s.currentPhase;
  return `<div class="card pcard" data-go="project:${p.id}">
    <div class="row" style="gap:8px;height:36px;padding:0 14px;border-bottom:1.5px solid var(--Ink);background:var(--Surface2)">
      <div class="h2 ellipsis" style="font-family:var(--Mono);max-width:60%">${esc(p.project)}</div><div class="stripes grow" style="opacity:.25"></div>
      ${w ? `<span class="chip waiting"><span class="dot"></span>${t('nWaiting', w)}</span>` : ''}
    </div>
    <div class="col" style="gap:7px;padding:0 16px">
      <div class="row" style="gap:10px">${progressBar(s.counts)}<span class="mono muted">${pct(s.counts.progress)}%</span></div>
      ${phaseStrip(s.phases)}
    </div>
    <div class="col" style="gap:6px;padding:0 16px">
      ${cur ? `<div class="muted ellipsis" style="font-size:12px">${t('now')} <b style="color:var(--Text);font-weight:700">${t('phase')} ${cur.number} · ${md(cur.title)}</b></div>` : ''}
      ${s.next || s.waiting[0]
        ? (st => `<div class="next">${box(st.status, 16, 'margin-top:1px')}<span class="t"><span class="faint mono">${esc(st.id)}</span> ${md(st.text)}</span></div>`)(s.next || s.waiting[0])
        : `<div class="next">${box('done', 16, 'margin-top:1px')}<span class="t muted">${s.counts.total ? t('allDone') : t('noSteps')}</span></div>`}
    </div>
    <div class="row faint" style="margin-top:auto;gap:8px;font-size:12px;padding:0 16px">${ico('clock', 13)}${ago(p.mtime)}
      ${p.issues.length ? `<span class="grow"></span><span title="${esc(p.issues.map(i => `${i.line}: ${i.message}`).join('\n'))}" style="color:var(--Waiting)">${t('issues', p.issues.length)}</span>` : ''}</div>
  </div>`;
}

function compactRow(p) {
  const s = p.summary;
  const label = p.status === 'done' ? `<span class="chip done" style="width:92px;justify-content:center">${t('done')}</span>` : `<span class="chip" style="width:92px;justify-content:center">${t('paused')}</span>`;
  return `<div class="row step" data-go="project:${p.id}" style="height:44px;gap:12px;padding:0 14px">
    ${label}<b style="font-weight:700;width:160px" class="ellipsis">${esc(p.project)}</b>
    <div style="width:160px" class="row">${progressBar(s.counts)}</div><span class="mono faint" style="width:36px">${pct(s.counts.progress)}%</span>
    <span class="muted grow ellipsis">${(st => st ? `${t('phase')} ${st.phase} · <span class="faint mono">${esc(st.id)}</span> ${md(st.text)}` : t('allDone'))(s.next || s.waiting[0])}</span>
    <span class="faint">${ago(p.mtime)}</span></div>`;
}

function dashboard() {
  const ok = S.projects.filter(p => p.ok);
  const by = st => ok.filter(p => p.status === st);
  const active = [...by('active'), ...S.projects.filter(p => !p.ok)];
  const paused = by('paused'), done = by('done');
  const others = [...paused, ...done];
  const [d1, d2] = todayStrings();
  const doneToday = ok.reduce((n, p) => n + p.phases.reduce((m, ph) => m + ph.steps.filter(s => s.status === 'done' && (s.date === d1 || s.date === d2)).length, 0), 0);
  const w = waitingCount();
  const chip = (f, label, n) => `<span class="chip filter${S.filter === f ? ' on' : ''}" data-act="filter:${f}">${label}${n === undefined ? '' : ' ' + n}</span>`;
  let cards, rest = '';
  if (S.filter === 'active') {
    cards = active;
    if (others.length) rest = `<div class="label" style="margin:26px 0 10px">${t('pausedAndDone')}</div><div class="col card" style="padding:4px">${others.map(compactRow).join('')}</div>`;
  } else cards = S.filter === 'paused' ? paused : S.filter === 'done' ? done : S.projects;

  return `<div class="main">
    <div class="toolbar drag"><div class="h2 grow">${t('dashboard')}</div>
      <button class="btn" data-act="add">${ico('plus')}${t('addProject')}</button>${tools()}</div>
    <div class="content scroll">
      <div class="h1" style="margin-bottom:6px">${t('projectsTitle')}</div>
      <div class="row muted" style="gap:6px;margin-bottom:18px">
        ${t('nProjects', S.projects.length)} · ${t('doneToday', doneToday)} ·
        ${w ? `<span data-go="waiting" style="color:var(--Waiting);font-weight:700">${t('nWaitingLink', w)}</span>` : `<span>${t('nothingWaiting')}</span>`}
      </div>
      <div class="row" style="gap:6px;margin-bottom:16px">
        ${chip('active', t('fActive'), active.length)}${chip('paused', t('fPaused'), paused.length)}${chip('done', t('fDone'), done.length)}${chip('all', t('fAll'))}
      </div>
      <div class="grid">${cards.map(projectCard).join('')}</div>
      ${rest}
      <div style="height:24px"></div>
    </div>
  </div>`;
}

// ---------------------------------------------------------------- waiting

function waitingView() {
  const groups = S.projects.filter(p => p.ok && p.summary.waiting.length);
  const total = waitingCount();
  return `<div class="main">
    <div class="toolbar drag"><div class="h2 grow">${t('waiting')}</div>${tools()}</div>
    <div class="content scroll" style="max-width:940px">
      <div class="h1" style="margin-bottom:4px">${total ? t('waitingTitle', total) : t('waitingNone')}</div>
      <div class="muted" style="margin-bottom:22px">${t('waitingHelp')}</div>
      ${groups.map(p => `
        <div class="label" style="margin-bottom:8px">${esc(p.project)} · ${p.summary.waiting.length}</div>
        <div class="col" style="gap:10px;margin-bottom:24px">
          ${p.summary.waiting.map(s => {
            const notes = s.notes.filter(n => n.kind === 'note');
            return `<div class="card row" style="padding:16px 18px;gap:12px;align-items:flex-start">
              ${box('waiting', 16, 'margin-top:2px')}
              <div class="grow">
                <div class="row" style="gap:8px"><span class="mono faint">${esc(s.id)}</span><b class="grow selectable" style="font-weight:700">${md(s.text)}</b>
                  <button class="btn ghost" data-go="project:${p.id}" data-step="${esc(s.id)}">${t('openInProject')}</button></div>
                ${notes.map(n => `<div class="q selectable">${md(n.text)}</div>`).join('')}
              </div></div>`;
          }).join('')}
        </div>`).join('')}
    </div>
  </div>`;
}

// ---------------------------------------------------------------- project

function isOpen(p, ph) {
  const o = (S.open[p.id] || {})[ph.number];
  if (o !== undefined) return o;
  const cur = p.summary.currentPhase;
  return cur ? cur.number === ph.number : false;
}

function stepRow(p, s) {
  const notes = s.notes.length;
  return `<div class="step is-${s.status}${S.stepId === s.id ? ' sel' : ''}" data-act="step:${esc(s.id)}">
    ${box(s.status || 'todo')}<span class="id">${esc(s.id || '—')}</span><span class="txt">${md(s.text)}</span>
    <span class="meta">${s.date && (s.status === 'done' || s.status === 'dropped') ? esc(s.date) : ''}${notes ? `${ico('note', 14)}${notes}` : ''}</span></div>`;
}

function phaseBlock(p, ph, summaryPhase) {
  const c = summaryPhase.counts;
  const open = isOpen(p, ph);
  const state = summaryPhase.state === 'done' ? 'done' : summaryPhase.state === 'active' ? 'doing' : summaryPhase.state === 'dropped' ? 'dropped' : 'todo';
  const counted = c.total - c.dropped;
  const head = `<div class="row phase-row" data-act="phase:${ph.number}" style="height:38px;gap:10px;padding:0 12px;border-radius:2px">
    ${ico(open ? 'chevronDown' : 'chevronRight', 14, 'color:var(--Faint)')}${box(state)}
    <span class="faint mono" style="min-width:58px;white-space:nowrap">${t('phase')} ${ph.number}</span>
    <span class="grow ellipsis" style="font-weight:700${state === 'done' ? ';opacity:.6' : ''}">${md(ph.title)}</span>
    <div class="bar thin" style="width:90px"><i style="width:${counted ? (c.done / counted) * 100 : 0}%"></i></div>
    <span class="mono faint" style="width:40px;text-align:right">${c.done}/${counted}</span></div>`;
  if (!open) return head;
  return `<div class="col" style="margin:6px 0 10px">${head}
    <div class="col" style="margin-left:36px;gap:1px">
      ${ph.goal ? `<div class="row muted" style="gap:8px;padding:2px 12px 8px;font-size:12px">${ico('target', 14)}<span class="selectable">${md(ph.goal)}</span></div>` : ''}
      ${ph.steps.length ? ph.steps.map(s => stepRow(p, s)).join('') : `<div class="faint" style="padding:6px 12px">${t('noSteps')}</div>`}
      ${ph.doneWhen ? `<div class="row muted" style="gap:8px;padding:8px 12px 2px;font-size:12px;align-items:flex-start">${ico('flag', 14, 'margin-top:2px')}<span class="selectable"><b>${t('doneWhen')}</b> ${md(ph.doneWhen)}</span></div>` : ''}
    </div></div>`;
}

function detailPanel(p) {
  const s = p.phases.flatMap(ph => ph.steps).find(x => x.id === S.stepId);
  if (!s) return '';
  const ph = p.phases.find(x => x.number === s.phase);
  const notes = s.notes.filter(n => n.kind === 'note');
  const subs = s.notes.filter(n => n.kind === 'subtask');
  const seg = (st, label) => `<div class="row ctr ${label ? 'grow' : ''}" style="height:28px;gap:5px;padding:0 6px;border-radius:2px;font-size:11.5px;white-space:nowrap;${s.status === st ? 'background:var(--Surface);border:1.5px solid var(--Ink);box-shadow:var(--HardSm);font-weight:700' : 'color:var(--Muted)'}" title="${t('s' + st[0].toUpperCase() + st.slice(1))}">${box(st, 13)}${label || ''}</div>`;
  return `<div class="col" style="width:380px;flex:none;border-left:1.5px solid var(--Ink);background:var(--Surface)">
    <div class="row" style="height:48px;padding:0 12px 0 20px;gap:8px;border-bottom:1.5px solid var(--Ink)">
      <span class="mono faint">${esc(s.id)}</span><span class="muted grow ellipsis" style="font-size:12px">${t('phase')} ${ph.number} · ${md(ph.title)}</span>
      <button class="btn ghost icon" data-act="close-detail">${ico('close')}</button></div>
    <div class="col" style="padding:18px 20px;gap:18px;flex:1;min-height:0;overflow-y:auto">
      <div class="selectable" style="font-size:16px;font-weight:700;line-height:1.4">${md(s.text)}</div>
      <div class="col" style="gap:8px"><div class="label">${t('status')}</div>
        <div class="row" style="gap:2px;padding:3px;border-radius:2px;background:var(--Surface2)" title="${esc(t('editHint'))}">
          ${seg('todo', t('sTodo'))}${seg('doing', t('sDoing'))}${seg('done', t('sDone'))}${seg('waiting')}${seg('dropped')}</div>
        ${s.date ? `<div class="mono faint">${esc(s.date)}</div>` : ''}</div>
      <div class="col" style="gap:8px"><div class="label">${t('notes')}</div>
        ${notes.length ? notes.map(n => `<div class="row selectable" style="align-items:flex-start;gap:8px"><span class="faint">•</span><span>${md(n.text)}</span></div>`).join('') : `<span class="faint">${t('noNotes')}</span>`}</div>
      ${subs.length ? `<div class="col" style="gap:8px"><div class="label">${t('subtasks')} · ${subs.filter(x => x.done).length}/${subs.length}</div>
        ${subs.map(n => `<div class="row" style="gap:8px">${box(n.done ? 'done' : 'todo', 14)}<span class="selectable"${n.done ? ' style="text-decoration:line-through;color:var(--Muted)"' : ''}>${md(n.text)}</span></div>`).join('')}</div>` : ''}
      <div class="faint" style="font-size:12px">${t('editHint')}</div>
      <div class="grow"></div>
      <div class="row faint" style="gap:8px;font-size:12px;border-top:1px solid var(--Line);padding-top:12px">
        ${ico('file', 14)}<span class="mono grow ellipsis">${esc(p.file.split('/').pop())} : ${s.line}</span>
        <span class="row" data-act="open-file" style="gap:4px;color:var(--Accent);cursor:pointer">${ico('external', 13)}${t('openInEditor')}</span></div>
    </div></div>`;
}

function projectView() {
  const p = project(S.projectId);
  if (!p) { S.view = 'dashboard'; return dashboard(); }
  const toolbar = `<div class="toolbar drag">
    <div class="row grow" style="gap:6px"><span class="muted" data-go="dashboard">${t('dashboard')}</span>${ico('chevronRight', 13, 'color:var(--Faint)')}<span class="h2 ellipsis">${esc(p.project)}</span></div>
    ${p.ok ? `<button class="btn ghost" data-act="open-file">${ico('file')}${t('openFile')}</button>` : ''}
    <button class="btn ghost" data-act="show-in-folder">${ico('folder')}${t('showInFolder')}</button>
    <button class="btn ghost icon" data-act="remove:${p.id}" title="${t('remove')}">${ico('trash')}</button>${tools()}</div>`;
  if (!p.ok) {
    return `<div class="main">${toolbar}<div class="content"><div class="h1">${esc(p.project)}</div>
      <p style="color:var(--Danger);font-weight:700">${t('missing')}</p><p class="mono faint">${esc(p.file)}</p></div></div>`;
  }
  const c = p.summary.counts;
  const statusChip = p.status === 'active' ? `<span class="chip doing"><span class="dot"></span>${t('active')}</span>` : p.status === 'done' ? `<span class="chip done">${t('done')}</span>` : `<span class="chip">${t('paused')}</span>`;
  const countChip = (cls, st, label, n) => n ? `<span class="chip ${cls}">${box(st, 12)}${label}</span>` : '';
  return `<div class="main">${toolbar}
    <div class="row" style="flex:1;min-height:0;align-items:stretch">
      <div class="content scroll grow" style="padding-top:22px">
        <div class="row" style="gap:10px"><div class="h1 ellipsis">${esc(p.project)}</div>${statusChip}</div>
        <div class="mono faint selectable ellipsis" style="margin:4px 0 16px">${esc(p.file.replace(/^\/Users\/[^/]+/, '~'))}</div>
        <div class="row" style="gap:16px;margin-bottom:8px">${progressBar(c, 'height:14px')}<span class="mono muted">${c.done}/${c.total - c.dropped} · ${pct(c.progress)}%</span></div>
        <div class="row" style="gap:6px;margin-bottom:14px;flex-wrap:wrap">
          ${countChip('done', 'done', t('cDone', c.done), c.done)}${countChip('doing', 'doing', t('cDoing', c.doing), c.doing)}
          ${countChip('waiting', 'waiting', t('cWaiting', c.waiting), c.waiting)}${countChip('', 'todo', t('cTodo', c.todo), c.todo)}
          ${countChip('', 'dropped', t('cDropped', c.dropped), c.dropped)}
          ${p.issues.length ? `<span class="chip waiting" title="${esc(p.issues.map(i => `${i.line}: ${i.message}`).join('\n'))}">⚠ ${t('issues', p.issues.length)}</span>` : ''}
          <span class="grow"></span>
          <span class="faint row" style="gap:6px;font-size:12px">${ico('refresh', 13)}${t('watching')} · ${t('changed')} ${ago(p.mtime)}</span>
        </div>
        <div style="height:1px;background:var(--Line);margin:0 0 6px"></div>
        ${p.phases.map((ph, i) => phaseBlock(p, ph, p.summary.phases[i])).join('')}
        <div style="height:24px"></div>
      </div>
      ${S.stepId ? detailPanel(p) : ''}
    </div></div>`;
}

// ---------------------------------------------------------------- welcome and modals

function welcome() {
  return `<div class="col" style="position:fixed;inset:0;background:var(--Bg)">
    <div class="row drag" style="padding:0 16px 0 12px;border-bottom:1.5px solid var(--Ink);background:var(--Surface)"><div class="grow">${titleBar()}</div><div class="row" style="gap:6px">${tools()}</div></div>
    <div class="ctr grow"><div class="col" style="width:560px;align-items:center;text-align:center">
      <div class="ctr card" style="width:64px;height:64px;margin-bottom:22px"><div class="col" style="gap:5px">
        ${['done', 'doing', 'waiting'].map((st, i) => `<div class="row" style="gap:5px">${box(st, 13)}<span style="width:${[22, 16, 20][i]}px;height:3px;background:var(--Line)"></span></div>`).join('')}</div></div>
      <div class="h1" style="font-size:26px">${t('welcomeTitle')}</div>
      <div class="muted" style="font-size:14px;margin:8px 0 26px;line-height:1.55">${t('welcomeText')}</div>
      <div class="row" style="gap:10px">
        <button class="btn primary big" data-act="add">${ico('folder')}${t('chooseFolder')}</button>
        <button class="btn big" data-act="example">${t('openExample')}</button></div>
      <div class="faint" style="font-size:12px;margin-top:12px">${t('orDrop')}</div>
      <div class="card" style="margin-top:40px;width:100%;text-align:left;padding:16px 18px">
        <div class="row" style="gap:8px;margin-bottom:10px">${ico('file', 15, 'color:var(--Muted)')}<span class="mono muted">docs/ROADMAP.md</span><div class="stripes grow" style="opacity:.25"></div></div>
        <div class="mono" style="line-height:1.75;color:var(--Muted)">
          <span style="color:var(--Text)">## Faz 1 · Menü ve sipariş</span><br>
          - [<span style="color:var(--Done)">x</span>] 1.1 Menü ekranı (25.11.2026)<br>
          - [<span style="color:var(--Doing)">/</span>] 1.2 Sepet<br>
          - [<span style="color:var(--Waiting)">?</span>] 1.3 Ödeme<br>
          &nbsp;&nbsp;- Karar: kapıda ödeme olacak mı?</div>
        <div class="row" data-act="format" style="gap:6px;margin-top:12px;font-size:12px;color:var(--Accent);cursor:pointer">${t('planFormat')} ${ico('external', 12)}</div>
      </div></div></div></div>`;
}

function modal() {
  const m = S.modal;
  if (!m) return '';
  const bar = `<div class="row" style="height:28px;gap:8px;margin:0 -24px 16px;padding:0 10px;border-bottom:1.5px solid var(--Ink)">
    <span data-act="close-modal" style="width:12px;height:12px;border:1.5px solid var(--Ink);cursor:pointer"></span><div class="stripes grow"></div>
    <span class="mono" style="font-weight:700">${t('addProject')}</span><div class="stripes grow"></div></div>`;
  let body;
  if (m.kind === 'choose') {
    body = `<div class="h2" style="font-size:16px">${t('manyPlansTitle')}</div>
      <div class="mono faint" style="margin:6px 0 16px">${esc(m.folder)}</div>
      <div class="col" style="gap:8px">${m.plans.map((f, i) => `<div class="opt${m.pick === i ? ' on' : ''}" data-act="pick:${i}"><span class="radio"></span><span class="mono">${esc(f.slice(m.folder.length + 1))}</span></div>`).join('')}</div>
      <div class="row" style="gap:8px;margin-top:20px"><span class="grow"></span>
        <button class="btn" data-act="close-modal">${t('cancel')}</button><button class="btn primary" data-act="choose-plan">${t('choose')}</button></div>`;
  } else {
    body = `<div class="h2" style="font-size:16px">${t('noPlanTitle')}</div>
      <div class="mono faint" style="margin:6px 0 18px">${esc(m.folder)}</div>
      <div class="col" style="gap:8px">
        <div class="opt${m.mode === 'template' ? ' on' : ''}" data-act="mode:template"><span class="radio"></span><div class="grow">
          <div style="font-weight:700">${t('createFromTemplate')}</div><div class="muted" style="font-size:12px;margin-top:2px">${t('templateHelp')}</div>
          <div class="row" style="gap:8px;margin-top:10px"><input class="input grow" id="tpl-name" value="${esc(m.name)}"><input class="input mono" id="tpl-path" style="width:190px" value="${esc(m.relPath)}"></div>
          <label class="row muted" style="gap:8px;margin-top:10px;font-size:12px"><input type="checkbox" id="tpl-rules"${m.addRules ? ' checked' : ''}>${t('addRules')}</label>
          ${m.error ? `<div style="color:var(--Danger);margin-top:8px">${esc(m.error)}</div>` : ''}
        </div></div>
        <div class="opt${m.mode === 'existing' ? ' on' : ''}" data-act="mode:existing"><span class="radio"></span><div class="grow">
          <div style="font-weight:700">${t('pickExisting')}</div><div class="muted" style="font-size:12px;margin-top:2px">${t('pickExistingHelp')}</div></div></div>
      </div>
      <div class="row" style="gap:8px;margin-top:20px"><span class="faint grow" style="font-size:12px">${t('filesNote')}</span>
        <button class="btn" data-act="close-modal">${t('cancel')}</button><button class="btn primary" data-act="create-plan">${m.mode === 'template' ? t('createAndAdd') : t('choose')}</button></div>`;
  }
  return `<div class="modal-bg" data-act="close-modal"></div><div class="popover col modal">${bar}${body}</div>`;
}

// ---------------------------------------------------------------- render

function render() {
  document.documentElement.dataset.theme = theme();
  const scroll = document.querySelector('.content.scroll');
  const top = scroll ? scroll.scrollTop : 0;
  const sameView = render.last === `${S.view}:${S.projectId}`;
  let html;
  if (S.view === 'welcome') html = welcome();
  else html = `<div class="app">${sidebar()}${S.view === 'waiting' ? waitingView() : S.view === 'project' ? projectView() : dashboard()}</div>`;
  $root().innerHTML = html + modal() + `<div class="drop-hint">${t('addProject')}</div>`;
  render.last = `${S.view}:${S.projectId}`;
  const next = document.querySelector('.content.scroll');
  if (next && sameView) next.scrollTop = top;
}

async function loadAll() {
  S.projects = await pt.projects();
  if (!S.projects.length && S.view !== 'welcome') S.view = 'welcome';
  if (S.projects.length && S.view === 'welcome') S.view = 'dashboard';
}

function go(target, step) {
  S.settingsOpen = false;
  if (target.startsWith('project:')) {
    const id = target.slice(8);
    if (S.projectId !== id) S.stepId = null;
    S.view = 'project';
    S.projectId = id;
    if (step) {
      S.stepId = step;
      const p = project(id), st = p && p.ok && p.phases.flatMap(ph => ph.steps).find(x => x.id === step);
      if (st) (S.open[id] = S.open[id] || {})[st.phase] = true;
    }
  } else {
    S.view = target;
  }
  render();
}

async function addProject(target) {
  const r = await pt.addProject(target);
  if (!r) return;
  if (r.id) { await loadAll(); return go('project:' + r.id); }
  S.modal = r.plans.length
    ? { kind: 'choose', folder: r.folder, plans: r.plans, pick: 0 }
    : { kind: 'template', folder: r.folder, name: r.name, relPath: 'docs/ROADMAP.md', addRules: true, mode: 'template' };
  render();
}

async function onAction(act, el) {
  const [name, arg] = act.split(/:(.*)/s);
  const p = project(S.projectId);
  switch (name) {
    case 'refresh': await loadAll(); render(); break;
    case 'toggle-theme': S.settings = await pt.setSetting('theme', theme() === 'dark' ? 'light' : 'dark'); render(); break;
    case 'settings': S.settingsOpen = !S.settingsOpen; render(); break;
    case 'add': S.settingsOpen = false; await addProject(); break;
    case 'example': { const r = await pt.openExample(); await loadAll(); go('project:' + r.id); break; }
    case 'format': pt.openUrl('https://github.com/oguzdavarci/PlanTable/blob/main/docs/PLAN-FORMAT.md'); break;
    case 'filter': S.filter = arg; render(); break;
    case 'phase': {
      const o = (S.open[p.id] = S.open[p.id] || {});
      const ph = p.phases.find(x => x.number === +arg);
      o[arg] = !isOpen(p, ph);
      render(); break;
    }
    case 'step': S.stepId = S.stepId === arg ? null : arg; render(); break;
    case 'close-detail': S.stepId = null; render(); break;
    case 'open-file': pt.openFile(S.projectId); break;
    case 'show-in-folder': pt.showInFolder(S.projectId); break;
    case 'remove': await pt.removeProject(arg); if (S.projectId === arg) { S.projectId = null; S.view = 'dashboard'; } await loadAll(); render(); break;
    case 'close-modal': S.modal = null; render(); break;
    case 'pick': S.modal.pick = +arg; render(); break;
    case 'mode': keepModalInputs(); S.modal.mode = arg; render(); break;
    case 'choose-plan': { const r = await pt.addFile(S.modal.plans[S.modal.pick]); S.modal = null; await loadAll(); go('project:' + r.id); break; }
    case 'create-plan': {
      keepModalInputs();
      const m = S.modal;
      if (m.mode === 'existing') { S.modal = null; render(); await addProject(); break; }
      try {
        const r = await pt.createPlan({ folder: m.folder, name: m.name, relPath: m.relPath, addRules: m.addRules });
        S.modal = null; await loadAll(); go('project:' + r.id);
      } catch (err) {
        m.error = /exists/.test(err.message) ? t('errorExists') : err.message.replace(/^Error invoking remote method '[^']+': (Error: )?/, '');
        render();
      }
      break;
    }
  }
}

function keepModalInputs() {
  const m = S.modal;
  if (!m || m.kind !== 'template') return;
  const v = id => document.getElementById(id);
  if (v('tpl-name')) { m.name = v('tpl-name').value; m.relPath = v('tpl-path').value; m.addRules = v('tpl-rules').checked; }
}

// ---------------------------------------------------------------- events

document.addEventListener('click', e => {
  if (e.target.closest('input, select, label')) return;
  const el = e.target.closest('[data-act], [data-go]');
  if (!el) { if (S.settingsOpen && !e.target.closest('.popover')) { S.settingsOpen = false; render(); } return; }
  if (el.dataset.act) onAction(el.dataset.act, el);
  else go(el.dataset.go, el.dataset.step);
});

document.addEventListener('change', async e => {
  const k = e.target.dataset && e.target.dataset.setting;
  if (!k) return;
  S.settings = await pt.setSetting(k, e.target.value);
  if (k === 'lang') applyLang();
  render();
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    if (S.modal) S.modal = null; else if (S.settingsOpen) S.settingsOpen = false; else if (S.stepId) S.stepId = null; else return;
    render();
  }
});

// Drop a folder or a .md file anywhere on the window to add it.
let dragDepth = 0;
document.addEventListener('dragenter', e => { e.preventDefault(); dragDepth++; document.body.classList.add('dropping'); });
document.addEventListener('dragleave', () => { if (--dragDepth <= 0) { dragDepth = 0; document.body.classList.remove('dropping'); } });
document.addEventListener('dragover', e => e.preventDefault());
document.addEventListener('drop', e => {
  e.preventDefault();
  dragDepth = 0;
  document.body.classList.remove('dropping');
  const f = e.dataTransfer.files[0];
  if (f) addProject(pt.pathOfDropped(f));
});

// Live reload: the main process tells us which plans changed on disk.
pt.onPlansChanged(async ids => {
  for (const id of ids) {
    const fresh = await pt.project(id);
    const i = S.projects.findIndex(p => p.id === id);
    if (fresh && i >= 0) S.projects[i] = fresh;
  }
  if (!S.modal) render();
  console.debug('reloaded', ids.join(','), S.projects.map(p => p.ok && p.summary.next && p.summary.next.id).join(','));
});
pt.onTheme(tm => { S.systemTheme = tm; render(); });
pt.onRefresh(() => onAction('refresh'));

function applyLang(locale) {
  const l = S.settings.lang && S.settings.lang !== 'auto' ? S.settings.lang : (locale || navigator.language || 'en').slice(0, 2);
  setLang(l === 'tr' ? 'tr' : 'en');
}

async function init() {
  const st = await pt.state();
  S.settings = st.settings;
  S.systemTheme = st.theme;
  S.example = st.example;
  const q = new URLSearchParams(location.search);
  if (q.get('lang')) S.settings = { ...S.settings, lang: q.get('lang') };
  applyLang(st.locale);
  await loadAll();
  // Command-line state (used by --screenshot)
  const view = q.get('view');
  if (view === 'welcome') S.view = 'welcome';
  if (view === 'waiting' && S.projects.length) S.view = 'waiting';
  if (view === 'project' && S.projects.length) {
    const want = q.get('project');
    const p = S.projects.find(x => x.id === want) || S.projects[+(want || 0)] || S.projects[0];
    S.view = 'project';
    S.projectId = p.id;
    if (q.get('step')) go('project:' + p.id, q.get('step'));
  }
  render();
  window.__ready = true;
  dispatchEvent(new Event('pt-ready'));
}

init();
