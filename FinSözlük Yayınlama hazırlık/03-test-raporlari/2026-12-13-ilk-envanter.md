# FinSözlük ilk yayın hazırlık denetimi — 13.12.2026

## Depo ve dosyalar

- Çalışma dalı: `finsozluk-release-audit-2026-12-13`
- Kaynak sabitleme commit'i: `24a4d8041d735712294d36033a0b1eb98ff237fc`
- Tam dosya yedeği: `01-mevcut-tam-yedek/` altında 1.157 dosya; kaynak commit'teki takip edilen dosyalar, aynı Git blob/tree nesneleriyle korunmuştur.
- Temiz yayın adayı: `02-temiz-yayın-adayı/site/` altında 551 dosya.
- Yayın adayı kaynağı: `docs/preview-sec/yeni/`.
- Eski CompaniesMarketCap/Market Cap & Earnings kök dosyaları ve emekli şablon/betikler çalışma dalının aktif kökünden çıkarıldı. Yedekte tutulur.
- Ana `main` dalı ve canlı Pages yayını değiştirilmedi.

## Yayın adayı içeriği

- Ana şirket ekranı ve veri satırları
- 3510 şirket için SEC tabanlı liste ve 501 şirket detay sayfası
- Piyasa ekranı ve resmi piyasa verisi JSON'u
- Sözlük, topluluk, profil, konu ve moderasyon sayfaları
- Yönetim paneli, parola sıfırlama ve finansal geçmiş sayfaları
- CSS, JavaScript modülleri, favicon ve SEO dosyaları

## Tespit edilen yayın öncesi işler

1. Önizleme HTML'leri, şirket sayfaları, sitemap ve robots dosyaları `/preview-sec/yeni/` adresini canonical olarak içeriyor. Yayın paketlenirken ana adresle değiştirilmesi gerekir.
2. `scripts/market_data.py` ve `.github/workflows/market-data.yml` piyasa verisini hâlâ eski `docs/preview-sec/yeni/data/market-data.json` konumuna yazıyor. Temiz yayın akışına göre tek hedefe taşınmalı.
3. Finansal geçmişin özel Supabase Storage senkronizasyonu ve ona bağlı GitHub Actions akışı korunmalı; bu akış test edilmeden kaldırılmamalı.
4. 551 dosyanın kopyalanması yapısal yedekleme adımıdır; henüz tarayıcıda uçtan uca test veya üretim yayını anlamına gelmez.

## Supabase salt-okunur envanter

- Proje durumu: `ACTIVE_HEALTHY`, PostgreSQL 17.
- Public şemada 15 tablo; envanter anında 15 tablonun tamamında RLS açık.
- Anlık satır sayıları: profiles 5; favorites 2; topics 2; comments 2; likes 3; reports 14; community_profiles 2; community_follows 0; community_reports 0; site_banners 7; site_settings 0; admin_audit_logs 31; site_glossary_terms 0; site_announcements 1; community_notifications 0.
- Uygulanmış migration kaydı: 14.
- Hiçbir SQL, migration, RLS kuralı, auth ayarı veya canlı satır değiştirilmedi.

### Supabase uyarıları (çözülmeden bırakıldı)

- Güvenlik: Leaked Password Protection kapalı.
- Performans: comments/topics yönetici silme politikalarında auth initplan uyarısı; DELETE için birden fazla izin verici politika uyarısı.
- Performans: community_notifications üzerinde 3 indekslenmemiş foreign key uyarısı.
- 12 kullanılmamış indeks uyarısı. Bunlar yalnızca mevcut istatistiğe göre kullanılmıyor göründüğünden, canlı sorgu etkisi ve kullanım geçmişi incelenmeden silinmemelidir.

## Yedekleme sınırı — önemli

GitHub yedeği kaynak kodu, statik dosyaları, veri snapshot'larını, workflow ve migration dosyalarını kapsar. **Supabase'in canlı veritabanı satırlarının, Auth kullanıcılarının, Storage dosyalarının ve sağlayıcı tarafı ayarlarının bağımsız fiziksel/SQL yedeği bu klasöre alınmış değildir.** Bunları dosya deposuna kopyalamak kişisel kullanıcı verilerini açığa çıkarabileceğinden yapılmadı. Yayına geçmeden önce Supabase'in desteklediği güvenli veritabanı ve Storage yedekleme yöntemi ayrıca doğrulanmalı; geri yükleme testi yapılmalıdır.

## Yayın kararı

`NO-GO` — henüz canlıya aktarılmamalı. Önce URL/SEO dönüşümü, piyasa veri otomasyonu, Supabase güvenlik uyarıları ve uçtan uca işlev testleri tamamlanmalı. Ana dal ve canlı yayın şu an korunmaktadır.
