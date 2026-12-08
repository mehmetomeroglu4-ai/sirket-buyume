# Şirket Büyüme – resmî veri katmanı

## İlkeler
- Hedef evren dünya genelindeki ilk 600 şirket olarak kalır.
- Resmî kaynakla güvenilir kimlik eşleşmesi kurulmadan mevcut veriler değiştirilmez.
- Eksik veri tahmin edilmez; `null` ve kaynak durumu taşınır.
- Piyasa değeri için resmî borsa fiyatı × uygun pay adedi ancak erişim ve yeniden dağıtım lisansı uygunsa kullanılır.

## ABD – SEC EDGAR
`official_sources.py` SEC Company Facts ve SEC ticker/CIK listesini kullanır. API anahtarı gerekmez; SEC kurallarına uygun, gerçek iletişim e-postası içeren User-Agent gerekir.

```bash
export SEC_USER_AGENT="SirketBuyume/1.0 contact: senin-gercek-epostan"
python3 sources/official_sources.py --ticker AAPL
```

İlk adaptör gelir, net kâr, bilanço kalemleri ve nakit akışı metrikleri için XBRL kavramlarını arar. Dönem, bildirim tarihi, form, para birimi, taxonomy/concept ve kaynak URL'sini korur.

**TTM uyarısı:** Bu aşama son bildirilen değeri teşhis etmek içindir. Son dört çeyreğin doğru birleştirilmesi, yıllık raporların ayrıştırılması, yeniden düzenlenen (restated) bildirimler ve akış/bilanço metriklerinin farklı dönem mantığı ayrıca test edilmeden uygulamadaki Earnings verisi değiştirilmemelidir.

## Türkiye – KAP
KAP bildirimleri birincil resmî rapor kaynağıdır. Yüksek hacimli veri servisleri için MKK/Borsa İstanbul erişim ve sözleşme şartları olabilir. Belgelenmemiş bir API veya erişim kısıtlarını aşan scraping varsayılmayacaktır.

## Diğer ülkeler
Dünya çapında tek bir ücretsiz, resmî ve standart finansal API bulunmadığından yerel düzenleyici ve borsa adaptörleri ülke bazında eklenir. IFRS/yerel GAAP kavram eşlemesi ayrı doğrulanır.

## Ortak kaynak izi
Her ölçümde sağlayıcı, kaynak URL'si, çekilme zamanı, dönem başlangıç/bitişi, bildirim tarihi, para birimi/birim, durum ve hesaplama yöntemi saklanır. Durumlar: `verified`, `fallback`, `missing`, `needs_review`.

## Sıradaki adımlar
1. Şirket eşlemesi: mevcut şirket URL/slug → ticker → ISIN → CIK veya yerel kod.
2. SEC verisini kontrollü biçimde mevcut veri üretimine bağlama ve TTM testleri.
3. KAP için erişilebilir raporların kontrollü içe aktarımı.
4. İlk 600 şirket için ülke bazlı kaynak kapsam tablosu.
5. Piyasa verisi lisans/erişim değerlendirmesi.
6. Arayüzde veri kaynağı ve dönem bilgisini gösterme.
7. GitHub Actions üzerinde otomatik testler.
