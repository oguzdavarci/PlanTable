# PlanTable

Projelerin yol haritalarını (Faz → adım 1.1, 1.2 …) tek yerden takip eden sade masaüstü aracı.
Plan, her projenin kendi reposundaki markdown dosyasında durur; PlanTable onu okur, gösterir, düzenler.
Yapay zeka (Claude Code vb.) aynı dosyayı doğrudan ya da CLI/MCP üzerinden günceller. MIT lisanslı olacak.

Durum: **Faz 4 (yapay zeka bağlantısı) neredeyse tamam: CLI ve MCP sunucusu hazır.**

```bash
npm install
npm start        # uygulama
npm test         # çekirdek testleri
npm run icon     # build/icon.icns'i yeniden üretir
```

- [İsterler](docs/01-REQUIREMENTS.md)
- [Yol haritası](docs/02-ROADMAP.md)
- [Kararlar](docs/03-DECISIONS.md)
- [Plan biçimi](docs/PLAN-FORMAT.md)
- [Benzer araçlar](docs/04-SIMILAR-TOOLS.md)
- [Arayüz tasarımı](design/) (DesignTable projesi)

## Yapay zeka bağlantısı

Plan dosyası düz markdown olduğu için her yapay zeka onu doğrudan düzenleyebilir. PlanTable ayrıca bir CLI ve
bir MCP sunucusu verir: biçimi bozmadan, çakışma korumasıyla ve tek komutla adım işaretlemek için.
Uygulama açıksa her değişiklik ekrana anında yansır.

**Claude Code'a ekleme** (bir kez, bütün projelerde geçerli; PlanTable klasöründe çalıştır):

```bash
claude mcp add plantable --scope user -- node "$PWD/bin/plantable.js" mcp
```

Araçlar: `list_projects`, `next_step`, `get_plan`, `list_waiting`, `set_step_status`, `add_step`, `add_note`,
`edit_step`, `move_step`, `add_phase`, `validate_plan`. Bir repo içinde proje adı vermeye gerek yok; o reponun planı kullanılır.

**CLI** (`npm link` ile `plantable` komutu her yerden çalışır; ya da `node bin/plantable.js`):

```bash
plantable next                 # bu reponun sıradaki adımı
plantable start 2.3            # adıma başla
plantable done 2.3             # bitti, tarih eklenir
plantable wait 2.4 "Hangi ödeme sağlayıcısı?"
plantable list                 # bütün projeler
plantable init --rules         # yeni proje: docs/ROADMAP.md ve CLAUDE.md kuralları
plantable help
```

Her komut `--json` alır. Proje listesi uygulamayla ortaktır (`plantable register` eklenen planı uygulama da gösterir).

**Projeye kurallar** (`CLAUDE.md` / `AGENTS.md`): `plantable rules` yapıştırılacak metni yazar, `plantable init --rules` kendisi ekler.

