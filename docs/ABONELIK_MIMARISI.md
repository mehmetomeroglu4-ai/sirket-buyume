# Şirket Büyüme — Abonelik Altyapısı

## Kesinleşen ürün kararları

- Platformlar: Web + iOS + Android
- Ürün: Şirket Büyüme Premium
- Ücret: 99,99 TL / ay (Türkiye mağaza fiyatı hedefi)
- Ücretsiz deneme: Yok
- Yenileme: Otomatik aylık yenileme
- Tek kullanıcı hesabı: Web, iOS ve Android'de aynı Premium erişimi
- Üretim veri uygulaması: Abonelik geliştirmesi sırasında korunacak; Market Cap / Earnings veri akışına müdahale edilmeyecek.

## Mevcut uygulama

- Repository: mehmetomeroglu4-ai/sirket-buyume
- Üretim dalı: main
- GitHub Pages: main / docs
- Mevcut uygulama: statik HTML/JavaScript PWA; veri üretimi Python ve GitHub Actions üzerinden.
- Bu yapı tek başına güvenli kimlik doğrulama, ödeme doğrulama veya abonelik yetkilendirmesi sağlamaz.

## Önerilen hedef mimari

1. Kullanıcı kimliği ve oturum: sunucu taraflı kimlik sağlayıcı (Supabase Auth veya eşdeğeri).
2. Abonelik hakları: RevenueCat üzerinde tek entitlement: `premium`.
3. iOS: Apple StoreKit otomatik yenilenen aylık abonelik.
4. Android: Google Play Billing otomatik yenilenen aylık abonelik.
5. Web: Paddle Billing üzerinden aylık web aboneliği; Paddle satın alımları RevenueCat'e senkronize edilerek aynı `premium` hakkını açar.
6. Sunucu: satın alma olaylarını doğrular, kullanıcı hesabıyla eşleştirir ve istemciye yalnızca doğrulanmış erişim durumunu verir.
7. İptal, ödeme başarısızlığı, iade, süre sonu ve geri yükleme olayları abonelik durumuna yansıtılır.

## Mağaza uyumluluğu

- iOS ve Android uygulamalarında ilgili mağazaların dijital özellik abonelik kuralları ve yerel faturalandırma sistemleri uygulanır.
- Türkiye App Store vitrini için uygulama içinden harici web ödeme bağlantısı gösterilmeyecek; web satın alma akışı web sitesinde sunulacak. Mağaza kuralları ülke/vitrin bazında ayrıca kontrol edilecek.
- Web ve mobil satın almalar aynı kullanıcı hesabına bağlanacak; çift satın alma riskini azaltan hesap/abonelik durumu ekranı eklenecek.

## Güvenlik ve yayın ilkeleri

- Gizli anahtarlar HTML/JavaScript'e, Git deposuna veya herkese açık GitHub Actions değişkenlerine yazılmaz.
- Webhook imzaları ve mağaza satın alma doğrulamaları sunucuda yapılır.
- Kullanıcı arayüzünde Premium kilidi tek başına güvenlik sınırı sayılmaz; ücretli veri/API erişimi sunucu tarafında kontrol edilir.
- İlk geliştirme ve testler ayrı `abonelik-altyapisi` dalında yapılır. `main` ve canlı GitHub Pages ancak testler ve kullanıcı onayı sonrasında değiştirilir.

## Kodlamaya başlamadan önce gereken hesap/işletme doğrulamaları

- Web satışında Paddle satıcı hesabı açılışı ve Türkiye'deki işletme/şahıs şirketi bilgilerinin kabulü.
- RevenueCat projesi ve iOS/Android mağaza bağlantıları.
- Apple Developer / App Store Connect ve Google Play Console erişimi.
- Backend sağlayıcısı ve üretim ortamı seçimi.
- Ürün kimlikleri ve mağaza fiyatları; 99,99 TL hedefi mağazaların fiyat kademelerine göre teyit edilir.

## İlk kabul testleri

- Satın alma sonrası Premium aynı hesapta üç platformda görünür.
- Oturum kapatıp açınca yetki korunur.
- İptal edilen abonelik, ödenmiş dönemin sonuna kadar açık kalır; dönem bitince kapanır.
- İade/geri ödeme ve ödeme başarısızlığı olayları işlenir.
- Restore purchases çalışır.
- Süresi geçmiş/iptal edilmiş/yanlış kullanıcıya ait satın alma Premium açmaz.
- Veri güncelleme iş akışları ve Market Cap/Earnings hesaplamaları değişmeden çalışır.
