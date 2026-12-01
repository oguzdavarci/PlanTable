# 04 · Benzer araçlar (01.12.2026)

Kısa bakış (Faz 0.2). Amaç: iyi fikirleri almak, aynısını yapmamak.

| Araç | Ne yapıyor | Plan nerede | Bizden farkı |
|---|---|---|---|
| [Backlog.md](https://github.com/MrLesk/Backlog.md) (MIT) | Git reposunda markdown görevler, terminal ve web kanban, CLI, MCP sunucusu | Her görev ayrı dosya (`backlog/tasks/task-10 - ….md`) | Görev/kanban odaklı; faz ve adım sırası yok, çoklu proje panosu yok |
| [Task Master](https://github.com/eyaltoledano/claude-task-master) | PRD'den yapay zekayla görev listesi üretir, bağımlılık ve öncelik, MCP | `.taskmaster/tasks/tasks.json` | İnsan için okunması zor JSON; kendi API anahtarıyla model çağırır |
| GitHub Projects, Linear | Bulut tabanlı görev panoları | Sunucuda | Hesap, ekip, internet gerekir; plan repoda değil |

## Aldıklarımız

- **Tek komutla bağlanma:** `claude mcp add plantable --scope user -- plantable mcp` (Backlog.md'deki gibi). → Faz 4.4
- **MCP üzerinden çalışma notu:** sunucu, yapay zekaya "adım nasıl işaretlenir" kurallarını bir kaynak (resource) olarak da verir. → Faz 4.2
- **Atomik yazma ve çakışma koruması:** Task Master'da birden çok Claude penceresi aynı dosyaya yazınca bozulma yaşanmış, sonradan dosya kilidi ve atomik yazma eklenmiş. Biz baştan yapıyoruz: geçici dosyaya yaz → yeniden adlandır; yazmadan önce dosya değişmiş mi kontrol et. → Faz 1.3, 3.5

## Almadıklarımız

- Görev başına ayrı dosya: yol haritası tek dosyada bir bakışta okunmalı.
- JSON plan: insanın da okuyup elle düzeltebileceği markdown kalacak.
- Aracın kendisinin model çağırması: planı yazan zaten kullandığımız yapay zeka; araç API anahtarı istemez.
- Öncelik, etiket, atanan kişi, bağımlılık grafiği: faz ve adım sırası bunun yerini tutuyor.
