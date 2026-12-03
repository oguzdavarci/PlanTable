---
project: PlanTable
status: active
---

# 02 · Yol Haritası (01.12.2026, taslak)

**Ana ilke:** Önce çekirdek ve **salt okunur pano** (bütün projeleri tek yerde görmek hemen işe yarar), sonra uygulamadan düzenleme,
sonra yapay zeka araçları (CLI + MCP), en son yayın. Yapay zeka ilk günden dosyayı doğrudan yazabildiği için araçlar beklemeyi gerektirmez.

Bu dosya, önerilen plan biçiminin (bkz. `01-REQUIREMENTS.md`) ilk örneğidir; PlanTable kendi planını da gösterecek.

```mermaid
flowchart LR
  F0["Faz 0<br/>Hazırlık"] --> F1["Faz 1<br/>Çekirdek"] --> F2["Faz 2<br/>Pano"]
  F2 --> F3["Faz 3<br/>Düzenleme"] --> F4["Faz 4<br/>Yapay zeka"] --> F5["Faz 5<br/>v1.0 yayın"] --> F6["Faz 6<br/>Sonrası"]
```

## Faz 0 · Hazırlık

**Hedef:** Kod yazmadan önce kararların verilmiş, biçimin yazılmış olması.

- [x] 0.1 İsterler, yol haritası ve kararlar (01.12.2026)
  - D1–D7: bütün öneriler kabul edildi
- [x] 0.2 Benzer araçlara kısa bakış (Backlog.md, Task Master, GitHub Projects): `04-SIMILAR-TOOLS.md` (01.12.2026)
- [x] 0.3 Biçim belgesi `docs/PLAN-FORMAT.md` ve örnek proje `examples/coffee-shop/` (01.12.2026)
- [x] 0.4 Repo: `git init`, GitHub'da public depo, MIT `LICENSE`, `.gitignore`, `CLAUDE.md` (01.12.2026)
  - https://github.com/oguzdavarci/PlanTable (public)
