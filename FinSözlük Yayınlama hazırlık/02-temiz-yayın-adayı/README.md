# FinSözlük — temiz yayın adayı

Bu klasör, **canlı FinSözlük sürümündeki en güncel çalışan uygulama dosyalarından** oluşturulmuştur. Daha eski önizleme kodu ana kaynak olarak kullanılmamıştır.

- Kaynak: `docs/` mevcut üretim sürümü
- Hariç tutulan eski/deneysel alanlar: `docs/preview/` ve `docs/preview-sec/`
- Dosya sayısı: 563
- SEC şirket sayfası: 501
- SEC ana veri dosyası: `site/data.json`
- Resmi piyasa verisi: `site/data/market-data.json`
- En güncel giriş/favori/banner/günlük terim kodları: `site/assets/js/`
- Eski tarayıcı service worker kayıtlarını temizleyen dosya: `site/service-worker.js`

## Yayın güvenliği
- Adayın içeriği, mevcut canlı uygulama dosyalarından kopyalanmıştır; eski önizleme sürümünün daha eski JavaScript/CSS modülleri kullanılmamıştır.
- Eski ve deneysel önizlemeler tam yedekte korunur, bu temiz adayın parçası değildir.
- Yayınlama iş akışı, gerekli dosya/veri/şirket sayfası/SEO ve yerel HTML bağlantı kontrollerini yapmadan canlı `docs/` klasörünü değiştirmez.
- Üretime geçiş yalnızca `main` dalında ve `PUBLISH_FINSOZLUK` açık onayıyla yapılır.
- Supabase canlı veritabanı ve Storage yedeği ayrıca alınmalıdır; GitHub dosya yedeği bunları kapsamaz.
