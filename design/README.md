# PlanTable · Arayüz tasarımı

[DesignTable](https://github.com/oguzdavarci/DesignTable) projesi: DesignTable ile açılır, ekranlar tarayıcıda da açılır.
Biçim: DesignTable'ın `docs/PROJECT-FORMAT.md` dosyası.

- `project.json`: pencere ölçüsü (1280 × 800), Açık/Koyu tema, ekran ve akış listesi
- `shared/styles.css`: ortak stil ve rol değişkenleri (uygulamanın `src/ui/app.css`'i bu adları kullanacak)
- `shared/components.js`: `<pt-sidebar>`, `<pt-plan>`, `<pt-durum>`, `<pt-ikon>`
- `screens/`: İlk açılış, Plan bulunamadı, Pano, Senden bekleyenler, Proje, Adım detayı, Durum menüsü
- `flows/main-flow.json`: ana akış
- `components.html`: durumlar, renkler, butonlar, ilerleme, adım satırı, ikonlar

Örnek veriler uydurmadır; PlanTable satırları bu reponun kendi yol haritasından alınmıştır.
