# Şirket Büyüme — Abonelik Altyapısı

## Kesinleşen ürün kararları

- Platformlar: Web + iOS + Android
- Ürün: Şirket Büyüme Premium
- Ücret hedefi: 99,99 TL / ay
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

## Türkiye'de henüz şirketi olmayan kurucu için sağlayıcı kararı

- İlk web ödeme sağlayıcısı adayı: Paddle (Merchant of Record).
- Paddle'ın resmi desteklenen ülkeler listesinde Türkiye yer almıyor; hesap doğrulama dokümanı bireyler/sole trader'lar için business verification aşamasının zorunlu olmadığını, kimlik doğrulamasının ise gerektiğini belirtiyor.
- Bu nedenle şirket olmadan Paddle başvurusu teknik olarak denenebilir; ancak Türkiye'den bireysel başvurunun kabulü, ödeme alma ve banka hesabına ödeme aktarımı Paddle'ın bireysel hesap incelemesine bağlıdır. Onay alınmadan canlı satış açılmayacak.
- Paddle'ın Merchant of Record rolü müşteri satış vergileri/ödeme süreçlerinin bir kısmını üstlense de Türkiye'de kişinin kendi kazancı için doğabilecek gelir vergisi, beyan ve kayıt yükümlülüklerini otomatik olarak ortadan kaldırdığı varsayılmayacak.
- Düzenli ticari abonelik geliri elde etmeden önce Türkiye'de mali müşavir/vergi dairesi ile uygun mükellefiyet şekli netleştirilecek. iyzico Link ile Ödeme, şirket olmadan sunulabilen bir seçenek olsa da düzenli otomatik abonelik ve sanal POS için uygunluğu ayrıca teyit edilmelidir; iyzico'nun kendi yardım merkezinde sanal POS için şirket belgesi gerektiği belirtiliyor.
- Paddle kabul etmezse veya bireysel ödeme/payout koşulları uygun değilse, şirket kurulduktan sonra Türkiye'de yerel ödeme sağlayıcısı (iyzico/PayTR vb.) alternatifine geçiş için adapter katmanı korunacak.

## Mağaza uyumluluğu

- iOS ve Android uygulamalarında ilgili mağazaların dijital özellik abonelik kuralları ve yerel faturalandırma sistemleri uygulanır.
- Apple App Store Connect'te otomatik yenilenen abonelik ürünü ve StoreKit entegrasyonu gerekir; sunucu bildirimleriyle durum değişiklikleri izlenir.
- Google Play'de dijital abonelikler için genel kural Play Billing kullanılmasıdır; sunucu tarafı satın alma doğrulaması yapılır.
- Web ve mobil satın almalar aynı kullanıcı hesabına bağlanacak; çift satın alma riskini azaltan hesap/abonelik durumu ekranı eklenecek.
- Türkiye mağaza vitrini için uygulama içinden harici web ödeme bağlantısı gösterilmeyecek; mağaza kuralları ve ülke istisnaları yayın öncesinde tekrar kontrol edilecek.

## Güvenlik ve yayın ilkeleri

- Gizli anahtarlar HTML/JavaScript'e, Git deposuna veya herkese açık GitHub Actions değişkenlerine yazılmaz.
- Webhook imzaları ve mağaza satın alma doğrulamaları sunucuda yapılır.
- Kullanıcı arayüzünde Premium kilidi tek başına güvenlik sınırı sayılmaz; ücretli veri/API erişimi sunucu tarafında kontrol edilir.
- İlk geliştirme ve testler ayrı `abonelik-altyapisi` dalında yapılır. `main` ve canlı GitHub Pages ancak testler ve kullanıcı onayı sonrasında değiştirilir.

## Kodlamaya başlamadan önce gereken hesap/işletme doğrulamaları

- Paddle bireysel satıcı başvurusu; kimlik ve adres doğrulaması; Türkiye banka hesabına payout uygunluğunun teyidi.
- RevenueCat projesi ve iOS/Android mağaza bağlantıları.
- Apple Developer / App Store Connect ve Google Play Console erişimi.
- Backend sağlayıcısı ve üretim ortamı seçimi.
- Ürün kimlikleri ve mağaza fiyatları; 99,99 TL hedefi mağazaların fiyat kademelerine göre teyit edilir.
- Canlı satıştan önce Türkiye'deki vergi/mükellefiyet durumu mali müşavirle netleştirilir.

## İlk kabul testleri

- Satın alma sonrası Premium aynı hesapta üç platformda görünür.
- Oturum kapatıp açınca yetki korunur.
- İptal edilen abonelik, ödenmiş dönemin sonuna kadar açık kalır; dönem bitince kapanır.
- İade/geri ödeme ve ödeme başarısızlığı olayları işlenir.
- Restore purchases çalışır.
- Süresi geçmiş/iptal edilmiş/yanlış kullanıcıya ait satın alma Premium açmaz.
- Veri güncelleme iş akışları ve Market Cap/Earnings hesaplamaları değişmeden çalışır.
