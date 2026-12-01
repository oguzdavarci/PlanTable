---
project: Coffee Shop
status: active
---

# Coffee Shop · Yol Haritası

**Ana ilke:** Önce dükkanda sipariş, sonra paket servis. Bu dosya PlanTable'ın örnek planıdır.

```mermaid
flowchart LR
  F0["Faz 0<br/>Hazırlık"] --> F1["Faz 1<br/>Menü ve sipariş"] --> F2["Faz 2<br/>Mutfak ekranı"] --> F3["Faz 3<br/>Yayın"]
```

## Faz 0 · Hazırlık

**Hedef:** Kararlar verilmiş, proje kurulmuş.

- [x] 0.1 Kararlar dokümanı (20.11.2026)
- [x] 0.2 Tasarım: 8 ekran ve akış (22.11.2026)
- [x] 0.3 Repo ve proje iskeleti (23.11.2026)

**Bitti sayılır:** Boş uygulama telefonda açılıyor.

## Faz 1 · Menü ve sipariş

**Hedef:** Müşteri menüden seçip sipariş verebilsin.

- [x] 1.1 Menü ekranı (25.11.2026)
- [x] 1.2 Ürün detayı: boy, süt, şurup seçimi (26.11.2026)
- [/] 1.3 Sepet
  - Adet değiştirme kaldı
  - [x] Ekleme ve silme
  - [ ] Adet değiştirme
- [?] 1.4 Ödeme
  - Karar: kapıda ödeme olacak mı, yoksa sadece kartla mı?
- [ ] 1.5 Sipariş özeti ve sıra numarası
- [-] 1.6 Sadakat kartı (27.11.2026)
  - v2'ye bırakıldı

**Bitti sayılır:** Baştan sona bir sipariş verilebiliyor.

## Faz 2 · Mutfak ekranı

- [ ] 2.1 Gelen siparişler listesi
- [ ] 2.2 Hazır bildirimi
- [?] 2.3 Tablet modeli
  - Dükkandaki tabletin modeli ve ekran boyutu lazım

**Bitti sayılır:** Barista siparişleri tabletten takip ediyor.

## Faz 3 · Yayın

- [ ] 3.1 App Store ve Google Play kayıtları
- [ ] 3.2 v1.0

## Notlar

Bu bölüm faz değildir; serbest metin olarak kalır.
