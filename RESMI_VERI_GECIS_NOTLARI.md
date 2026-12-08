# Resmî veri kaynaklarına geçiş – geliştirme dalı

Bu dal, mevcut uygulama arayüzünü ve canlı veri akışını değiştirmeden resmî kaynak altyapısını ekler.

- Hedef evren: dünya genelindeki ilk 600 şirket.
- ABD finansal raporları: SEC EDGAR Company Facts.
- Türkiye: KAP bildirimleri; veri servisleri için MKK/Borsa İstanbul erişim şartları gözetilir.
- Diğer ülkeler: yerel düzenleyici ve borsa adaptörleri.
- Piyasa değeri: resmî borsa fiyatı ve pay adedi ancak erişim/yeniden dağıtım lisansı uygunsa.
- Şirket eşlemesi ve dönem doğrulaması tamamlanmadan mevcut veriler otomatik değiştirilmez.

SEC adaptörü bağımsızdır; mevcut `update_data.py` ile henüz entegre değildir. TTM net kâr hesabı için son dört çeyrek akışlarının doğru birleştirilmesi, raporlama takvimi ve yeniden düzenlenen bildirimlerin kontrolü gerekir. SEC_USER_AGENT gerçek iletişim e-postasıyla tanımlanmalıdır.

Ayrıntı: `sources/README.md`.
