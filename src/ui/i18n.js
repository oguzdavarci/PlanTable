// UI strings. Add a language by adding a table with the same keys.
const STRINGS = {
  tr: {
    dashboard: 'Pano', waiting: 'Senden bekleyenler', projects: 'Projeler', addProject: 'Proje ekle', settings: 'Ayarlar',
    refresh: 'Yenile', toLight: 'Açık temaya geç', toDark: 'Koyu temaya geç',
    projectsTitle: 'Projeler', nProjects: n => `${n} proje`, doneToday: n => `bugün ${n} adım bitti`,
    nWaitingLink: n => `${n} adım seni bekliyor →`, nothingWaiting: 'seni bekleyen adım yok',
    fActive: 'Aktif', fPaused: 'Duraklatıldı', fDone: 'Bitti', fAll: 'Hepsi',
    pausedAndDone: 'Duraklatıldı ve bitti', nWaiting: n => `${n} bekliyor`, now: 'Şu an', allDone: 'Bütün adımlar tamam',
    changed: 'değişti', missing: 'Plan dosyası bulunamadı', remove: 'Listeden kaldır', noSteps: 'Henüz adım yok',
    active: 'Aktif', paused: 'Duraklatıldı', done: 'Bitti',
    phase: 'Faz', goal: 'Hedef', doneWhen: 'Bitti sayılır:', openFile: 'Dosyayı aç', showInFolder: 'Klasörde göster',
    watching: 'Dosya izleniyor', issues: n => `${n} uyarı`,
    cDone: n => `${n} bitti`, cDoing: n => `${n} sürüyor`, cWaiting: n => `${n} bekliyor`, cTodo: n => `${n} yapılacak`, cDropped: n => `${n} vazgeçildi`,
    sTodo: 'Yapılacak', sDoing: 'Sürüyor', sDone: 'Bitti', sWaiting: 'Seni bekliyor', sDropped: 'Vazgeçildi',
    status: 'Durum', notes: 'Notlar', subtasks: 'Alt görevler', noNotes: 'Not yok', openInEditor: 'Editörde aç',
    editHint: 'Düzenleme Faz 3\'te gelecek. Şimdilik dosyadan ya da yapay zekayla değiştir.',
    waitingTitle: n => `${n} adım seni bekliyor`, waitingNone: 'Seni bekleyen adım yok',
    waitingHelp: 'Yapay zeka bu adımlarda durdu. Cevabını sohbette ver ya da adımın altına not olarak yaz.',
    openInProject: 'Projede aç', oldestFirst: 'Eskiden yeniye',
    welcomeTitle: 'Yol haritaların tek yerde',
    welcomeText: 'Plan, her projenin kendi reposunda duran bir markdown dosyasıdır.<br>PlanTable onu okur ve gösterir. Yapay zeka aynı dosyayı yazar, ekran anında güncellenir.',
    chooseFolder: 'Proje klasörü seç', openExample: 'Örnek projeyi aç', orDrop: 'ya da bir klasörü pencereye sürükle', planFormat: 'Plan biçimi',
    noPlanTitle: 'Bu klasörde yol haritası bulunamadı', createFromTemplate: 'Şablonla oluştur',
    templateHelp: 'Faz 0 · Hazırlık ile başlayan boş yol haritası', pickExisting: 'Var olan bir dosyayı seç',
    pickExistingHelp: 'Plan başka bir yerde ya da başka bir adla duruyorsa', addRules: 'CLAUDE.md / AGENTS.md\'ye yapay zeka kurallarını ekle',
    filesNote: 'Dosyalar repoda oluşturulur; commit sende.', cancel: 'Vazgeç', createAndAdd: 'Oluştur ve ekle',
    manyPlansTitle: 'Bu klasörde birden fazla plan var', choose: 'Seç',
    theme: 'Tema', themeSystem: 'Sistem', themeLight: 'Kağıt (açık)', themeDark: 'Fosfor (koyu)', language: 'Dil', langAuto: 'Sistem',
    errorExists: 'Bu adda bir dosya zaten var.',
    ago: { now: 'şimdi' },
  },
  en: {
    dashboard: 'Dashboard', waiting: 'Waiting for you', projects: 'Projects', addProject: 'Add project', settings: 'Settings',
    refresh: 'Refresh', toLight: 'Switch to light theme', toDark: 'Switch to dark theme',
    projectsTitle: 'Projects', nProjects: n => `${n} project${n === 1 ? '' : 's'}`, doneToday: n => `${n} step${n === 1 ? '' : 's'} done today`,
    nWaitingLink: n => `${n} step${n === 1 ? '' : 's'} waiting for you →`, nothingWaiting: 'nothing waiting for you',
    fActive: 'Active', fPaused: 'Paused', fDone: 'Done', fAll: 'All',
    pausedAndDone: 'Paused and done', nWaiting: n => `${n} waiting`, now: 'Now', allDone: 'All steps done',
    changed: 'changed', missing: 'Plan file not found', remove: 'Remove from list', noSteps: 'No steps yet',
    active: 'Active', paused: 'Paused', done: 'Done',
    phase: 'Phase', goal: 'Goal', doneWhen: 'Done when:', openFile: 'Open file', showInFolder: 'Show in folder',
    watching: 'Watching file', issues: n => `${n} warning${n === 1 ? '' : 's'}`,
    cDone: n => `${n} done`, cDoing: n => `${n} in progress`, cWaiting: n => `${n} waiting`, cTodo: n => `${n} to do`, cDropped: n => `${n} dropped`,
    sTodo: 'To do', sDoing: 'In progress', sDone: 'Done', sWaiting: 'Waiting for you', sDropped: 'Dropped',
    status: 'Status', notes: 'Notes', subtasks: 'Subtasks', noNotes: 'No notes', openInEditor: 'Open in editor',
    editHint: 'Editing arrives in phase 3. For now, change the file or ask your AI agent.',
    waitingTitle: n => `${n} step${n === 1 ? '' : 's'} waiting for you`, waitingNone: 'Nothing is waiting for you',
    waitingHelp: 'Your AI agent stopped at these steps. Answer in chat, or write your answer as a note under the step.',
    openInProject: 'Open in project', oldestFirst: 'Oldest first',
    welcomeTitle: 'All your roadmaps in one place',
    welcomeText: 'A plan is a markdown file that lives in each project\'s own repo.<br>PlanTable reads and shows it. Your AI agent writes the same file and the screen updates right away.',
    chooseFolder: 'Choose project folder', openExample: 'Open the example', orDrop: 'or drop a folder on this window', planFormat: 'Plan format',
    noPlanTitle: 'No roadmap found in this folder', createFromTemplate: 'Create from template',
    templateHelp: 'An empty roadmap starting with Phase 0 · Preparation', pickExisting: 'Pick an existing file',
    pickExistingHelp: 'If the plan lives elsewhere or has another name', addRules: 'Add AI rules to CLAUDE.md / AGENTS.md',
    filesNote: 'Files are created in the repo; committing is up to you.', cancel: 'Cancel', createAndAdd: 'Create and add',
    manyPlansTitle: 'This folder has more than one plan', choose: 'Choose',
    theme: 'Theme', themeSystem: 'System', themeLight: 'Paper (light)', themeDark: 'Phosphor (dark)', language: 'Language', langAuto: 'System',
    errorExists: 'A file with this name already exists.',
    ago: { now: 'just now' },
  },
};

let LANG = 'tr';
function setLang(l) { LANG = STRINGS[l] ? l : 'en'; document.documentElement.lang = LANG; }
function t(key, ...args) {
  const v = (STRINGS[LANG] && STRINGS[LANG][key]) ?? STRINGS.en[key] ?? key;
  return typeof v === 'function' ? v(...args) : v;
}
function ago(ms) {
  const s = Math.round((Date.now() - ms) / 1000);
  if (s < 45) return t('ago').now;
  const rtf = new Intl.RelativeTimeFormat(LANG, { numeric: 'auto' });
  for (const [unit, sec] of [['year', 31536000], ['month', 2592000], ['week', 604800], ['day', 86400], ['hour', 3600], ['minute', 60]]) {
    if (s >= sec) return rtf.format(-Math.floor(s / sec), unit);
  }
  return rtf.format(-s, 'second');
}
