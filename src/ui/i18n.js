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
    waitingHelp: 'Yapay zeka bu adımlarda durdu. Cevabını buraya yaz: adımın altına not olarak eklenir, adım Yapılacak\'a döner; yapay zeka sonraki oturumda okur.',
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
    removeTitle: n => `${n} listeden kaldırılsın mı?`, removeHelp: 'Proje sadece PlanTable\'ın listesinden çıkar. Plan dosyası ve repodaki hiçbir şey silinmez; istediğin zaman yeniden ekleyebilirsin.',
    ago: { now: 'şimdi' },
    addStep: 'Adım ekle', addPhase: 'Faz ekle', stepPlaceholder: 'Adım metni · Enter ekler, Esc kapatır', phasePlaceholder: 'Faz adı · Enter ekler, Esc kapatır',
    editText: 'Metni düzenle', addNote: 'Not ekle', moveTo: 'Başka faza taşı', del: 'Sil', back: 'Geri',
    delTitle: id => `${id} silinsin mi?`, delHelp: 'Silmek adımı ve notlarını dosyadan çıkarır. "Vazgeçildi" yapmak geçmişi korur.', markDropped: 'Vazgeçildi yap',
    dateAdded: 'tarih eklenir', waitingPrompt: 'Ne bekleniyor? (karar, test, onay)', droppedPrompt: 'Neden vazgeçildi? (isteğe bağlı)', notePrompt: 'Not',
    notePh: 'Not yaz · ⌘↵ ekler', save: 'Kaydet', answerPh: 'Cevabını yaz', addAnswer: 'Cevabı ekle', answerHint: 'not olarak eklenir, adım Yapılacak olur', answerPrefix: 'Cevap',
    tStatus: (id, st) => `${id}: ${st}`, tAdded: id => `${id} eklendi`, tEdited: id => `${id} düzenlendi`, tDeleted: id => `${id} silindi`,
    tMoved: (a, b) => `${a} → ${b} taşındı`, tNote: id => `${id}: not eklendi`, tPhase: n => `Faz ${n} eklendi`, tAnswer: id => `${id} cevaplandı`,
    undo: 'Geri al', undone: 'Geri alındı', nothingToUndo: 'Geri alınacak değişiklik yok', retry: 'Tekrar dene',
    conflict: 'Dosya bu arada değişti (muhtemelen yapay zeka yazdı). Son hâli yüklendi, değişikliğin uygulanmadı.',
    conflictUndo: 'Dosya bu arada değiştiği için geri alınamadı.', editError: 'Değişiklik yapılamadı',
    keysHint: '1–5 durum · Enter düzenle · N yeni adım · Sil · ⌘Z geri al',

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
    waitingHelp: 'Your AI agent stopped at these steps. Write your answer here: it is added as a note under the step, the step goes back to To do, and your agent reads it next session.',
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
    removeTitle: n => `Remove ${n} from the list?`, removeHelp: 'This only takes the project off PlanTable\'s list. The plan file and the repo are not touched; you can add it back any time.',
    ago: { now: 'just now' },
    addStep: 'Add step', addPhase: 'Add phase', stepPlaceholder: 'Step text · Enter adds, Esc closes', phasePlaceholder: 'Phase name · Enter adds, Esc closes',
    editText: 'Edit text', addNote: 'Add note', moveTo: 'Move to phase', del: 'Delete', back: 'Back',
    delTitle: id => `Delete ${id}?`, delHelp: 'Deleting removes the step and its notes from the file. Marking it dropped keeps the history.', markDropped: 'Mark dropped',
    dateAdded: 'adds the date', waitingPrompt: 'What is it waiting for? (decision, test, approval)', droppedPrompt: 'Why was it dropped? (optional)', notePrompt: 'Note',
    notePh: 'Write a note · ⌘↵ adds', save: 'Save', answerPh: 'Write your answer', addAnswer: 'Add answer', answerHint: 'added as a note, the step goes back to To do', answerPrefix: 'Answer',
    tStatus: (id, st) => `${id}: ${st}`, tAdded: id => `${id} added`, tEdited: id => `${id} edited`, tDeleted: id => `${id} deleted`,
    tMoved: (a, b) => `${a} moved to ${b}`, tNote: id => `${id}: note added`, tPhase: n => `Phase ${n} added`, tAnswer: id => `${id} answered`,
    undo: 'Undo', undone: 'Undone', nothingToUndo: 'Nothing to undo', retry: 'Try again',
    conflict: 'The file changed meanwhile (probably your AI agent). Loaded the latest version; your change was not applied.',
    conflictUndo: 'Could not undo: the file changed meanwhile.', editError: 'Could not make the change',
    keysHint: '1–5 status · Enter edit · N new step · Delete · ⌘Z undo',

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