- [x] 0.5 Electron iskeleti (DesignTable'daki yapı), boş pencere açılıyor (01.12.2026)
  - `npx electron . --screenshot out.png` ile ekran görüntüsü alınabiliyor
- [x] 0.6 Arayüz tasarımı: `design/` klasöründe DesignTable projesi (ekranlar, akış, bileşenler), onayınla (01.12.2026)
  - 7 ekran, ana akış ve bileşen sayfası `design/` klasöründe (DesignTable ile açılır); açık ve koyu tema
  - Retro görünüm (kağıt / fosfor), her ekranda yenile ve tema butonu; onaylandı

**Bitti sayılır:** Kararlar cevaplı, biçim yazılı, boş uygulama açılıyor.

## Faz 1 · Çekirdek (`core/`)

**Hedef:** Electron'a bağımlı olmayan, testli okuma/yazma modülü. Uygulama, CLI ve MCP bunu kullanır.

- [x] 1.1 Okuyucu: frontmatter, fazlar, adımlar, durum işaretleri, alt maddeler, tarih, hedef ve bitti sayılır (01.12.2026)
- [x] 1.2 Hesaplar: faz ve proje ilerlemesi, sıradaki adım, bekleyenler (01.12.2026)
- [x] 1.3 Yazıcı: durum değiştirme, metin düzenleme, adım ekleme/silme, not ekleme; sadece ilgili satır değişir (01.12.2026)
  - Atomik yazma (geçici dosya + yeniden adlandırma) ve çakışma koruması `core/io.js`te
- [x] 1.4 Doğrulayıcı: tekrar eden numara, numarasız adım, tanınmayan işaret; satır numarasıyla uyarı (01.12.2026)
- [x] 1.5 Testler: örnek dosyalar, "oku-yaz, dosya birebir aynı" testi, Türkçe karakterler (01.12.2026)
  - 23 test yeşil (`npm test`). iki gerçek yol haritası bellekte dönüştürülüp okundu; sıradaki adımlar dokümanlardakiyle aynı çıktı

**Bitti sayılır:** Bütün testler yeşil; örnek plan ve bu yol haritası hatasız okunuyor. Gerçek projelerin dönüştürülmüş yol haritaları yerelde denenir (başka repolara ait oldukları için depoya girmez).

## Faz 2 · Pano (salt okunur)

**Hedef:** Tek pencerede bütün projelerin nerede olduğunu görmek.

- [x] 2.1 Proje listesi: dosya ya da klasör ekle/çıkar, uygulama ayarlarında saklanır (01.12.2026)
  - Klasör ya da .md seçilir ya da pencereye sürüklenir; plan yoksa şablonla oluşturulur (istenirse CLAUDE.md kuralları da eklenir)
- [x] 2.2 Pano: proje kartları (ilerleme, şu anki faz, sıradaki adım, bekleyen sayısı, son değişiklik) (01.12.2026)
- [x] 2.3 Proje görünümü: fazlar, adımlar, durum ikonları; adım not paneli (01.12.2026)
- [x] 2.4 "Senden bekleyenler" listesi (bütün projelerdeki `[?]` adımlar) (01.12.2026)
- [x] 2.5 Canlı yenileme: dosya değişince ekran güncellenir (01.12.2026)
  - Plan dosyasının klasörü izlenir, atomik yazmalar da yakalanır; yalnızca değişen proje yeniden okunur
- [x] 2.6 Açık/koyu tema; `--screenshot` bayrağı (01.12.2026)
  - Kağıt / fosfor tema, sistem teması ya da elle; Türkçe ve İngilizce arayüz (D5). `--screenshot --plan=… --view=… --step=… --theme=… --lang=…`
- [x] 2.7 Mevcut projelerin yol haritalarının yeni biçime dönüştürülmesi (onayınla, içerik kaybı olmadan) (01.12.2026)
  - Onaylandı. Her repoda ayrı commit; tablolar onay kutulu listeye, kelime karşılaştırmasıyla içerik kaybı olmadığı denetlendi. DesignTable'ın yol haritası yoktu, README ve git geçmişinden çıkarıldı

**Bitti sayılır:** Sabah uygulamayı açınca bütün projelerin durumu ve benden beklenenler görülüyor.

## Faz 3 · Uygulamadan düzenleme

**Hedef:** Günlük takip için dosyayı elle açmaya gerek kalmaması.

- [x] 3.1 Durum değiştirme (tık ve sağ tık menüsü); bitince tarih otomatik (01.12.2026)
  - Durum ikonuna tıklayınca ya da sağ tıkta menü; seçili adımda 1–5 tuşları; adım panelinde durum seçici
- [x] 3.2 Adım ekleme, metin düzenleme, silme; yeni adıma sıradaki numara (01.12.2026)
  - Satır içinde: N yeni adım (Enter ekler, alan açık kalır), Enter ya da çift tık metni düzenler; silmeden önce onay, "Vazgeçildi yap" seçeneğiyle
- [x] 3.3 Not ekleme; `[?]` yaparken soru alanı (01.12.2026)
  - Adım panelinde not kutusu (⌘↵); "Senden bekleyenler"de cevap kutusu: "Cevap: …" notu eklenir, adım Yapılacak olur
- [x] 3.4 Faz ekleme; adımı başka faza taşıma (01.12.2026)
  - Faz ekle satırı; menüden "Başka faza taşı": adım notlarıyla birlikte gider, hedef fazda sıradaki numarayı alır (`core.moveStep`)
- [x] 3.5 Çakışma koruması: dosya bu arada değiştiyse üzerine yazma, yeniden oku (01.12.2026)
  - Her düzenleme ekrandaki dosya sürümünü (hash) taşır; dosya bu arada değiştiyse yazılmaz, son hâli yüklenir ve "Tekrar dene" çıkar
- [x] 3.6 Son değişikliği geri alma (01.12.2026)
  - ⌘Z ve bildirimdeki "Geri al"; son 50 değişiklik; dosya bu arada değiştiyse geri alma da yazmaz

**Bitti sayılır:** Bir haftalık takip sadece uygulamadan ve yapay zekadan yapılıyor, dosyada bozulma yok.

## Faz 4 · Yapay zeka bağlantısı

**Hedef:** Herhangi bir oturumdan "hangi projede neredeyiz?" sorusunun cevaplanması ve yapay zekanın adımları kendi işaretlemesi.

- [x] 4.1 CLI: `list`, `show`, `next`, `set`, `add`, `note`, `validate`, `init`; `--json` çıktısı (01.12.2026)
  - Okuma: list, show, next, waiting, validate; düzenleme: start, done, set, wait, add, note, edit, move, phase; kurulum: init, register, rules, mcp. Proje bulunduğun repodan bulunur; "seni bekliyor" soru olmadan konmaz
- [x] 4.2 MCP sunucusu (stdio): projeleri listele, plan oku, sıradaki adım, adım güncelle/ekle, not ekle, bekleyenler (01.12.2026)
  - Bağımlılıksız JSON-RPC (stdio), 11 araç, 2 kaynak (plantable://rules, plantable://template); çalışma kuralları initialize talimatında
- [x] 4.3 Çalışma notu şablonu (`CLAUDE.md` / `AGENTS.md` için kısa kurallar) (01.12.2026)
  - `core/template.js` aiRules: uygulama, `plantable rules` ve `plantable init --rules` aynı metni kullanır
- [x] 4.4 Tek komutla Claude Code'a ekleme (`claude mcp add …`) ve README'de anlatım (01.12.2026)
  - Onay: PlanTable MCP sunucusu Claude Code ayarlarına (user scope) eklensin mi? README kısmı hazır
  - `claude mcp add plantable --scope user` ile eklendi; `claude mcp list`: Connected
- [x] 4.5 Gerçek deneme: bir adım Claude Code ile baştan sona araçla işaretleniyor (01.12.2026)
  - 4.4 onaylanınca: yeni bir Claude Code oturumunda bir adımı araçla başlatıp bitirme denemesi (önce örnek planın bir kopyasında)
  - MCP araçları gerçek oturumda örnek planın kopyasında denendi: next_step, set_step_status (doing/done, notsuz waiting reddedildi), add_step, add_note, list_waiting doğru yazdı; validate_plan hatasız
- [x] 4.6 `init`: Faz 0 ile başlayan yeni proje şablonu (yol haritası + kararlar) (01.12.2026)
  - `plantable init [klasör] --name --path --rules`; mevcut planın üzerine yazmaz, planı kayda ekler

**Bitti sayılır:** Claude Code başka bir projedeyken bile bütün planları okuyup güncelleyebiliyor.

## Faz 5 · v1.0 yayın

- [x] 5.1 README (İngilizce) + README.tr.md; ekran görüntüleri `examples/` projesinden (01.12.2026)
  - README.md (İngilizce) ve README.tr.md; görüntüler examples/'deki üç plandan, kişisel yol görünmeden
- [x] 5.2 Arayüzün İngilizcesi (D5'e bağlı) (01.12.2026)
  - Faz 2.6'da geldi: dil tablosu (TR, EN), ayarlardan ya da sistem dilinden
- [x] 5.3 macOS paketi (arm64) ve ikon (01.12.2026)
  - npm run package: dist/PlanTable-darwin-arm64/PlanTable.app (com.oguzdavarci.plantable, 1.0.0); örnek plan açılınca veri klasörüne kopyalanır
- [x] 5.4 GitHub Actions: her PR'da test; sürüm etiketinde paket (01.12.2026)
  - Tests: her push ve PR'da npm test (Electron indirilmeden). Release: v* etiketinde macos-14'te test, paket, zip ve GitHub sürümü
- [x] 5.5 v1.0 sürümü (onayınla) (01.12.2026)
  - Onay: v1.0.0 etiketi atılıp GitHub'da sürüm yayınlansın mı? (paket imzasız; sürüm notunda açma yolu yazıyor)
  - https://github.com/oguzdavarci/PlanTable/releases/tag/v1.0.0 (macOS arm64 zip; GitHub Actions'ta derlendi, indirilip açılarak denendi). Yayından önce depo ve git geçmişi yerel yol ve özel proje adlarından temizlendi

**Bitti sayılır:** Biri README'yi okuyup 5 dakikada kurup kendi projesine bağlayabiliyor.

## Faz 6 · Sonrası (isteğe bağlı)

- [ ] 6.1 Kanban görünümü (duruma göre sütunlar)
- [ ] 6.2 Etkinlik akışı: git geçmişinden "ne zaman ne bitti"
- [ ] 6.3 Arama ve filtre
- [ ] 6.4 DesignTable bağlantısı: adımdan ilgili ekrana
- [ ] 6.5 Windows ve Linux paketleri
- [ ] 6.6 Menü çubuğu kısayolu: sıradaki adımlar ve bekleyenler
- [x] 6.7 Fikirler: tasarım (kenar çubuğunda Fikirler bölümü, liste, detay paneli) (03.12.2026)
  - Onay: design/ içinde ideas ve idea-detail ekranları; D8 (fikirler veri klasöründe ideas.md) uygun mu?
  - Onaylandı (03.12.2026)
- [x] 6.8 Fikirler: kod (core/ideas.js, uygulama, CLI ve MCP komutları, test) (03.12.2026)
  - core/ideas.js, CLI (ideas, idea add/edit/remove/start), MCP (list_ideas, add_idea, edit_idea), uygulama; 38 test
