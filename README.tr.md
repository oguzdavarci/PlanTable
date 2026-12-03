<p align="center">
  <img src="build/icon-source/icon-1024.png" width="96" alt="PlanTable ikonu">
</p>

<h1 align="center">PlanTable</h1>

<p align="center">
  <b>Repolarındaki yol haritaları, tek pencerede.</b><br>
  Düz markdown olarak tutulan fazlar ve numaralı adımlar, onları takip eden sade bir masaüstü uygulaması<br>
  ve yapay zeka kodlama ajanının planı güncel tutması için bir CLI + MCP sunucusu.<br><br>
  <a href="README.md">English</a> · <b>Türkçe</b>
</p>

![Bütün projeler panoda](docs/images/dashboard.png)

Çoğu proje bir yol haritasıyla başlar: Faz 0 · Hazırlık, Faz 1 · Çekirdek, adım 1.1, 1.2, 1.3… PlanTable bu haritayı
zaten durduğu yerde, projenin kendi reposundaki bir markdown dosyasında bırakır ve bütün projeleri tek yerde gösterir:
hangisi nerede, sırada ne var ve **senden ne bekleniyor**.

Asana ya da ClickUp değildir. Hesap, bulut, ekip yok. Tek kişi, birkaç repo ve işin çoğunu yapan bir yapay zeka.
Ücretsiz, çevrimdışı, MIT lisanslı.

## Ne yapar

- **Pano:** her proje; ilerleme, faz şeridi, şu anki faz ve sıradaki adımla.
- **Senden bekleyenler:** yapay zekanın senin kararın, testin ya da onayın için durduğu adımlar, bütün projelerden.
  Cevabını orada yaz; plana not olarak girer, yapay zeka sonraki oturumda okur.
- **Proje görünümü:** fazlar (bitenler kapalı), adımlar, notlar ve alt görevler, fazın hedefi ve "bitti sayılır" şartı.
- **Düzenleme:** durumu menüden ya da 1–5 tuşlarıyla değiştir, satır içinde adım ekle (N), düzenle (Enter), not ekle,
  faz ekle, adımı başka faza taşı, onayla sil. ⌘Z geri alır.
- **Canlı:** yapay zeka dosyayı yazınca pencere güncellenir. Sen düzenlerken dosya değiştiyse değişikliğin onun üzerine yazılmaz.
- **Fikirler:** bir gün yapmak istediğin projeler; başlık ve açıklamayla, proje listesinin altında.
  "Projeye başla" fikri seçtiğin klasörde yol haritasına çevirir. Proje listesinin yanındaki `ideas.md`'de durur.
- **Yapay zeka için:** biçimi bozmadan plan okuyan ve düzenleyen bir MCP sunucusu ve bir CLI.
- **Kağıt ve fosfor temaları**, Türkçe ve İngilizce.

![Durum menüsü](docs/images/menu.png)

## Plan dosyası

Plan sıradan bir markdown dosyasıdır, ör. `docs/ROADMAP.md`. GitHub'da ve her editörde düzgün okunur.

```markdown
---
project: Kahve Dükkanı
status: active
---

## Faz 1 · Menü ve sipariş

**Hedef:** Müşteri menüden seçip sipariş verebilsin.

- [x] 1.1 Menü ekranı (25.11.2026)
- [/] 1.2 Sepet
  - Adet değiştirme kaldı
- [?] 1.3 Ödeme
  - Karar: kapıda ödeme olacak mı?
- [ ] 1.4 Sipariş geçmişi
- [-] 1.5 Sadakat kartı (27.11.2026)

**Bitti sayılır:** Baştan sona bir sipariş verilebiliyor.
```

| İşaret | Durum |
|---|---|
| `[ ]` | Yapılacak |
| `[/]` | Sürüyor |
| `[x]` | Bitti (sonda tarih) |
| `[?]` | Seni bekliyor: karar, test ya da onay; soru notta |
| `[-]` | Vazgeçildi |

