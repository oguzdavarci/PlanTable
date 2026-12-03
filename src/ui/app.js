// PlanTable UI: dashboard, waiting list, project view, step details, ideas and editing.
// Everything comes from window.pt (preload). Plan text is untrusted: always pass it through esc()/md().

const S = {
  projects: [],
  view: 'dashboard',     // welcome | dashboard | waiting | project | ideas
  projectId: null,
  stepId: null,
  filter: 'active',      // active | paused | done | all
  open: {},              // projectId -> { phaseNumber: true|false }
  settings: { theme: 'system', lang: 'auto' },
  systemTheme: 'light',
  example: null,
  modal: null,           // { kind: 'template' | 'choose', ... }
  settingsOpen: false,
  menu: null,            // { step, x, y, sub } status / context menu of a step
  editing: null,         // { kind: 'text' | 'add' | 'phase', step?, phase? } inline input in the project view
  toast: null,           // { text, undo?, retry?, error?, conflict? }
  undo: [],              // [{ projectId, before, hash, label }] newest last
  pendingRender: false,  // a live reload arrived while the user was typing
  ideas: { ideas: [], hash: null }, // ideas.md: { ideas: [{ index, title, date, description }], hash }
  idea: null,            // selected idea index in the ideas view
  ideaForm: false,       // the "new idea" form is open
};
const STATUS_KEYS = ['todo', 'doing', 'done', 'waiting', 'dropped'];
const statusLabel = st => t('s' + st[0].toUpperCase() + st.slice(1));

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
    <div class="col" style="gap:2px;padding:0 10px;overflow-y:auto;min-height:0;flex-shrink:1">${projects}</div>
    ${ideasNav()}
    <div class="grow"></div>
    <div class="col" style="gap:2px;padding:0 10px;position:relative">
      <div class="row nav-item" data-act="add" style="height:30px;gap:9px;padding:0 10px;border-radius:2px;font-weight:700">${ico('plus', 16)}<span class="grow">${t('addProject')}</span></div>
      <div class="row nav-item" data-act="settings" style="height:30px;gap:9px;padding:0 10px;border-radius:2px;font-weight:700;${sel(S.settingsOpen)}">${ico('gear', 16)}<span class="grow">${t('settings')}</span></div>
      ${S.settingsOpen ? settingsPopover() : ''}
    </div>
  </aside>`;
}

// Sidebar: the three newest ideas and a link to all of them.
function ideasNav() {
  const list = S.ideas.ideas;
  const onIdea = i => S.view === 'ideas' && S.idea === i;
  const allOn = S.view === 'ideas' && S.idea === null;
  return `<div class="row" style="margin:22px 20px 6px;gap:6px;flex:none">
      <span class="label grow">${t('ideas')}</span>
      <span class="faint" data-act="new-idea" title="${t('newIdea')}" style="display:inline-flex;cursor:pointer">${ico('plus', 14)}</span></div>
    <div class="col" style="gap:2px;padding:0 10px;flex:none">
      ${list.slice(0, 3).map(i => `<div class="row nav-item" data-act="idea:${i.index}" style="height:30px;gap:9px;padding:0 10px;border-radius:2px;${onIdea(i.index) ? 'background:var(--Ink);color:var(--Bg)' : 'color:var(--Text)'}">
        ${ico('bulb', 15, onIdea(i.index) ? '' : 'color:var(--Waiting)')}<span class="grow ellipsis" style="font-weight:${onIdea(i.index) ? 700 : 400}">${esc(i.title)}</span></div>`).join('')}
      <div class="row nav-item" data-act="ideas" style="height:28px;gap:9px;padding:0 10px;border-radius:2px;${allOn ? 'background:var(--Ink);color:var(--Bg);font-weight:700' : 'color:var(--Muted)'}">
        <span style="width:15px"></span><span class="grow">${list.length ? t('allIdeas') : t('noIdeasNav')}</span>${list.length ? `<span class="mono" style="opacity:.6">${list.length}</span>` : ''}</div>
    </div>`;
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
                <div class="row" style="gap:8px;margin-top:10px">
                  <input class="input grow" placeholder="${esc(t('answerPh'))}" data-commit="answer" data-project="${p.id}" data-step="${esc(s.id)}">
                  <button class="btn primary" data-act="answer:${p.id}|${esc(s.id)}">${ico('check')}${t('addAnswer')}</button></div>
                <div class="faint" style="font-size:11.5px;margin-top:4px">${t('answerHint')}</div>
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
  if (S.editing && S.editing.kind === 'text' && S.editing.step === s.id) {
    return `<div class="step">${box(s.status || 'todo')}<span class="id">${esc(s.id)}</span>
      <input class="input grow" id="edit-input" value="${esc(s.text)}" data-commit="text"></div>`;
  }
  return `<div class="step is-${s.status}${S.stepId === s.id ? ' sel' : ''}" data-act="step:${esc(s.id)}" data-ctx="${esc(s.id)}">
    <span class="status-hit" data-act="status-menu:${esc(s.id)}" title="${t('status')}">${box(s.status || 'todo')}</span><span class="id">${esc(s.id || '—')}</span><span class="txt">${md(s.text)}</span>
    <span class="meta">${s.date && (s.status === 'done' || s.status === 'dropped') ? esc(s.date) : ''}${notes ? `${ico('note', 14)}${notes}` : ''}</span></div>`;
}

function nextIdOf(ph) {
  const minors = ph.steps.filter(s => s.id && +s.id.split('.')[0] === ph.number).map(s => +s.id.split('.')[1]);
  return `${ph.number}.${minors.length ? Math.max(...minors) + 1 : 1}`;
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
      ${ph.steps.map(s => stepRow(p, s)).join('')}
      ${S.editing && S.editing.kind === 'add' && S.editing.phase === ph.number
        ? `<div class="step">${box('todo')}<span class="id">${esc(nextIdOf(ph))}</span><input class="input grow" id="edit-input" placeholder="${esc(t('stepPlaceholder'))}" data-commit="add"></div>`
        : `<div class="step faint" data-act="add-step:${ph.number}">${ico('plus', 16)}<span class="id"></span><span class="txt">${t('addStep')}</span><span class="kbd">N</span></div>`}
      ${ph.doneWhen ? `<div class="row muted" style="gap:8px;padding:8px 12px 2px;font-size:12px;align-items:flex-start">${ico('flag', 14, 'margin-top:2px')}<span class="selectable"><b>${t('doneWhen')}</b> ${md(ph.doneWhen)}</span></div>` : ''}
    </div></div>`;
}

