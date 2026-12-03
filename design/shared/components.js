// PlanTable design: parts repeated across screens, as custom tags.
//   <pt-ikon ad="search"></pt-ikon>           line icon; size and color come from the outer element
//   <pt-durum d="done"></pt-durum>             step status icon: todo | doing | done | waiting | dropped
//   <pt-sidebar aktif="dashboard"></pt-sidebar> left sidebar; aktif: dashboard | waiting | ideas | <project id> | <idea id>
// Colors only via var(--...), so parts follow the theme.

const ICONS = {
  grid: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
  inbox: '<path d="M4 13.5V18a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4.5"/><path d="M4 13.5l2.4-7.2A2 2 0 0 1 8.3 5h7.4a2 2 0 0 1 1.9 1.3l2.4 7.2"/><path d="M4 13.5h4.5l1 2h5l1-2H20"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/>',
  folder: '<path d="M4 7a2 2 0 0 1 2-2h3.5l2 2H18a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/>',
  file: '<path d="M14 3.5H7a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8.5z"/><path d="M14 3.5v5h5"/>',
  external: '<path d="M14 4h6v6"/><path d="M20 4l-9 9"/><path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/>',
  chevronRight: '<path d="M9 6l6 6-6 6"/>',
  chevronDown: '<path d="M6 9l6 6 6-6"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  note: '<path d="M5 5h14v10l-4 4H5z"/><path d="M15 19v-4h4"/><path d="M8.5 9h7M8.5 12h4"/>',
  target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="0.6"/>',
  flag: '<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/>',
  sparkle: '<path d="M12 3.5l1.9 5.2 5.1 1.8-5.1 1.9L12 17.6l-1.9-5.2L5 10.5l5.1-1.8z"/><path d="M18.5 16l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/>',
  refresh: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M19.5 4.5v4h-4"/>',
  edit: '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
  trash: '<path d="M5 7h14"/><path d="M10 11v6M14 11v6"/><path d="M6.5 7l.8 11.2A2 2 0 0 0 9.3 20h5.4a2 2 0 0 0 2-1.8L17.5 7"/><path d="M9.5 7V5a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v2"/>',
  clock: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l2.5 1.5"/>',
  terminal: '<rect x="3.5" y="5" width="17" height="14" rx="2"/><path d="M7.5 10l2.5 2-2.5 2M12.5 14.5h4"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  dots: '<circle cx="6" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="18" cy="12" r="1"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
  moon: '<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z"/>',
  bulb: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3z"/>',
  rocket: '<path d="M12 15l-3-3c1.5-4.5 4.5-7.5 10-8-.5 5.5-3.5 8.5-8 10z"/><path d="M9 12H5l2-3h4M12 15v4l3-2v-4"/><path d="M6.5 17.5L4 20"/>',
  sidebar: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M9.5 4.5v15"/>',
};

customElements.define('pt-ikon', class extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `<svg viewBox="0 0 24 24">${ICONS[this.getAttribute('ad')] || ''}</svg>`;
  }
});

// Status icons: retro checkboxes. Shape and color both carry meaning, so they read without color too.
const BOX = (c, fill) => `<rect x="1.75" y="1.75" width="12.5" height="12.5" rx="1.5" fill="${fill || 'var(--Surface)'}" stroke="${c}" stroke-width="1.5"/>`;
const STATUS = {
  todo: c => BOX(c),
  doing: c => BOX(c) + `<path d="M4 12V4h4.2z" fill="${c}"/><path d="M4 12h8V4z" fill="${c}" opacity=".35"/>`,
  done: c => BOX(c, c) + `<path d="M4.6 8.2l2.3 2.3 4.5-4.8" fill="none" stroke="var(--Surface)" stroke-width="2" stroke-linecap="square"/>`,
  waiting: c => BOX(c, c) + `<path d="M6.3 6.2c0-1 .8-1.6 1.7-1.6s1.7.6 1.7 1.5c0 1.2-1.6 1.3-1.6 2.6" fill="none" stroke="var(--Surface)" stroke-width="1.6" stroke-linecap="square"/><rect x="7.3" y="10.4" width="1.6" height="1.6" fill="var(--Surface)"/>`,
  dropped: c => BOX(c) + `<path d="M5 5l6 6M11 5l-6 6" stroke="${c}" stroke-width="1.6"/>`,
};
const STATUS_COLOR = { todo: 'var(--Todo)', doing: 'var(--Doing)', done: 'var(--Done)', waiting: 'var(--Waiting)', dropped: 'var(--Dropped)' };

