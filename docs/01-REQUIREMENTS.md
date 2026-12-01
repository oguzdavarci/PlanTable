# 01 · İsterler (01.12.2026, taslak)

> Çalışma adı **PlanTable** (DesignTable'ın kardeşi). İsim D1 kararına bağlı.

## Amaç

Her projede yaptığımız "yol haritası → faz → adım (1.1, 1.2 …)" düzenini tek yerden takip etmek:

- **Ben (geliştirici):** Bütün projelerimin hangi fazda olduğunu, sıradaki adımı ve **benden ne beklendiğini** tek ekranda görmek.
- **Yapay zeka:** Hiçbir kurulum gerektirmeden plana bakıp adımı başlatmak, bitirmek, not düşmek, karar gerekiyorsa "seni bekliyor" diye işaretlemek.
- **Herkes:** GitHub'da MIT lisanslı, sade, kurması kolay bir araç.

Asana/ClickUp değil: ekip, yetki, bulut, bildirim, zaman takibi **yok**. Tek kişi + yapay zeka için.

## Ana fikir: plan dosyada durur

Yol haritası, bugün olduğu gibi **projenin kendi reposunda bir markdown dosyası** olarak kalır (ör. `docs/02-ROADMAP.md`).
PlanTable bu dosyaları okur, gösterir ve düzenler; kendi veritabanı yoktur. DesignTable'daki ilkeyle aynı:
dosyalar araca özel değildir, GitHub'da da düzgün görünür.

Neden önemli:
- Yapay zeka zaten bu dosyayı yazıyor. Ayrı bir sistem olsaydı plan ile gerçek zamanla birbirinden kopardı.
- Git geçmişi = değişiklik geçmişi. Yedek, senkron, bulut gerekmez.
- Claude, Cursor, Codex… hangisi olursa olsun dosyayı okuyup yazabilir. MCP ve CLI işi **kolaylaştırır**, şart değildir.

## Kullanım senaryoları

1. Sabah uygulamayı açarım: pano bütün projeleri gösterir. Bir projede %72'deyim, Faz 6.1 sırada; başka birinde 1 adım beni bekliyor.
2. Claude Code'da "sıradaki adıma geç" derim. Claude planı okur, 2.5'i `[/]` yapar, bitince `[x]` + tarih yazar. Pano anında güncellenir.
3. Claude bir karara ihtiyaç duyar: adımı `[?]` yapar ve altına soruyu yazar. "Senden bekleyenler" listesinde görürüm.
4. Yeni projeye başlarken `plantable init` (ya da uygulamadan "Yeni plan") şablon yol haritasını oluşturur.
5. Herhangi bir Claude oturumunda "projelerim nerede kaldı?" diye sorarım; MCP üzerinden cevaplar.

## Plan dosyası biçimi (taslak, D3)

```markdown
---
project: Coffee Shop
status: active          # active | paused | done
---

# Coffee Shop · Yol Haritası

Serbest metin: ana ilke, mermaid şeması, notlar. Araç bu kısma dokunmaz.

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

| İşaret | Anlamı |
|---|---|
| `[ ]` | Yapılacak |
| `[/]` | Devam ediyor |
| `[x]` | Bitti (sondaki tarih bitiş günü) |
| `[?]` | Seni bekliyor (karar, test, onay); sebebi alt maddede |
| `[-]` | Vazgeçildi |

- Faz başlığı: `## Faz N · Ad` (İngilizce `## Phase N · Name` de kabul edilir).
- Adım: `- [işaret] N.M Metin`. Alt maddeler adımın notları ve alt görevleridir.
- `**Hedef:**` ve `**Bitti sayılır:**` satırları tanınır ve fazın üstünde gösterilir.
- İlerleme ve "sıradaki adım" dosyaya yazılmaz, **hesaplanır**: ilk `[/]`, yoksa ilk `[ ]`.
- `[ ]` ve `[x]` GitHub'da onay kutusu olarak görünür; `[/] [?] [-]` Obsidian Tasks'ın kullandığı işaretlerle uyumlu.

## Olacaklar (v1.0)

### Çekirdek
- İ1 Plan dosyasını okuma: frontmatter, fazlar, adımlar, durumlar, notlar, tarihler, hedef ve bitti sayılır.
- İ2 Hesaplar: faz ve proje ilerlemesi (vazgeçilenler sayılmaz), sıradaki adım, bekleyenler.
- İ3 Satır bazlı yazma: sadece değişen satır değişir; dosyanın geri kalanı birebir aynı kalır.
- İ4 Doğrulama: tekrar eden numara, numarasız adım, tanınmayan işaret; satır numarasıyla uyarı.

### Masaüstü uygulama
- İ5 Proje listesi: plan dosyası ya da proje klasörü ekle/çıkar (klasörde `docs/*ROADMAP*.md` aranır).
- İ6 Pano: proje kartları (ilerleme çubuğu, şu anki faz, sıradaki adım, bekleyen sayısı, son değişiklik).
- İ7 Proje görünümü: fazlar açılır/kapanır, adımlar durum ikonlarıyla; adıma tıklayınca not paneli.
- İ8 "Senden bekleyenler": bütün projelerdeki `[?]` adımlar tek listede.
- İ9 Canlı yenileme: dosya diskte değişince (yapay zeka yazınca) ekran kendiliğinden güncellenir.
- İ10 Düzenleme: durum değiştirme (bitince tarih otomatik), adım ekleme/düzenleme/silme, not ekleme, faz ekleme.
- İ11 Çakışma koruması: dosya bu arada başkası tarafından değiştiyse üzerine yazmaz, yeniden okur.
- İ12 Açık/koyu tema. Arayüz görüntüsü alma bayrağı (yapay zekanın kendi işini kontrol etmesi için, DesignTable gibi).

### Yapay zeka bağlantısı
- İ13 CLI: `list`, `show`, `next`, `set <adım> <durum>`, `add`, `note`, `validate`, `init`; hepsinde `--json`.
- İ14 MCP sunucusu (stdio): `list_projects`, `get_project`, `get_next_step`, `update_step`, `add_step`, `add_note`, `list_waiting`.
- İ15 Çalışma notu şablonu: projenin `CLAUDE.md` / `AGENTS.md`'sine eklenecek kısa kurallar
  (adıma başlarken `[/]`, bitince `[x]` + tarih, karar gerekiyorsa `[?]` + soru).
- İ16 Yeni proje şablonu: Faz 0 Hazırlık ile başlayan boş yol haritası + kararlar dokümanı.

## Olmayacaklar

Kullanıcı hesabı, ekip ve yetki · bulut senkron · bildirim ve e-posta · atama, etiket, öncelik · zaman takibi ·
Gantt · yorum dizisi · mobil uygulama. (İleride ihtiyaç olursa ayrıca konuşulur.)

## Teknik isterler

- Electron + düz HTML/CSS/JS, derleme adımı yok (DesignTable ile aynı yapı). Az bağımlılık.
- `core/` saf Node modülü: uygulama, CLI ve MCP aynı kodu kullanır.
- Testler `node:test` ile; örnek plan dosyalarıyla okuma, yazma ve "oku-yaz, dosya değişmesin" testleri.
- Klasör ve dosya adları İngilizce, küçük harf, tireli. Arayüz metinleri dil tablosundan (D5).
- macOS (arm64) paketi; Windows/Linux sonra.
- Plan dosyası UTF-8, LF; Türkçe karakter sorunsuz.

## Benzerleri (Faz 0.2'de bakılacak)

Markdown tabanlı ve yapay zekaya yönelik görev araçları var (ör. Backlog.md, Task Master), ayrıca GitHub Projects ve Linear.
Farkımız: **faz/adım yol haritası odaklı** olması, **çoklu proje panosu**, **"seni bekliyor" durumu** ve mevcut
dokümanlarımızla birebir uyum. Bakıp iyi fikirleri alacağız, aynısını yapmayacağız.
