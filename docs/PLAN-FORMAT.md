# PlanTable plan biçimi

Plan, projenin kendi reposunda duran sıradan bir markdown dosyasıdır (ör. `docs/02-ROADMAP.md`).
GitHub'da, herhangi bir editörde ve PlanTable'da aynı şekilde okunur. Araç kendi veritabanı tutmaz.
Eksiksiz bir örnek: [`examples/coffee-shop/ROADMAP.md`](../examples/coffee-shop/ROADMAP.md).

```markdown
---
project: Coffee Shop
status: active
---

# Coffee Shop · Yol Haritası

Serbest metin: ana ilke, mermaid şeması, tablolar. Araç bu kısma dokunmaz.

## Faz 1 · Menü ve sipariş

**Hedef:** Müşteri menüden seçip sipariş verebilsin.

- [x] 1.1 Menü ekranı (25.11.2026)
- [/] 1.2 Sepet
  - Adet değiştirme kaldı
- [?] 1.3 Ödeme
  - Karar: kapıda ödeme olacak mı?
- [ ] 1.4 Sipariş geçmişi
- [-] 1.5 Sadakat kartı (27.11.2026)
  - v2'ye bırakıldı

**Bitti sayılır:** Baştan sona bir sipariş verilebiliyor.
```

## Frontmatter (isteğe bağlı)

Dosyanın ilk satırı `---` ise, bir sonraki `---` satırına kadar `anahtar: değer` satırları okunur.

| Anahtar | Değer | Yoksa |
|---|---|---|
| `project` | Projenin adı | İlk `#` başlığı, o da yoksa dosyanın klasörünün adı |
| `status` | `active`, `paused` ya da `done` | `active` |

Bilinmeyen anahtarlar korunur ve yok sayılır.

## Faz

- Başlık: `## Faz N · Ad`. `Faz` yerine `Phase`, `·` yerine `:` `-` `–` `—` de olur. `N` tam sayı (0'dan başlayabilir).
- Faz, bir sonraki `##` (ya da `#`) başlığına kadar sürer. Faz biçiminde olmayan bir `##` başlığı fazı bitirir; o bölüm serbest metindir.
- Fazın içindeki şu satırlar tanınır ve fazın üstünde gösterilir:
  - `**Hedef:** …` (ya da `**Goal:** …`)
  - `**Bitti sayılır:** …` (ya da `**Done when:** …`)
- Geri kalan her şey (paragraf, tablo, `###` başlık) fazın açıklamasıdır; araç göstermez ama dokunmaz.

## Adım

```
- [işaret] N.M Metin (GG.AA.YYYY)
```

| İşaret | Durum | Anahtar |
|---|---|---|
| `[ ]` | Yapılacak | `todo` |
| `[/]` | Devam ediyor | `doing` |
| `[x]` | Bitti | `done` |
| `[?]` | Seni bekliyor: karar, test ya da onay. Sebebi alt maddeye yazılır | `waiting` |
| `[-]` | Vazgeçildi | `dropped` |

- Satır başında (girintisiz) olmalı. `N.M` adım numarasıdır; `N` fazın numarasıyla aynı olmalı.
- Sondaki `(GG.AA.YYYY)` ya da `(YYYY-AA-GG)` adımın bitiş (ya da vazgeçilme) tarihidir. Araç adımı bitirince ekler, geri alınca siler.
- Adımın altındaki girintili satırlar (en az 2 boşluk) adımın **notlarıdır**. Girintili `- [ ]` satırları alt görevdir;
  ilerlemeye sayılmaz, adımın içinde gösterilir.

## Hesaplananlar (dosyaya yazılmaz)

- **İlerleme:** biten adımlar ÷ (bütün adımlar − vazgeçilenler). Faz için ve proje için ayrı.
- **Sıradaki adım:** dosyadaki sırayla ilk `[/]`; yoksa ilk `[ ]`.
- **Şu anki faz:** sıradaki adımın fazı; hepsi bittiyse son faz.
- **Bekleyenler:** bütün `[?]` adımlar.

## Doğrulama uyarıları

| Kod | Ne |
|---|---|
| `duplicate-id` | Aynı adım numarası iki kez |
| `missing-id` | Fazın içinde numarasız onay kutusu satırı |
| `phase-mismatch` | Adım numarası fazın numarasıyla uyuşmuyor (ör. Faz 2'de `3.1`) |
| `unknown-marker` | Tanınmayan işaret (ör. `[~]`) |
| `step-outside-phase` | Hiçbir fazın içinde olmayan adım |
| `bad-status` | Frontmatter'da bilinmeyen `status` |

## Yapay zeka için kurallar

Bu bölüm, projenin `CLAUDE.md` / `AGENTS.md` dosyasına kopyalanabilir (`plantable rules` güncel hâlini yazar, `plantable init --rules` kendisi ekler):

```markdown
## Yol haritası (PlanTable biçimi)
- Plan: `docs/02-ROADMAP.md`. Biçim: https://github.com/oguzdavarci/PlanTable/blob/main/docs/PLAN-FORMAT.md
- Bir adıma başlarken işaretini `[/]` yap. Bitince `[x]` yap ve sonuna `(GG.AA.YYYY)` ekle.
- Kullanıcının kararına, testine ya da onayına ihtiyaç varsa `[?]` yap ve soruyu alt maddeye yaz.
- Yeni adım eklerken fazın son numarasından devam et. Numaraları yeniden sıralama, eski numaraları değiştirme.
- Vazgeçilen adımı silme, `[-]` yap ve sebebini alt maddeye yaz.
- Frontmatter dışında ilerleme ya da "sıradaki adım" yazma; araç bunları hesaplar.
- PlanTable araçları (MCP: `plantable`, CLI: `plantable`) varsa dosyayı elle değil onlarla güncelle.
```
