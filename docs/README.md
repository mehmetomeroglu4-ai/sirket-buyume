# FinSözlük yayın dosyaları

Bu klasör GitHub Pages uygulamasını içerir. Yayın kaynağı ve son sürüm için `FinSözlük Yayınlama hazırlık/02-temiz-yayın-adayı/site/` alanı kullanılır. Üretime aktarım, kontrollü yayın iş akışıyla yapılır.

Eski CompaniesMarketCap uygulamasına ait şablon ve veri üretim betikleri bu aktif yayın alanından çıkarılmıştır; tam kopyaları `FinSözlük Yayınlama hazırlık/01-mevcut-tam-yedek/` altında korunur.


## Tahvil ve faiz verileri

- Yayın sayfası: `fixed-income.html`
- Supabase şeması: `supabase/migrations/202612230001_fixed_income_data.sql`
- Veri senkronizasyonu: `supabase/functions/fixed-income-sync/index.ts`
- Günlük yenileme: Supabase Vault + `pg_cron` + `pg_net` (hafta içi 23:45 UTC)
- Scheduler kurulumu: `supabase/ops/fixed-income-scheduler.sql`.
- Kaynaklar: U.S. Treasury ve ECB IRS. FINRA, BIS ve ICE yalnızca lisans/yayın koşulları doğrulandıktan sonra eklenir.