function detailPanel(p) {
  const s = p.phases.flatMap(ph => ph.steps).find(x => x.id === S.stepId);
  if (!s) return '';
  const ph = p.phases.find(x => x.number === s.phase);
  const notes = s.notes.filter(n => n.kind === 'note');
  const subs = s.notes.filter(n => n.kind === 'subtask');
  const seg = (st, label) => `<div class="row ctr ${label ? 'grow' : ''}" data-act="set-status:${st}" style="cursor:pointer;height:28px;gap:5px;padding:0 6px;border-radius:2px;font-size:11.5px;white-space:nowrap;${s.status === st ? 'background:var(--Surface);border:1.5px solid var(--Ink);box-shadow:var(--HardSm);font-weight:700' : 'color:var(--Muted)'}" title="${t('s' + st[0].toUpperCase() + st.slice(1))}">${box(st, 13)}${label || ''}</div>`;
  return `<div class="col" style="width:380px;flex:none;border-left:1.5px solid var(--Ink);background:var(--Surface)">
    <div class="row" style="height:48px;padding:0 12px 0 20px;gap:8px;border-bottom:1.5px solid var(--Ink)">
      <span class="mono faint">${esc(s.id)}</span><span class="muted grow ellipsis" style="font-size:12px">${t('phase')} ${ph.number} · ${md(ph.title)}</span>
      <button class="btn ghost icon" data-act="edit-text:${esc(s.id)}" title="${t('editText')} (↵)">${ico('edit')}</button>
      <button class="btn ghost icon" data-act="menu-here:${esc(s.id)}" title="${t('moveTo')} · ${t('del')}">${ico('dots')}</button>
      <button class="btn ghost icon" data-act="close-detail">${ico('close')}</button></div>
    <div class="col" style="padding:18px 20px;gap:18px;flex:1;min-height:0;overflow-y:auto">
      <div class="selectable" data-dbl="edit-text:${esc(s.id)}" style="font-size:16px;font-weight:700;line-height:1.4">${md(s.text)}</div>
      <div class="col" style="gap:8px"><div class="label">${t('status')}</div>
        <div class="row" style="gap:2px;padding:3px;border-radius:2px;background:var(--Surface2)">
          ${seg('todo', t('sTodo'))}${seg('doing', t('sDoing'))}${seg('done', t('sDone'))}${seg('waiting')}${seg('dropped')}</div>
        ${s.date ? `<div class="mono faint">${esc(s.date)}</div>` : ''}</div>
      <div class="col" style="gap:8px"><div class="label">${t('notes')}</div>
        ${notes.length ? notes.map(n => `<div class="row selectable" style="align-items:flex-start;gap:8px"><span class="faint">•</span><span>${md(n.text)}</span></div>`).join('') : `<span class="faint">${t('noNotes')}</span>`}</div>
      ${subs.length ? `<div class="col" style="gap:8px"><div class="label">${t('subtasks')} · ${subs.filter(x => x.done).length}/${subs.length}</div>
        ${subs.map(n => `<div class="row" style="gap:8px">${box(n.done ? 'done' : 'todo', 14)}<span class="selectable"${n.done ? ' style="text-decoration:line-through;color:var(--Muted)"' : ''}>${md(n.text)}</span></div>`).join('')}</div>` : ''}
      <div class="col" style="gap:6px">
        <textarea class="input" id="note-input" rows="3" placeholder="${esc(t('notePh'))}" style="height:auto;padding:8px 10px;resize:none;font:inherit;color:var(--Text)"></textarea>
        <div class="row"><span class="grow"></span><button class="btn" data-act="add-note:${esc(s.id)}">${ico('note')}${t('addNote')}</button></div>
      </div>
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
    <button class="btn ghost icon" data-act="remove:${p.id}" title="${t('remove')}">${ico('trash')}</button>
    ${p.ok ? `<button class="btn primary" data-act="add-step-current">${ico('plus')}${t('addStep')}</button>` : ''}${tools()}</div>`;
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
        ${S.editing && S.editing.kind === 'phase'
          ? `<div class="row" style="height:40px;gap:10px;padding:0 12px">${ico('plus', 14, 'color:var(--Faint)')}<span class="faint mono" style="min-width:58px">${t('phase')} ${p.phases.length ? Math.max(...p.phases.map(x => x.number)) + 1 : 1}</span><input class="input grow" id="edit-input" placeholder="${esc(t('phasePlaceholder'))}" data-commit="phase"></div>`
          : `<div class="row phase-row faint" data-act="add-phase" style="height:38px;gap:10px;padding:0 12px;border-radius:2px">${ico('plus', 14)}<span>${t('addPhase')}</span></div>`}
        <div class="faint" style="font-size:11.5px;margin:18px 12px 24px">${t('keysHint')}</div>
      </div>
      ${S.stepId ? detailPanel(p) : ''}
    </div></div>`;
}

// ---------------------------------------------------------------- ideas

function ideaForm() {
  return `<div class="card col" style="padding:14px 16px;gap:10px;margin-bottom:22px;border-color:var(--Accent)">
    <div class="label">${t('newIdea')}</div>
    <input class="input" id="idea-title" placeholder="${esc(t('ideaTitlePh'))}" style="height:34px;font-weight:700;color:var(--Text)">
    <textarea class="input" id="idea-desc" rows="3" placeholder="${esc(t('ideaDescPh'))}" style="height:auto;padding:8px 10px;resize:vertical;font:inherit;color:var(--Text)"></textarea>
    <div class="row" style="gap:8px">
      <button class="btn primary" data-act="idea-save">${ico('check')}${t('save')}</button>
      <button class="btn ghost" data-act="idea-cancel">${t('cancel')}</button>
      <span class="grow"></span>
      <span class="faint row" style="gap:4px;font-size:12px"><span class="kbd">⌘</span><span class="kbd">↵</span> ${t('saveLower')} · <span class="kbd">esc</span> ${t('cancelLower')}</span>
    </div></div>`;
}

const ideaAgo = d => {
  const m = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(d || '') || /^(\d{4})-(\d{2})-(\d{2})$/.exec(d || '');
  if (!m) return '';
  const date = d.includes('-') ? new Date(+m[1], m[2] - 1, +m[3]) : new Date(+m[3], m[2] - 1, +m[1]);
  return Date.now() - date < 86400000 ? t('today') : ago(+date);
};

function ideaCard(i) {
  return `<div class="card idea" data-act="idea:${i.index}">
    <div class="t">${ico('bulb', 16, 'color:var(--Waiting)')}<span class="grow ellipsis">${esc(i.title)}</span></div>
    <div class="d${i.description ? '' : ' faint'}">${i.description ? esc(i.description) : t('noDescription')}</div>
    <div class="f">${i.date ? `${ico('clock', 13)}${ideaAgo(i.date)}` : ''}</div></div>`;
}

function ideaPanel(i) {
  return `<div class="col" style="width:400px;flex:none;border-left:1.5px solid var(--Ink);background:var(--Surface);padding:18px 22px;gap:14px;overflow-y:auto">
    <div class="row" style="gap:8px"><span class="label grow">${t('idea')}</span>
      <button class="btn icon ghost" data-act="ideas" title="${t('close')}">${ico('close')}</button></div>
    <input class="input" id="idea-edit-title" data-idea="${i.index}" value="${esc(i.title)}" style="height:38px;font-weight:700;font-size:15px;color:var(--Text)">
    <textarea class="input" id="idea-edit-desc" data-idea="${i.index}" rows="8" placeholder="${esc(t('ideaDescPh'))}" style="height:auto;padding:10px;resize:vertical;font:inherit;line-height:1.55;color:var(--Text)">${esc(i.description)}</textarea>
    <div class="faint row" style="gap:6px;font-size:12px">${ico('clock', 13)}<span>${i.date ? t('ideaAdded', i.date) + ' · ' : ''}${t('autoSave')}</span></div>
    <div style="height:1px;background:var(--Line);margin:4px 0"></div>
    <div class="card col" style="padding:14px;gap:8px;box-shadow:var(--HardSm)">
      <div class="row" style="gap:8px">${ico('rocket', 16, 'color:var(--Doing)')}<b>${t('startProject')}</b></div>
      <div class="muted" style="font-size:12.5px">${t('startHelp')}</div>
      <div class="row" style="margin-top:2px"><button class="btn primary" data-act="idea-start:${i.index}">${ico('folder')}${t('chooseFolderDots')}</button></div>
    </div>
    <div class="grow"></div>
    <div class="row" style="gap:8px">
      <button class="btn ghost" data-act="idea-delete:${i.index}" style="color:var(--Danger)">${ico('trash')}${t('deleteIdea')}</button>
      <span class="grow"></span><span class="faint" style="font-size:12px">${t('asksFirst')}</span></div>
  </div>`;
}

function ideasView() {
  const list = S.ideas.ideas;
  const sel = S.idea !== null ? list.find(i => i.index === S.idea) : null;
  if (S.idea !== null && !sel) S.idea = null;
  const toolbar = `<div class="toolbar drag">
    ${sel ? `<div class="row grow" style="gap:6px"><span class="muted" data-act="ideas">${t('ideas')}</span>${ico('chevronRight', 13, 'color:var(--Faint)')}<span class="h2 ellipsis">${esc(sel.title)}</span></div>`
      : `<div class="h2 grow">${t('ideas')}</div>`}
    <button class="btn primary" data-act="new-idea">${ico('plus')}${t('newIdea')}</button>${tools()}</div>`;
  const head = `<div class="h1" style="margin-bottom:4px">${list.length ? t('nIdeas', list.length) : t('noIdeas')}</div>`;
  if (sel) {
    return `<div class="main">${toolbar}
      <div class="row" style="flex:1;min-height:0;align-items:stretch">
        <div class="content scroll grow" style="padding-top:22px">${head}
          <div style="height:1px;background:var(--Line);margin:14px 0 6px"></div>
          <div class="col" style="gap:2px">${list.map(i => `<div class="row step idea-row${i.index === sel.index ? ' sel' : ''}" data-act="idea:${i.index}" style="height:46px">
            ${ico('bulb', 16, i.index === sel.index ? '' : 'color:var(--Waiting)')}<span class="txt"${i.index === sel.index ? ' style="font-weight:700"' : ''}>${esc(i.title)}</span><span class="meta">${ideaAgo(i.date)}</span></div>`).join('')}</div>
        </div>
        ${ideaPanel(sel)}
      </div></div>`;
  }
  return `<div class="main">${toolbar}
    <div class="content scroll" style="max-width:1000px">${head}
      <div class="muted" style="margin-bottom:18px">${t('ideasHelp')}</div>
      ${S.ideaForm || !list.length ? ideaForm() : ''}
      <div class="ideas-grid">${list.map(ideaCard).join('')}</div>
      <div style="height:24px"></div>
    </div></div>`;
}

async function loadIdeas() {
  try { S.ideas = await pt.ideas(); } catch { S.ideas = { ideas: [], hash: null }; }
}

// Sends one change to ideas.md. If the file changed meanwhile (CLI, AI agent), nothing is written.
async function ideaEdit(op, args, label) {
  const res = await pt.ideaEdit(op, args, S.ideas.hash);
  if (res.ideas) S.ideas = res.ideas;
  if (res.conflict) showToast({ text: t('ideaConflict'), conflict: true }, 8000);
  else if (res.error) showToast({ text: `${t('editError')}: ${res.message || res.error}`, error: true });
  else if (label) showToast({ text: label });
  return res;
}

// Saves the detail panel's title and description if they changed.
async function saveIdeaPanel() {
  const ti = document.getElementById('idea-edit-title'), de = document.getElementById('idea-edit-desc');
  if (!ti || !de) return;
  const idea = S.ideas.ideas.find(i => i.index === +ti.dataset.idea);
  if (!idea) return;
  const title = ti.value.trim(), description = de.value.replace(/\s+$/, '');
  if (!title) { ti.value = idea.title; return; }
  if (title === idea.title && description === idea.description) return;
  await ideaEdit('edit', { index: idea.index, title, description }, t('ideaSaved'));
  renderSoon();
}

async function saveNewIdea() {
  const ti = document.getElementById('idea-title'), de = document.getElementById('idea-desc');
  const title = ti ? ti.value.trim() : '';
  if (!title) { if (ti) ti.focus(); return; }
  const res = await ideaEdit('add', { title, description: de ? de.value : '' }, t('ideaAdded2'));
  if (!res.error && !res.conflict) S.ideaForm = false;
  render();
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

function stepMenu() {
  const m = S.menu;
  const p = project(S.projectId);
  if (!m || !p || !p.ok) return '';
  const s = p.phases.flatMap(ph => ph.steps).find(x => x.id === m.step);
  if (!s) return '';
  const item = (act, icon, label, right = '', style = '') => `<div class="row menu-item" data-act="${act}" style="height:30px;gap:9px;padding:0 9px;border-radius:2px;${style}">${icon}<span class="grow">${label}</span>${right}</div>`;
  const line = '<div style="height:1px;background:var(--Line);margin:5px 4px"></div>';
  let body;
  if (m.sub === 'move') {
    body = item('menu-back', ico('chevronRight', 14, 'transform:rotate(180deg)'), t('back')) + line +
      p.phases.filter(ph => ph.number !== s.phase).map(ph => item(`move:${ph.number}`, `<span class="mono faint" style="min-width:44px">${t('phase')} ${ph.number}</span>`, md(ph.title))).join('');
  } else {
    body = STATUS_KEYS.map((st, i) => item(`set-status:${st}`, box(st),
      `${statusLabel(st)}${st === 'waiting' || st === 'dropped' ? '…' : ''}${st === 'done' && s.status !== 'done' ? ` <span class="faint">· ${t('dateAdded')}</span>` : ''}`,
      `${s.status === st ? ico('check', 14, 'color:var(--Accent)') : ''}<span class="kbd">${i + 1}</span>`)).join('') + line +
      item(`edit-text:${esc(s.id)}`, ico('edit', 16, 'color:var(--Muted)'), t('editText'), '<span class="kbd">↵</span>') +
      item(`note-prompt:${esc(s.id)}`, ico('note', 16, 'color:var(--Muted)'), t('addNote')) +
      (p.phases.length > 1 ? item('menu-move', ico('folder', 16, 'color:var(--Muted)'), t('moveTo'), ico('chevronRight', 14)) : '') +
      item(`delete:${esc(s.id)}`, ico('trash', 16), t('del'), '<span class="kbd">⌫</span>', 'color:var(--Danger)');
  }
  const h = m.sub === 'move' ? 50 + p.phases.length * 30 : 330;
  const x = Math.max(8, Math.min(m.x, innerWidth - 290)), y = Math.max(8, Math.min(m.y, innerHeight - h));
  return `<div class="popover col step-menu" style="position:fixed;left:${x}px;top:${y}px;width:270px;padding:5px;z-index:15">${body}</div>`;
}

function toast() {
  const tt = S.toast;
  if (!tt) return '';
  const b = 'height:28px;background:transparent;border-color:var(--Bg);box-shadow:none;color:var(--Bg)';
  return `<div class="popover row toast" style="position:fixed;left:50%;transform:translateX(-50%);bottom:22px;min-height:44px;max-width:720px;padding:6px 8px 6px 14px;gap:10px;z-index:30;background:var(--Text);color:var(--Bg)">
    ${ico(tt.error ? 'close' : tt.conflict ? 'refresh' : 'check', 16)}<span class="grow">${esc(tt.text)}</span>
    ${tt.undo ? `<button class="btn" data-act="undo" style="${b}">${t('undo')} <span style="opacity:.6">⌘Z</span></button>` : ''}
    ${tt.retry ? `<button class="btn" data-act="retry" style="${b}">${t('retry')}</button>` : ''}
  </div>`;
}

function modal() {
  const m = S.modal;
  if (!m) return '';
  if (m.kind === 'confirm-remove') {
    return `<div class="modal-bg" data-act="close-modal"></div><div class="popover col modal" style="padding:0 24px 20px">
      <div class="row" style="height:28px;gap:8px;margin:0 -24px 16px;padding:0 10px;border-bottom:1.5px solid var(--Ink)">
        <span data-act="close-modal" style="width:12px;height:12px;border:1.5px solid var(--Ink);cursor:pointer"></span><div class="stripes grow"></div>
        <span class="mono" style="font-weight:700">${t('remove')}</span><div class="stripes grow"></div></div>
      <div class="h2" style="font-size:16px;margin-bottom:8px">${esc(t('removeTitle', m.name))}</div>
      <div class="muted">${t('removeHelp')}</div>
      <div class="mono faint" style="margin-top:8px;word-break:break-all">${esc(m.file.replace(/^\/Users\/[^/]+/, '~'))}</div>
      <div class="row" style="gap:8px;margin-top:18px"><span class="grow"></span>
        <button class="btn" data-act="close-modal" id="modal-default">${t('cancel')}</button>
        <button class="btn primary" data-act="remove-ok" style="background:var(--Danger);color:#fff">${ico('trash')}${t('remove')}</button></div></div>`;
  }
  if (m.kind === 'confirm-idea') {
    return `<div class="modal-bg" data-act="close-modal"></div><div class="popover col modal" style="padding:0 24px 20px">
      <div class="row" style="height:28px;gap:8px;margin:0 -24px 16px;padding:0 10px;border-bottom:1.5px solid var(--Ink)">
        <span data-act="close-modal" style="width:12px;height:12px;border:1.5px solid var(--Ink);cursor:pointer"></span><div class="stripes grow"></div>
        <span class="mono" style="font-weight:700">${t('deleteIdea')}</span><div class="stripes grow"></div></div>
      <div class="h2" style="font-size:16px;margin-bottom:8px">${esc(t('deleteIdeaTitle', m.title))}</div>
      <div class="muted">${t('deleteIdeaHelp')}</div>
      <div class="row" style="gap:8px;margin-top:18px"><span class="grow"></span>
        <button class="btn" data-act="close-modal" id="modal-default">${t('cancel')}</button>
        <button class="btn primary" data-act="idea-delete-ok" style="background:var(--Danger);color:#fff">${ico('trash')}${t('del')}</button></div></div>`;
  }
  if (m.kind === 'prompt' || m.kind === 'confirm-delete') {
    const inner = m.kind === 'prompt'
      ? `<div class="h2" style="font-size:16px;margin-bottom:4px">${esc(m.title)}</div>
         <div class="muted" style="margin-bottom:12px"><span class="mono faint">${esc(m.step)}</span> ${md(m.stepText)}</div>
         <input class="input" id="prompt-input" placeholder="${esc(m.placeholder || '')}" data-commit="prompt">
         <div class="row" style="gap:8px;margin-top:18px"><span class="grow"></span>
           <button class="btn" data-act="close-modal">${t('cancel')}</button><button class="btn primary" data-act="prompt-ok">${t('save')}</button></div>`
      : `<div class="h2" style="font-size:16px;margin-bottom:4px">${esc(t('delTitle', m.step))}</div>
         <div class="muted" style="margin-bottom:8px">${md(m.stepText)}</div>
         <div class="faint" style="font-size:12px">${t('delHelp')}</div>
         <div class="row" style="gap:8px;margin-top:18px"><span class="grow"></span>
           <button class="btn" data-act="close-modal">${t('cancel')}</button>
           <button class="btn" data-act="drop-instead">${box('dropped', 13)}${t('markDropped')}</button>
           <button class="btn primary" data-act="delete-ok" style="background:var(--Danger);color:#fff">${ico('trash')}${t('del')}</button></div>`;
    const title = m.kind === 'prompt' ? (m.status ? statusLabel(m.status) : t('addNote')) : t('del');
    return `<div class="modal-bg" data-act="close-modal"></div><div class="popover col modal" style="padding:0 24px 20px">
      <div class="row" style="height:28px;gap:8px;margin:0 -24px 16px;padding:0 10px;border-bottom:1.5px solid var(--Ink)">
        <span data-act="close-modal" style="width:12px;height:12px;border:1.5px solid var(--Ink);cursor:pointer"></span><div class="stripes grow"></div>
        <span class="mono" style="font-weight:700">${esc(title)}</span><div class="stripes grow"></div></div>
      ${inner}</div>`;
  }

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
  const sameView = render.last === `${S.view}:${S.projectId}:${S.idea}`;
  let html;
  if (S.view === 'welcome') html = welcome();
  else html = `<div class="app">${sidebar()}${S.view === 'waiting' ? waitingView() : S.view === 'project' ? projectView() : S.view === 'ideas' ? ideasView() : dashboard()}</div>`;
  $root().innerHTML = html + stepMenu() + modal() + toast() + `<div class="drop-hint">${t('addProject')}</div>`;
  S.pendingRender = false;
  const focus = document.getElementById('prompt-input') || document.getElementById('edit-input') || (S.ideaForm && document.getElementById('idea-title'));
  if (focus) { focus.focus(); const v = focus.value; focus.value = ''; focus.value = v; }
  render.last = `${S.view}:${S.projectId}:${S.idea}`;
  const next = document.querySelector('.content.scroll');
  if (next && sameView) next.scrollTop = top;
}

async function loadAll() {
  [S.projects] = await Promise.all([pt.projects(), loadIdeas()]);
  if (!S.projects.length && S.view !== 'welcome' && S.view !== 'ideas') S.view = 'welcome';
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

// ---------------------------------------------------------------- editing

function stepOf(p, id) { return p && p.ok ? p.phases.flatMap(ph => ph.steps).find(x => x.id === id) : null; }
function replaceProject(fresh) {
  const i = S.projects.findIndex(x => x.id === fresh.id);
  if (i >= 0) S.projects[i] = fresh;
}

let toastTimer = null;
function showToast(tt, ms = 6000) {
  S.toast = tt;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { S.toast = null; renderSoon(); }, ms);
}

// Sends one edit to the main process. The edit names the plan version on screen (hash):
// if the file changed meanwhile, nothing is written and we show the latest version instead.
async function doEdit(projectId, op, args, label) {
  const p = project(projectId);
  if (!p || !p.ok) return null;
  const res = await pt.edit(projectId, op, args, p.hash);
  if (res.project) replaceProject(res.project);
  if (res.conflict) {
    showToast({ text: t('conflict'), conflict: true, retry: () => doEdit(projectId, op, args, label) }, 12000);
  } else if (res.error) {
    showToast({ text: `${t('editError')}: ${res.message || res.error}`, error: true });
  } else if (!res.unchanged) {
    S.undo.push({ projectId, before: res.before, hash: res.project.hash, label });
    if (S.undo.length > 50) S.undo.shift();
    showToast({ text: typeof label === 'function' ? label(res) : label, undo: true });
  }
  render();
  return res;
}

async function undoLast() {
  const u = S.undo.pop();
  if (!u) { showToast({ text: t('nothingToUndo') }, 2500); render(); return; }
  const res = await pt.restore(u.projectId, u.before, u.hash);
  if (res.project) replaceProject(res.project);
  showToast(res.conflict ? { text: t('conflictUndo'), conflict: true } : { text: t('undone') }, res.conflict ? 8000 : 2500);
  render();
}

// Status change; "waiting" and "dropped" ask for a reason first (it becomes a note).
function setStatus(stepId, status) {
  const p = project(S.projectId), s = stepOf(p, stepId);
  if (!s) return;
  S.menu = null;
  if ((status === 'waiting' || status === 'dropped') && s.status !== status) {
    S.modal = { kind: 'prompt', op: 'status', status, step: s.id, stepText: s.text, title: t(status === 'waiting' ? 'waitingPrompt' : 'droppedPrompt') };
    render();
    return;
  }
  doEdit(p.id, 'setStatus', { step: s.id, status }, t('tStatus', s.id, statusLabel(status)));
}

function openMenu(stepId, x, y) {
  S.menu = { step: stepId, x, y, sub: null };
  S.stepId = stepId;
  render();
}

function currentPhaseNumber(p) {
  const s = stepOf(p, S.stepId);
  if (s) return s.phase;
  const cur = p.summary.currentPhase;
  return cur ? cur.number : (p.phases[p.phases.length - 1] || {}).number;
}

function startAdd(phase) {
  const p = project(S.projectId);
  if (!p || !p.ok || phase === undefined) return;
  (S.open[p.id] = S.open[p.id] || {})[phase] = true;
  S.editing = { kind: 'add', phase: +phase };
  S.menu = null;
  render();
}

// Enter in an inline field.
async function commitInput(el) {
  const kind = el.dataset.commit, value = el.value.trim();
  const p = project(S.projectId);
  if (kind === 'answer') {
    if (!value) return;
    const pid = el.dataset.project, step = el.dataset.step;
    return doEdit(pid, 'answer', { step, text: value, prefix: t('answerPrefix') }, t('tAnswer', step));
  }
  if (kind === 'prompt') return onAction('prompt-ok');
  if (!p) return;
  if (kind === 'text') {
    const id = S.editing.step;
    S.editing = null;
    if (!value) return render();
    return doEdit(p.id, 'setText', { step: id, text: value }, t('tEdited', id));
  }
  if (kind === 'add') {
    if (!value) { S.editing = null; return render(); }
    const res = await doEdit(p.id, 'addStep', { phase: S.editing.phase, text: value }, r => t('tAdded', r.id));
    if (res && res.id) S.stepId = res.id;
    render(); // keeps the field open for the next step
    return;
  }
  if (kind === 'phase') {
    S.editing = null;
    if (!value) return render();
    const res = await doEdit(p.id, 'addPhase', { title: value }, r => t('tPhase', r.number));
    if (res && res.number !== undefined) startAdd(res.number);
  }
}

async function onAction(act, el) {
  const [name, arg] = act.split(/:(.*)/s);
  const p = project(S.projectId);
  if (name !== 'menu-move' && name !== 'menu-back' && name !== 'status-menu') S.menu = name === 'set-status' || name === 'move' ? S.menu : null;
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
    case 'step': S.stepId = S.stepId === arg ? null : arg; S.editing = null; render(); break;
    case 'close-detail': S.stepId = null; render(); break;
    case 'open-file': pt.openFile(S.projectId); break;
    case 'show-in-folder': pt.showInFolder(S.projectId); break;
    case 'remove': {
      // Only takes the plan off PlanTable's list; the file and the repo stay. Ask first anyway.
      const target = project(arg);
      if (target) { S.modal = { kind: 'confirm-remove', id: target.id, name: target.project, file: target.file }; render(); }
      break;
    }
    case 'ideas': await saveIdeaPanel(); S.view = 'ideas'; S.idea = null; S.settingsOpen = false; render(); break;
    case 'idea': await saveIdeaPanel(); S.view = 'ideas'; S.idea = +arg; S.ideaForm = false; S.settingsOpen = false; render(); break;
    case 'new-idea': await saveIdeaPanel(); S.view = 'ideas'; S.idea = null; S.ideaForm = true; S.settingsOpen = false; render(); break;
    case 'idea-save': await saveNewIdea(); break;
    case 'idea-cancel': S.ideaForm = false; render(); break;
    case 'idea-delete': {
      const i = S.ideas.ideas.find(x => x.index === +arg);
      if (i) { S.modal = { kind: 'confirm-idea', index: i.index, title: i.title }; render(); }
      break;
    }
    case 'idea-delete-ok': {
      const m = S.modal;
      S.modal = null;
      const res = await ideaEdit('remove', { index: m.index }, t('ideaDeleted', m.title));
      if (!res.error && !res.conflict) S.idea = null;
      render(); break;
    }
    case 'idea-start': {
      await saveIdeaPanel();
      const res = await pt.startIdea(+arg, S.ideas.hash);
      if (!res) break;
      if (res.ideas) S.ideas = res.ideas;
      if (res.conflict) { showToast({ text: t('ideaConflict'), conflict: true }, 8000); render(); break; }
      if (res.error) { showToast({ text: res.error === 'exists' ? t('errorExistsFolder') : `${t('editError')}: ${res.message || res.error}`, error: true }, 9000); render(); break; }
      S.idea = null;
      await loadAll();
      showToast({ text: t('ideaStarted') });
      go('project:' + res.id); break;
    }
    case 'remove-ok': {
      const id = S.modal.id;
      S.modal = null;
      await pt.removeProject(id);
      if (S.projectId === id) { S.projectId = null; S.stepId = null; S.view = 'dashboard'; }
      await loadAll();
      render(); break;
    }

    // editing
    case 'status-menu': {
      const r = el.getBoundingClientRect();
      openMenu(arg, r.left, r.bottom + 4); break;
    }
    case 'menu-here': {
      const r = el.getBoundingClientRect();
      openMenu(arg, r.right - 270, r.bottom + 4); break;
    }
    case 'menu-move': S.menu.sub = 'move'; render(); break;
    case 'menu-back': S.menu.sub = null; render(); break;
    case 'set-status': setStatus((S.menu && S.menu.step) || S.stepId, arg); break;
    case 'move': {
      const from = S.menu.step;
      S.menu = null;
      const res = await doEdit(p.id, 'moveStep', { step: from, phase: +arg }, r => t('tMoved', from, r.id));
      if (res && res.id) { S.stepId = res.id; (S.open[p.id] = S.open[p.id] || {})[arg] = true; render(); }
      break;
    }
    case 'edit-text': S.editing = { kind: 'text', step: arg }; S.stepId = arg; render(); break;
    case 'add-step': startAdd(+arg); break;
    case 'add-step-current': startAdd(currentPhaseNumber(p)); break;
    case 'add-phase': S.editing = { kind: 'phase' }; render(); break;
    case 'note-prompt': {
      const s = stepOf(p, arg);
      S.modal = { kind: 'prompt', op: 'note', step: s.id, stepText: s.text, title: t('notePrompt') };
      render(); break;
    }
    case 'add-note': {
      const box = document.getElementById('note-input');
      const v = box && box.value.trim();
      if (v) await doEdit(p.id, 'addNote', { step: arg, note: v }, t('tNote', arg));
      break;
    }
    case 'delete': {
      const s = stepOf(p, arg);
      S.modal = { kind: 'confirm-delete', step: s.id, stepText: s.text };
      render(); break;
    }
    case 'delete-ok': {
      const id = S.modal.step;
      S.modal = null;
      if (S.stepId === id) S.stepId = null;
      await doEdit(p.id, 'removeStep', { step: id }, t('tDeleted', id));
      break;
    }
    case 'drop-instead': {
      const s = stepOf(p, S.modal.step);
      S.modal = { kind: 'prompt', op: 'status', status: 'dropped', step: s.id, stepText: s.text, title: t('droppedPrompt') };
      render(); break;
    }
    case 'prompt-ok': {
      const m = S.modal;
      const v = (document.getElementById('prompt-input') || {}).value || '';
      S.modal = null;
      if (m.op === 'note') {
        if (v.trim()) await doEdit(p.id, 'addNote', { step: m.step, note: v }, t('tNote', m.step));
        else render();
      } else {
        await doEdit(p.id, 'setStatusWithNote', { step: m.step, status: m.status, note: v }, t('tStatus', m.step, statusLabel(m.status)));
      }
      break;
    }
    case 'answer': {
      const [pid, step] = arg.split('|');
      const input = document.querySelector(`input[data-commit="answer"][data-project="${pid}"][data-step="${CSS.escape(step)}"]`);
      if (input && input.value.trim()) await doEdit(pid, 'answer', { step, text: input.value.trim(), prefix: t('answerPrefix') }, t('tAnswer', step));
      break;
    }
    case 'undo': await undoLast(); break;
    case 'retry': { const r = S.toast && S.toast.retry; S.toast = null; if (r) await r(); break; }

    // add-project modal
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
    default: render();
  }
}

function keepModalInputs() {
  const m = S.modal;
  if (!m || m.kind !== 'template') return;
  const v = id => document.getElementById(id);
  if (v('tpl-name')) { m.name = v('tpl-name').value; m.relPath = v('tpl-path').value; m.addRules = v('tpl-rules').checked; }
}

// Re-render unless the user is typing; then wait until they leave the field.
function typing() {
  const a = document.activeElement;
  return a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA') && a.type !== 'checkbox';
}
function renderSoon() {
  if (typing() || S.modal) S.pendingRender = true; else render();
}

// ---------------------------------------------------------------- events

document.addEventListener('click', e => {
  if (e.target.closest('input, select, label, textarea')) return;
  const el = e.target.closest('[data-act], [data-go]');
  if (!el) {
    let changed = false;
    if (S.settingsOpen && !e.target.closest('.popover')) { S.settingsOpen = false; changed = true; }
    if (S.menu && !e.target.closest('.step-menu')) { S.menu = null; changed = true; }
    if (changed) render();
    return;
  }
  if (el.dataset.act) onAction(el.dataset.act, el);
  else go(el.dataset.go, el.dataset.step);
});

document.addEventListener('dblclick', e => {
  const row = e.target.closest('[data-ctx]');
  const d = e.target.closest('[data-dbl]');
  if (d) onAction(d.dataset.dbl);
  else if (row && !e.target.closest('.status-hit')) onAction('edit-text:' + row.dataset.ctx);
});

document.addEventListener('contextmenu', e => {
  const row = e.target.closest('[data-ctx]');
  if (!row) return;
  e.preventDefault();
  openMenu(row.dataset.ctx, e.clientX, e.clientY);
});

document.addEventListener('focusout', () => setTimeout(() => { if (S.pendingRender && !typing()) render(); }, 0));

document.addEventListener('change', async e => {
  if (e.target.id === 'idea-edit-title' || e.target.id === 'idea-edit-desc') { await saveIdeaPanel(); return; }
  const k = e.target.dataset && e.target.dataset.setting;
  if (!k) return;
  S.settings = await pt.setSetting(k, e.target.value);
  if (k === 'lang') applyLang();
  render();
});

document.addEventListener('keydown', e => {
  const el = e.target;
  // Inline fields
  if (el.dataset && el.dataset.commit) {
    if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); commitInput(el); }
    else if (e.key === 'Escape') { e.preventDefault(); if (el.dataset.commit === 'prompt') S.modal = null; else S.editing = null; render(); }
    return;
  }
  if (el.id === 'idea-title' || el.id === 'idea-desc') {
    if (e.key === 'Escape') { e.preventDefault(); S.ideaForm = false; render(); }
    else if (e.key === 'Enter' && !e.isComposing && (el.id === 'idea-title' || e.metaKey || e.ctrlKey)) { e.preventDefault(); saveNewIdea(); }
    return;
  }
  if (el.id === 'idea-edit-title' || el.id === 'idea-edit-desc') {
    if (e.key === 'Enter' && !e.isComposing && (el.id === 'idea-edit-title' || e.metaKey || e.ctrlKey)) { e.preventDefault(); el.blur(); }
    else if (e.key === 'Escape') { e.preventDefault(); el.blur(); }
    return;
  }
  if (el.id === 'note-input') {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); onAction('add-note:' + S.stepId); }
    return;
  }
  if (typing()) return;
  if (e.key === 'Escape') {
    if (S.view === 'ideas' && !S.menu && !S.modal && !S.settingsOpen && (S.idea !== null || S.ideaForm)) { S.idea = null; S.ideaForm = false; render(); return; }
    if (S.menu) S.menu = null; else if (S.modal) S.modal = null; else if (S.settingsOpen) S.settingsOpen = false;
    else if (S.editing) S.editing = null; else if (S.stepId) S.stepId = null; else return;
    render();
    return;
  }
  if (S.modal || S.view !== 'project' || e.metaKey || e.ctrlKey || e.altKey) return;
  const p = project(S.projectId);
  if (!p || !p.ok) return;
  const steps = p.phases.filter(ph => isOpen(p, ph)).flatMap(ph => ph.steps);
  const menuStep = S.menu && !S.menu.sub ? S.menu.step : null;
  const sel = menuStep || S.stepId;
  if (/^[1-5]$/.test(e.key) && sel) { e.preventDefault(); S.stepId = sel; setStatus(sel, STATUS_KEYS[+e.key - 1]); return; }
  if (e.key === 'Enter' && sel) { e.preventDefault(); S.menu = null; onAction('edit-text:' + sel); return; }
  if ((e.key === 'n' || e.key === 'N') && !S.menu) { e.preventDefault(); startAdd(currentPhaseNumber(p)); return; }
  if ((e.key === 'Backspace' || e.key === 'Delete') && sel) { e.preventDefault(); S.menu = null; onAction('delete:' + sel); return; }
  if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && steps.length && !S.menu) {
    e.preventDefault();
    const i = steps.findIndex(x => x.id === S.stepId);
    const j = i < 0 ? 0 : Math.max(0, Math.min(steps.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)));
    S.stepId = steps[j].id;
    render();
    const row = document.querySelector('.step.sel');
    if (row) row.scrollIntoView({ block: 'nearest' });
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
    if (fresh) replaceProject(fresh);
  }
  renderSoon();
  console.debug('reloaded', ids.join(','), S.projects.map(p => p.ok && p.summary.next && p.summary.next.id).join(','));
});
pt.onIdeasChanged(async () => { await loadIdeas(); renderSoon(); });
pt.onTheme(tm => { S.systemTheme = tm; render(); });
pt.onRefresh(() => onAction('refresh'));
// A plan was registered or removed from outside (CLI, MCP server).
pt.onRegistryChanged(async () => { await loadAll(); renderSoon(); });
// ⌘Z: inside a text field it undoes typing; elsewhere it undoes the last plan edit.
pt.onUndo(() => { if (typing()) document.execCommand('undo'); else undoLast(); });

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
  if (view === 'ideas') { S.view = 'ideas'; if (q.get('idea')) S.idea = +q.get('idea') - 1; }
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
