# Finansal Geçmiş – özel veri kurulumu

1. Supabase Dashboard'da finsozluk projesini açın.
2. SQL Editor > New query bölümünde `supabase/financial-history-private.sql` dosyasının içeriğini çalıştırın. Bu, özel bir Storage bucket oluşturur ve yalnızca oturum açmış kullanıcılara okuma izni verir.
3. **Önemli:** `service_role` anahtarını kimseye göndermeyin ve GitHub'a koymayın. Yalnızca kendi bilgisayarınızda, terminal ortam değişkeni olarak kullanın.
4. Depoyu bilgisayarınıza alın/güncelleyin ve depo kökünde şu komutu çalıştırın (anahtarı komut geçmişine yazmamak için shell ortam değişkeni olarak tanımlayın):
   ```bash
   export SUPABASE_URL="https://hqiiirazqmqvromdahre.supabase.co"
   read -s SUPABASE_SERVICE_ROLE_KEY
   export SUPABASE_SERVICE_ROLE_KEY
   node scripts/upload-financial-history.mjs
   unset SUPABASE_SERVICE_ROLE_KEY
   ```
5. Komut 1 katalog dosyası ve 5.414 geçmiş dosyasını yükler. Hata sayısı sıfır olmalı.

**Yükleme doğrulanmadan GitHub Pages'teki mevcut JSON dosyalarını silmeyin.** Şu anda bu dosyalar herkese açık olduğundan, özel bucket'a geçiş ve sayfanın özel bucket'tan okuması birlikte devreye alınmalıdır. Kurulum tamamlanınca haber verin; sayfayı giriş zorunlu ve özel bucket'tan veri okuyacak şekilde etkinleştirip public kopyaları kaldıracağız.