customElements.define('pt-durum', class extends HTMLElement {
  connectedCallback() {
    const d = this.getAttribute('d') || 'todo';
    this.innerHTML = `<svg viewBox="0 0 16 16">${STATUS[d](STATUS_COLOR[d])}</svg>`;
  }
});

// Tiny 5-cell meter for the sidebar project list.
function meter(p) {
  const cells = [0, 1, 2, 3, 4].map(i => `<i style="flex:1;background:${p * 5 > i + 0.25 ? (p >= 1 ? 'var(--Done)' : 'var(--Doing)') : 'transparent'}"></i>`).join('');
  return `<span style="display:flex;gap:1px;width:22px;height:10px;padding:1px;border:1px solid var(--Ink);flex:none">${cells}</span>`;
}

// App logo: three ticked boxes on a tiny window.
const LOGO = `<span class="ctr" style="width:20px;height:20px;border:1.5px solid var(--Ink);background:var(--Surface);box-shadow:1.5px 1.5px 0 var(--Ink);flex:none">
  <svg viewBox="0 0 12 12" width="12" height="12"><rect x="1" y="1" width="3" height="3" fill="var(--Done)"/><rect x="1" y="4.5" width="3" height="3" fill="var(--Doing)"/><rect x="1" y="8" width="3" height="3" fill="var(--Waiting)"/><path d="M5.5 2.5h5.5M5.5 6h4M5.5 9.5h5" stroke="var(--Ink)" stroke-width="1.2"/></svg></span>`;

// Window title: pinstripes on both sides of the name, like an old Mac window.
function titleBar(extra = '') {
  return `<div class="row" style="height:52px;padding-left:72px;gap:8px;flex:none">
    <div class="stripes grow"></div>${LOGO}<span style="font-family:var(--Mono);font-weight:700;font-size:13px">PlanTable</span><div class="stripes grow"></div>${extra}</div>`;
}

// Refresh + theme toggle; the icon follows the current theme (sun in dark, moon in light).
customElements.define('pt-tools', class extends HTMLElement {
  connectedCallback() {
    const bg = getComputedStyle(document.documentElement).getPropertyValue('--Bg').trim();
    const dark = /^#([0-3])/.test(bg);
    this.style.cssText = 'display:inline-flex;gap:6px;flex:none';
    this.innerHTML = `
      <span class="btn icon" title="Yenile (⌘R)"><pt-ikon ad="refresh"></pt-ikon></span>
      <span class="btn icon" title="${dark ? 'Açık temaya geç' : 'Koyu temaya geç'}"><pt-ikon ad="${dark ? 'sun' : 'moon'}"></pt-ikon></span>`;
  }
});

// Ideas: projects I may start one day. Kept in one markdown file next to the project list.
const IDEAS = [
  { id: 'recipe-scaler', ad: 'Tarif ölçekleyici' },
  { id: 'habit-grid', ad: 'Alışkanlık ızgarası' },
  { id: 'plant-water', ad: 'Bitki sulama hatırlatıcı' },
  { id: 'board-game', ad: 'Kutu oyunu skor tutucu' },
];

const PROJECTS = [
  { id: 'plantable', ad: 'PlanTable', p: 0.27, w: 1 },
  { id: 'coffee-shop', ad: 'Coffee Shop', p: 0.42, w: 2 },
  { id: 'designtable', ad: 'DesignTable', p: 0.81, w: 0 },
  { id: 'recipe-box', ad: 'Recipe Box', p: 0.18, w: 0, paused: true },
  { id: 'portfolio', ad: 'Portfolio Site', p: 1, w: 0 },
];