`Faz` ve İngilizce `Phase` ikisi de geçerli. İlerleme, sıradaki adım ve şu anki faz hesaplanır, dosyaya yazılmaz.
Biçimin tamamı: [`docs/PLAN-FORMAT.md`](docs/PLAN-FORMAT.md). Örnekler: [`examples/`](examples).

## Başlarken

[Node.js](https://nodejs.org) 20 ya da üstü gerekir.

```bash
git clone https://github.com/oguzdavarci/PlanTable.git
cd PlanTable
npm install
npm start
```

**Proje klasörü seç**'e tıkla ve içinde `docs/*ROADMAP*.md` olan bir repo seç ya da PlanTable şablondan oluştursun.
**Örnek projeyi aç** örnek bir planı açar.

macOS uygulaması (Apple Silicon): `npm run package` → `dist/PlanTable-darwin-arm64/PlanTable.app`.

![Fosfor temasında proje görünümü](docs/images/project.png)

## Yapay zeka kodlama ajanlarıyla

Her ajan markdown'ı doğrudan düzenleyebilir. PlanTable ayrıca biçimi koruyan araçlar verir.

**Claude Code** (bir kez, bütün projeler için; PlanTable klasöründe çalıştır):

```bash
claude mcp add plantable --scope user -- node "$PWD/bin/plantable.js" mcp
```

Araçlar: `next_step`, `set_step_status`, `add_step`, `add_note`, `edit_step`, `move_step`, `add_phase`, `list_waiting`,
`get_plan`, `list_projects`, `validate_plan`, `list_ideas`, `add_idea`, `edit_idea`. Bir repo içinde proje adı vermeye gerek yok.
Sunucu ajana çalışma şeklini de söyler: başlarken `doing`, bitince `done`, sana ihtiyacı olduğunda soruyla `waiting`.
Soru olmadan adım `waiting` yapılamaz.

**CLI** (`npm link` ile `plantable` her yerden çalışır; ya da `node bin/plantable.js`):

```bash
plantable next                    # bu reponun sıradaki adımı
plantable start 2.3               # sürüyor
plantable done 2.3                # bitti, bugünün tarihi eklenir
plantable wait 2.4 "Hangi ödeme sağlayıcısı?"
plantable add 2 "Çevrimdışı mod"  # Faz 2'nin sonuna yeni adım
plantable list                    # bütün projeler
plantable init --rules            # yeni docs/ROADMAP.md ve CLAUDE.md'ye yapay zeka kuralları
plantable idea add "Tarif ölçekleyici" --description "..."   # sonrası için bir fikir
plantable idea start 1 ~/code/tarif                          # 1 numaralı fikri projeye çevir
```

Her komut `--json` alır, `plantable help` hepsini listeler. CLI, MCP sunucusu ve uygulama aynı proje listesini kullanır.

**Ajan için kurallar:** `plantable rules` `CLAUDE.md` / `AGENTS.md` için kısa bir blok yazar; `plantable init --rules` kendisi ekler.

![Seni bekleyen adımlar](docs/images/waiting.png)

## Dosyalar

```
core/       plan okuyucu, hesaplar, satır bazlı düzenleme, doğrulama, güvenli yazma, proje listesi (saf Node)
cli/        CLI ve MCP sunucusu
src/        Electron uygulaması (ana süreç, düz HTML/CSS/JS arayüz, derleme adımı yok)
design/     arayüz tasarımı, DesignTable projesi olarak
examples/   örnek planlar
docs/       isterler, yol haritası (PlanTable biçiminde), kararlar, plan biçimi
test/       node:test testleri: npm test
```

## Kullanılanlar

[Electron](https://www.electronjs.org). Çalışırken başka bir şey yok. Arayüz tasarımı [`design/`](design) klasöründe
[DesignTable](https://github.com/oguzdavarci/DesignTable) projesi olarak durur.

## Lisans

[MIT](LICENSE)
