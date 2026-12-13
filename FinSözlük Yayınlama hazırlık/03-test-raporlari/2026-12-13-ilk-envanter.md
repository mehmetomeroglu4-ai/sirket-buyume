# FinSözlük yayın hazırlık denetimi — 13.12.2026

## Git ve dosya durumu

- Çalışma dalı: `finsozluk-release-audit-2026-12-13`
- Sabitlenen kaynak commit: `24a4d8041d735712294d36033a0b1eb98ff237fc`
- Değiştirilmemiş tam depo dosya yedeği: **1.157 dosya**.
- Temiz yayın adayı: **563 dosya**, bunların **501'i şirket detay sayfası**.
- Kritik karar: İlk oluşturulan aday önizleme kodundan geliyordu ve canlı uygulamadaki daha yeni modülleri kaçırıyordu. Bu nedenle aday yeniden kuruldu ve artık mevcut canlı `docs/` sürümündeki dosyalarla birebir aynı temel uygulamayı kullanıyor.
- Doğrulanan aynı dosyalar: `index.html`, `app.js`, `daily-term.js`, `auth.js`, `chrome.js`, `drawer.js`, `data.json`, `data/market-data.json`, `sitemap.xml`, `robots.txt`, `service-worker.js` ve `sirketler/index.html`.
- SEC ana veri dosyası ve resmi piyasa verisi snapshot'ı adayda mevcut.
- Eski CompaniesMarketCap önizlemesi ve ona ait 3 workflow aktif çalışma dalından çıkarıldı. Eski sürümler tam yedekte korunuyor.
- Ana `main` dalının uygulama kodu ve canlı Pages dosyaları değiştirilmedi.

## Otomasyon güvenliği

- Resmi piyasa verisi hedefi `docs/data/market-data.json` olarak tekleştirildi.
- Piyasa verisi workflow'u yalnızca `main` dalında çalışır.
- SEC/SEO üretim workflow'u artık canlı `docs/` alanına kopyalama yapmaz; temiz yayın adayını günceller.
- Sınırlı şirket sayısıyla yapılan test derlemeleri aday dosyalarını veya özel Supabase kataloğunu güncelleyemez.
- Finansal geçmişin özel Supabase Storage yükleme akışı korundu; manuel yükleme workflow'u aday klasörünü kullanır.
- Yük testi otomatik push tetiklerinden çıkarıldı; yalnızca manuel `RUN_LOAD_TEST` onayıyla çalışır.
- Yayınlama workflow'unda `CHECK_ONLY` doğrulama modu ve ayrı `PUBLISH_FINSOZLUK` yayın onayı var. Yalnızca `main` üzerinde çalışır. Yayın öncesi dosyalar, SEC veri satır sayısı, resmi kur verisi, şirket sayfası sayısı, canonical adresler ve yerel HTML bağlantıları kontrol edilir.

## Otomatik veri güncellemesi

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

**NO-GO — henüz canlıya aktarma.** Temiz aday mevcut canlı sürümle eşleştirildi ve yayın otomasyonu güvenlik kontrolleriyle düzenlendi. Ancak `CHECK_ONLY` workflow testi, tarayıcıda uçtan uca giriş/favori/sözlük/topluluk/yönetim testleri ve Supabase yedekleme/geri yükleme testi henüz çalıştırılmadı. Ana dal ve canlı uygulama korunuyor.