customElements.define('pt-sidebar', class extends HTMLElement {
  connectedCallback() {
    const on = this.getAttribute('aktif') || '';
    const sel = id => on === id ? 'background:var(--Ink);color:var(--Bg)' : 'color:var(--Text)';
    const item = (id, icon, text, extra = '', target = id) => `
      <div class="row" ${target ? `data-hedef="${target}"` : ''} style="height:30px;gap:9px;padding:0 10px;border-radius:2px;font-weight:700;${sel(id)}">
        <pt-ikon ad="${icon}" style="width:16px;height:16px"></pt-ikon><span class="grow">${text}</span>${extra}
      </div>`;
    this.style.cssText = 'width:232px;flex:none;height:100%;background:var(--Sidebar);border-right:1.5px solid var(--Ink);display:flex;flex-direction:column;padding:0 0 12px';
    this.innerHTML = `
      <div style="padding:0 12px;border-bottom:1.5px solid var(--Ink);background:var(--Surface)">${titleBar()}</div>
      <div class="col" style="gap:2px;margin-top:12px;padding:0 10px">
        ${item('dashboard', 'grid', 'Pano', '<span class="mono" style="opacity:.6">5</span>')}
        ${item('waiting', 'inbox', 'Senden bekleyenler', '<span class="chip waiting" style="height:18px;padding:0 5px">3</span>')}
      </div>
      <div class="label" style="margin:22px 20px 6px">Projeler</div>
      <div class="col" style="gap:2px;padding:0 10px">
        ${PROJECTS.map(p => `
          <div class="row" data-hedef="project" style="height:30px;gap:9px;padding:0 10px;border-radius:2px;${sel(p.id)};${p.paused ? 'opacity:.55' : ''}">
            ${meter(p.p)}<span class="grow ellipsis" style="font-weight:${on === p.id ? 700 : 400}">${p.ad}</span>
            ${p.w ? `<span style="width:7px;height:7px;background:var(--Waiting);outline:1px solid var(--Ink)"></span>` : ''}
          </div>`).join('')}
      </div>
      <div class="row" style="margin:22px 20px 6px 20px;gap:6px">
        <span class="label grow">Fikirler</span>
        <span class="faint" title="Fikir ekle" data-hedef="ideas" style="display:inline-flex"><pt-ikon ad="plus" style="width:14px;height:14px"></pt-ikon></span>
      </div>
      <div class="col" style="gap:2px;padding:0 10px">
        ${IDEAS.slice(0, 3).map(i => `
          <div class="row" data-hedef="idea-detail" style="height:30px;gap:9px;padding:0 10px;border-radius:2px;${sel(i.id)}">
            <pt-ikon ad="bulb" style="width:15px;height:15px;${on === i.id ? '' : 'color:var(--Waiting)'}"></pt-ikon><span class="grow ellipsis" style="font-weight:${on === i.id ? 700 : 400}">${i.ad}</span>
          </div>`).join('')}
        <div class="row" data-hedef="ideas" style="height:28px;gap:9px;padding:0 10px;border-radius:2px;${on === 'ideas' ? sel('ideas') + ';font-weight:700' : 'color:var(--Muted)'}">
          <span style="width:15px"></span><span class="grow">Bütün fikirler</span><span class="mono" style="opacity:.6">${IDEAS.length}</span>
        </div>
      </div>
      <div class="grow"></div>
      <div class="col" style="gap:2px;padding:0 10px">
        ${item('add', 'plus', 'Proje ekle', '', 'new-plan')}
        ${item('settings', 'gear', 'Ayarlar', '<span class="kbd">⌘,</span>', '')}
      </div>`;
  }
});

