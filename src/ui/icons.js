// Icons, status boxes, logo and the sidebar meter. Copied from design/shared/components.js; keep them in sync.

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

