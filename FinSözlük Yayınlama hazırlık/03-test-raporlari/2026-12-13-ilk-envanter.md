# FinSözlük yayın hazırlık denetimi — 13.12.2026

## Git ve dosya durumu

- Çalışma dalı: `finsozluk-release-audit-2026-12-13`
- Sabitlenen kaynak commit: `24a4d8041d735712294d36033a0b1eb98ff237fc`
- Değiştirilmemiş tam depo dosya yedeği: **1.157 dosya**.
- Temiz yayın adayı: **553 dosya**, bunların **501'i şirket detay sayfası**.
- Aday; uygulama, CSS/JS modülleri, SEC veri dosyası (`data.json`), resmi piyasa verisi (`data/market-data.json`), sözlük, topluluk, yönetim, moderasyon, finansal geçmiş, parola sıfırlama ve SEO sayfalarını içerir.
- Adayın `rows.js` veri yolu kök yayına göre düzeltildi; eksik olan SEC `data.json` bağımlılığı eklendi.
- Eski tarayıcı önbelleklerini temizleyen `service-worker.js` adayı korumak için eklendi.
- Eski CompaniesMarketCap/Market Cap & Earnings dosyaları aktif kök dizinden çıkarıldı; yalnızca tam yedekte tutuluyor.
- `docs/` canlı yayın kökü ve ana `main` dalı uygulama kodu değiştirilmedi.

## Otomasyon güvenliği

- Resmi piyasa verisi hedefi tekleştirildi: `docs/data/market-data.json`.
- Piyasa verisi workflow'u yalnızca `main` dalında çalışacak şekilde sınırlandı.
- SEC veri/SEO üretim workflow'u artık üretim `docs/` alanına kopyalama yapmıyor; yalnızca temiz yayın adayını yeniliyor.
- Finansal geçmişin özel Supabase Storage yükleme akışı korundu; ayrı manuel yükleme workflow'u aday klasörünü kullanıyor.
- Üretime aktarma workflow'u yalnızca `main` üzerinde, kullanıcı `PUBLISH_FINSOZLUK` onay ifadesini girdiğinde çalışacak şekilde korumaya alındı. Yayın öncesinde gerekli dosyalar, SEC veri satır sayısı, kur verisi, şirket sayfası sayısı, önizleme URL'leri ve yerel HTML bağlantıları kontrol edilir. Kontroller geçmeden mevcut `docs/` silinmez.

## İşlem sırasında oluşan otomatik veri güncellemesi

Denetim dalındaki piyasa verisi dosyası değişikliği, eski workflow'un tüm dallarda çalışabilmesi nedeniyle bir otomatik çalıştırmayı tetikledi. Bu çalışma ana dala yalnızca `docs/data/market-data.json` resmi veri snapshot'ını yazdı; uygulama kodu veya kullanıcı verisi değişmedi. GitHub Pages dağıtımı başarılı tamamlandı. Workflow'a sonradan `main` dalı kısıtlaması eklendi.

## Supabase salt-okunur envanter

- Proje: `ACTIVE_HEALTHY`, PostgreSQL 17.
- Public şemada 15 tablo; envanter sırasında 15 tablonun tamamında RLS açık.
- Satır sayıları: profiles 5; favorites 2; topics 2; comments 2; likes 3; reports 14; community_profiles 2; community_follows 0; community_reports 0; site_banners 7; site_settings 0; admin_audit_logs 31; site_glossary_terms 0; site_announcements 1; community_notifications 0.
- Uygulanmış migration kaydı: 14.
- Hiçbir SQL, migration, RLS kuralı, Auth ayarı veya canlı satır değiştirilmedi.

### Supabase uyarıları (henüz değiştirilmedi)

- Güvenlik: Leaked Password Protection kapalı.
- Performans: comments/topics yönetici silme politikalarında auth initplan ve birden fazla izin verici DELETE politikası uyarıları.
- Performans: community_notifications üzerinde 3 indekslenmemiş foreign key uyarısı.
- 12 kullanılmamış indeks uyarısı. Kullanılmadıkları yalnızca mevcut istatistiklere göre göründüğünden, sorgu etkisi ve kullanım geçmişi doğrulanmadan silinmeyecek.

## Yedekleme sınırı — kritik

GitHub yedeği kaynak kodu, statik dosyaları, veri snapshot'larını, workflow ve migration dosyalarını kapsar. **Supabase canlı veritabanı satırları, Auth kullanıcıları, Storage nesneleri ve sağlayıcı tarafı ayarlarının bağımsız fiziksel/SQL yedeği henüz alınmadı.** Kullanıcı verilerini GitHub dosya deposuna kopyalamadım. Yayına geçmeden önce Supabase'in güvenli yedekleme yöntemiyle ayrıca yedek alınmalı ve geri yükleme testi yapılmalı.

## Yayın kararı

**NO-GO — henüz canlıya aktarma.** Temiz aday ve korumalı yayın otomasyonu hazırlandı; ancak otomatik HTML bağlantı doğrulaması, tarayıcıda uçtan uca test, gerçek auth/topluluk/favori/yönetim akışları ve Supabase yedekleme/geri yükleme testi henüz çalıştırılmadı. Ana dal ve canlı uygulama korunuyor.