// ---------------------------------------------------------------- project plan
// <pt-plan sel="2.1" hover="2.4" width="..."></pt-plan>  PlanTable's own roadmap as sample data.
const PLAN = [
  { n: 0, t: 'Hazırlık', steps: 6, done: 6 },
  { n: 1, t: 'Çekirdek (core/)', steps: 5, done: 5 },
  {
    n: 2, t: 'Pano (salt okunur)', open: true,
    goal: 'Tek pencerede bütün projelerin nerede olduğunu görmek.',
    doneWhen: 'Sabah uygulamayı açınca bütün projelerin durumu ve benden beklenenler görülüyor.',
    list: [
      ['2.1', 'doing', 'Proje listesi: dosya ya da klasör ekle/çıkar, uygulama ayarlarında saklanır', 2],
      ['2.2', 'todo', 'Pano: proje kartları (ilerleme, şu anki faz, sıradaki adım, bekleyen sayısı, son değişiklik)'],
      ['2.3', 'todo', 'Proje görünümü: fazlar, adımlar, durum ikonları; adım not paneli'],
      ['2.4', 'todo', '"Senden bekleyenler" listesi (bütün projelerdeki [?] adımlar)'],
      ['2.5', 'todo', 'Canlı yenileme: dosya değişince ekran güncellenir'],
      ['2.6', 'todo', 'Açık/koyu tema; --screenshot bayrağı'],
      ['2.7', 'waiting', 'Mevcut yol haritalarının yeni biçime dönüştürülmesi', 1],
    ],
  },
  { n: 3, t: 'Uygulamadan düzenleme', steps: 6, done: 0 },
  { n: 4, t: 'Yapay zeka bağlantısı', steps: 6, done: 0 },
  { n: 5, t: 'v1.0 yayın', steps: 5, done: 0 },
  { n: 6, t: 'Sonrası (isteğe bağlı)', steps: 6, done: 0, dropped: 0 },
];

customElements.define('pt-plan', class extends HTMLElement {
  connectedCallback() {
    const sel = this.getAttribute('sel'), hover = this.getAttribute('hover');
    const phaseRow = p => {
      const total = p.list ? p.list.length : p.steps;
      const done = p.list ? p.list.filter(s => s[1] === 'done').length : p.done;
      const state = done === total ? 'done' : (p.open || done) ? 'doing' : 'todo';
      return `
        <div class="row" style="height:38px;gap:10px;padding:0 12px;border-radius:2px${p.open ? '' : ';color:var(--Muted)'}">
          <pt-ikon ad="${p.open ? 'chevronDown' : 'chevronRight'}" style="width:14px;height:14px;color:var(--Faint)"></pt-ikon>
          <pt-durum d="${state}"></pt-durum>
          <span class="faint" style="width:38px">Faz ${p.n}</span>
          <span class="grow" style="font-weight:${p.open ? 650 : 550};color:var(--Text)${state === 'done' ? ';opacity:.6' : ''}">${p.t}</span>
          <div class="bar thin" style="width:90px"><i style="width:${(done / total) * 100}%"></i></div>
          <span class="mono faint" style="width:34px;text-align:right">${done}/${total}</span>
        </div>`;
    };
    const stepRow = ([id, d, text, notes]) => `
      <div class="step is-${d}${id === sel ? ' sel' : ''}${id === hover ? ' hover' : ''}" data-hedef="${id === sel ? 'status-menu' : 'step-detail'}">
        <pt-durum d="${d}"></pt-durum><span class="id mono">${id}</span><span class="txt">${text}</span>
        <span class="meta">${notes ? `<pt-ikon ad="note"></pt-ikon>${notes}` : ''}</span>
      </div>`;
    this.innerHTML = PLAN.map(p => p.open ? `
      <div class="col" style="margin:6px 0 10px">
        ${phaseRow(p)}
        <div class="col" style="margin-left:36px;gap:1px">
          <div class="row muted" style="gap:8px;padding:2px 12px 8px;font-size:12px"><pt-ikon ad="target" style="width:14px;height:14px"></pt-ikon>${p.goal}</div>
          ${p.list.map(stepRow).join('')}
          <div class="step faint"><pt-ikon ad="plus" style="width:16px;height:16px"></pt-ikon><span class="id"></span><span class="txt">Adım ekle <span class="kbd" style="margin-left:6px">N</span></span></div>
          <div class="row muted" style="gap:8px;padding:8px 12px 2px;font-size:12px"><pt-ikon ad="flag" style="width:14px;height:14px"></pt-ikon><span><b style="font-weight:600">Bitti sayılır:</b> ${p.doneWhen}</span></div>
        </div>
      </div>` : phaseRow(p)).join('');
  }
});
