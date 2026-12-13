# FinSözlük — temiz yayın adayı

Bu klasör, eski CompaniesMarketCap uygulamasından ayrıştırılmış FinSözlük yayın adayını içerir.

- Uygulama dosyası: `site/`
- Dosya sayısı: 553
- Şirket detay sayfası: 501
- SEC veri snapshot'ı: `site/data.json`
- Resmi kur/piyasa verisi: `site/data/market-data.json`
- Eski tarayıcı cache'lerini temizleme: `site/service-worker.js`

## İçerik

Şirket terminali, 501 SEO şirket sayfası, piyasa ekranı, finans sözlüğü, topluluk, üye profilleri, moderasyon, yönetim paneli, finansal geçmiş, parola sıfırlama, CSS/JS varlıkları ve SEO dosyaları.

## Yayın güvenliği

- Bu klasör canlı yayın değildir.
- `rows.js` SEC verisini `site/data.json` dosyasından okur; bu dosya adayda mevcuttur.
- Resmi piyasa verisi `site/data/market-data.json` yolunda tutulur.
- Yayınlama workflow'u önce dosya, veri, SEO URL ve yerel bağlantı kontrollerini yapar.
- Üretim `docs/` klasörü yalnızca ana dalda, manuel `PUBLISH_FINSOZLUK` onayıyla değiştirilir.
- Supabase canlı veritabanı ve Storage yedeği bu GitHub dosya yedeğinin parçası değildir; ayrıca doğrulanmalıdır.

Eski sürümler `01-mevcut-tam-yedek/` altında değiştirilmeden saklanır.
