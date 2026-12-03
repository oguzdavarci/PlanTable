# 03 · Kararlar (Kod Öncesi Soru Listesi) ✅ Cevaplandı (01.12.2026)

> Bütün öneriler kabul edildi (kullanıcı: "önerileri kabul ettiğimi varsayıp ilerleyelim, düzeltilecek yer olursa söylerim").

Her sorunun yanında önerim var. **"Cevap" sütununu doldurun** veya sohbette cevaplayın, ben dokümana işlerim.
Önerime katılıyorsanız sadece "✓" yazmanız yeterli. 🔴 = Faz 1 başlamadan cevaplanmalı, 🟡 = Faz 5'ten önce.

| # | | Soru | Önerim | Cevap |
|---|---|---|---|---|
| D1 | ✅ | İsim | **PlanTable** (DesignTable'ın kardeşi). Alternatif: RoadTable, Phaseboard | ✓ Öneri kabul (01.12.2026) |
| D2 | ✅ | Plan nerede durur? | **Projenin reposunda markdown dosyası**; aracın kendi veritabanı yok. Yapay zeka zaten bu dosyayı yazıyor, git geçmişi bedava | ✓ Öneri kabul (01.12.2026) |
| D3 | ✅ | Adım biçimi | **Onay kutulu liste** (`- [x] 1.1 Metin`), notlar alt madde. Bugünkü `\| 1.1 ✅ \| … \|` tabloları bir kez dönüştürülür. Hem tabloyu hem listeyi desteklemek okuyucuyu çok karmaşıklaştırır | ✓ Öneri kabul (01.12.2026) |
| D4 | ✅ | Platform | **Electron**, DesignTable ile aynı yapı (düz HTML/CSS/JS). Alternatif: yerel sunucu + tarayıcı (daha hafif ama canlı dosya izleme ve paketleme daha zahmetli) | ✓ Öneri kabul (01.12.2026) |
| D5 | ✅ | Arayüz dili | Public olacağı için **İngilizce + Türkçe** baştan dil tablosuyla; varsayılan sistem dili. Biçimde `Faz`/`Phase` ikisi de geçerli | ✓ Öneri kabul (01.12.2026) |
| D6 | ✅ | DesignTable ile ilişki | **Ayrı uygulama**; Faz 6'da karşılıklı bağlantı. DesignTable'a sekme olarak eklemek iki aracın amacını karıştırır | ✓ Öneri kabul (01.12.2026) |
| D7 | ✅ | MCP mi, CLI mi, ikisi mi? | **İkisi de**, aynı `core/` üstünde. CLI her yapay zekada çalışır, MCP Claude'da oturumlar arası kullanım için daha rahat | ✓ Öneri kabul (01.12.2026) |
| D8 | ✅ | Fikirler nerede durur? | **Veri klasöründe tek bir `ideas.md`** (`projects.json`'ın yanında): her fikir `## Başlık`, altında açıklama ve eklenme tarihi. Bir projeye ait olmadığı için repoda değil; markdown olduğu için yapay zeka da okuyup yazabilir (CLI/MCP'ye `idea` komutları). "Projeye başla" fikri yol haritasına çevirip listeden çıkarır | ✓ Öneri kabul (03.12.2026) |

Zaten kesin olanlar (01.12.2026, sohbetten):
- Her yeni projeye yol haritası (Faz → adım 1.1, 1.2 …) ile başlanır; bu araç o düzeni takip eder.
- GitHub'da **public**, **MIT** lisanslı; kişisel hesapta.
- Sade: Asana/ClickUp kadar ayrıntılı değil (bkz. İsterler › Olmayacaklar).
