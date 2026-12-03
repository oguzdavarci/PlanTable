// A new plan from a template, and the short rules an AI agent needs to keep a plan in this format.
// Used by the app ("create from template"), `plantable init` and `plantable rules`.

const fs = require('fs');
const path = require('path');

const FORMAT_URL = 'https://github.com/oguzdavarci/PlanTable/blob/main/docs/PLAN-FORMAT.md';

function planTemplate(name, mainIdea) {
  const idea = String(mainIdea || '').trim().replace(/\r\n?/g, '\n') || '(projenin ana fikri)';
  return `---
project: ${name}
status: active
---

# ${name} · Yol Haritası

**Ana ilke:** ${idea}

## Faz 0 · Hazırlık

**Hedef:** Kod yazmadan önce kararların verilmiş olması.

- [ ] 0.1 İsterler ve yol haritası
- [ ] 0.2 Kararlar dokümanı
- [ ] 0.3 Tasarım
- [ ] 0.4 Repo ve proje iskeleti

**Bitti sayılır:** Kararlar cevaplı, boş proje çalışıyor.

## Faz 1 · İlk sürüm

- [ ] 1.1 (ilk adım)
`;
}

/** Rules for CLAUDE.md / AGENTS.md. `planPath` is the plan's path relative to the repo root. */
function aiRules(planPath = 'docs/ROADMAP.md') {
  return `## Yol haritası (PlanTable biçimi)
- Plan: \`${planPath}\`. Biçim: ${FORMAT_URL}
- Bir adıma başlarken işaretini \`[/]\` yap. Bitince \`[x]\` yap ve sonuna \`(GG.AA.YYYY)\` ekle.
- Kullanıcının kararına, testine ya da onayına ihtiyaç varsa \`[?]\` yap ve soruyu alt maddeye yaz.
- Yeni adım eklerken fazın son numarasından devam et. Eski numaraları değiştirme.
- Vazgeçilen adımı silme, \`[-]\` yap ve sebebini alt maddeye yaz.
- PlanTable araçları (MCP: \`plantable\`, CLI: \`plantable\`) varsa dosyayı elle değil onlarla güncelle.
`;
}

const RULES_MARK = 'PlanTable biçimi';

/**
 * Creates <folder>/<relPath> from the template and, if asked, appends the AI rules to CLAUDE.md
 * (or AGENTS.md if that is the one the repo has). Never overwrites an existing plan. Returns the plan's path.
 */
function createPlan({ folder, name, relPath = 'docs/ROADMAP.md', addRules = false, mainIdea }) {
  folder = path.resolve(folder);
  const file = path.resolve(folder, relPath);
  if (!file.startsWith(folder + path.sep)) throw Object.assign(new Error('Plan must be inside the project folder'), { code: 'outside' });
  if (fs.existsSync(file)) throw Object.assign(new Error(`${file} already exists`), { code: 'exists' });
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, planTemplate(name || path.basename(folder), mainIdea), { flag: 'wx' });
  if (addRules) {
    const target = ['CLAUDE.md', 'AGENTS.md'].map(n => path.join(folder, n)).find(f => fs.existsSync(f)) || path.join(folder, 'CLAUDE.md');
    const current = fs.existsSync(target) ? fs.readFileSync(target, 'utf8') : '';
    if (!current.includes(RULES_MARK)) {
      const sep = !current ? '' : current.endsWith('\n\n') ? '' : current.endsWith('\n') ? '\n' : '\n\n';
      fs.writeFileSync(target, current + sep + aiRules(path.relative(folder, file).split(path.sep).join('/')));
    }
  }
  return file;
}

module.exports = { planTemplate, aiRules, createPlan, FORMAT_URL };
