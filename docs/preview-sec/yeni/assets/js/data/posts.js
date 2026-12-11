/**
 * Topluluk içerikleri — prototip için statik örnekler.
 * Gerçek ürünün API'sine geçerken bu dosyanın yerini fetch() alır.
 */
export const POSTS = [
  {
    id: 'nvda-veri-merkezi',
    cat: 'Çeyreklik sonuçlar',
    title: "NVDA'da veri merkezi geliri beklentiyi aştı — marjlar ne diyor?",
    excerpt:
      'Çeyreklik gelir büyümesi güçlü, ancak asıl soru brüt marjın bu seviyede kalıp kalamayacağı. Net marj ve FCF tarafına birlikte bakalım.',
    author: 'Deniz K.',
    handle: '@deniz',
    initials: 'DK',
    time: '12 dk önce',
    replies: 24,
    tickers: ['NVDA'],
    terms: ['netmarj', 'fcf', 'capex'],
    body: [
      'NVDA tarafında veri merkezi segmenti yine ana büyüme motoru. Çeyreklik gelir artışı, şirketin son 12 aylık toplamını yukarı çekiyor; ancak tek çeyreklik sıçramayı yıllık zemine oturtmadan yorumlamak yanıltıcı olur.',
      'Kârlılık tarafında net marj, faaliyet marjının altında kalıyor. Bunun ana nedeni vergi ve faiz dışı kalemler değil; artan üretim ve tedarik yatırımlarının maliyet tarafına yansıması. Capex kalemi büyüdükçe serbest nakit akışının net kâra göre daha dalgalı hareket etmesi normal.',
      'Benim için kritik eşik FCF marjı: Şirket net kâr üretmeye devam ederken FCF tarafında aynı hızı koruyabiliyor mu? Tabloda FCF sekmesine geçip son 12 ay ile çeyreklik trendi yan yana koymanızı öneririm.',
      'Not: Tek çeyrek verisiyle pozisyon almak yerine en az dört çeyreklik trende bakmak, mevsimsellik etkisini azaltıyor.'
    ]
  },
  {
    id: 'googl-fcf',
    cat: 'Şirket analizleri',
    title: 'GOOGL: reklam ve bulut tarafında FCF nasıl şekilleniyor?',
    excerpt:
      'Gelir büyümesi tek başına yeterli değil. Reklam gelirinin nakit üretimi ile bulut yatırımlarının capex yükünü aynı tabloda okuyalım.',
    author: 'Ege T.',
    handle: '@ege',
    initials: 'ET',
    time: '1 sa önce',
    replies: 18,
    tickers: ['GOOGL'],
    terms: ['fcf', 'capex', 'netmarj'],
    body: [
      'Alphabet için iki farklı hikâye aynı anda işliyor: olgun reklam işi güçlü nakit üretiyor, bulut ve yapay zekâ tarafı ise yatırım yoğunluğunu artırıyor. Bu ikisini ayrı ayrı okumadan FCF yorumu eksik kalır.',
      'Reklam tarafında gelir artışı ılımlı ama marj yüksek. Bulut tarafında büyüme daha hızlı; buna karşılık capex ve amortisman yükü de büyüyor. Şirketin toplam FCF’si hâlâ güçlü, ancak marj trendi yatırım döngüsünün neresinde olduğumuzu gösteriyor.',
      'Tabloda FCF sekmesinde FCF marjına, şirket detayında ise çeyreklik net kâr grafiğine bakın. Net kâr ile FCF arasındaki makas açılıyorsa, bunun nedeni büyük ihtimalle yatırım harcamalarıdır.',
      'Özetle: GOOGL’da gelir kalitesi güçlü, fakat FCF’nin sürdürülebilirliği capex disiplinine bağlı. Bu yılın ikinci yarısındaki yatırım açıklamaları belirleyici olacak.'
    ]
  },
  {
    id: 'fcf-neden-onemli',
    cat: 'Sözlük',
    title: 'FCF neden net kârdan daha önemli olabilir?',
    excerpt:
      'Kâr muhasebe kurallarına göre oluşur; nakit ise gerçekten hareket eder. FCF ile net kâr arasındaki farkı üç örnekle açıklıyorum.',
    author: 'Burak S.',
    handle: '@burak',
    initials: 'BS',
    time: '2 sa önce',
    replies: 31,
    tickers: ['MSFT', 'AMZN'],
    terms: ['fcf', 'ocf', 'capex', 'netkar'],
    body: [
      'Net kâr, tahakkuk esasına göre hesaplanır: gelir, nakit tahsil edilmeden önce de kaydedilebilir. Serbest nakit akışı ise işletme nakit akışından capex düşülerek bulunur ve şirketin gerçekten harcayabileceği nakdi gösterir.',
      'Bir şirket yüksek kâr açıklarken alacaklarını hızla büyütüyorsa, kâr kalitesi sorgulanmalıdır. Aynı şirketin işletme nakit akışı kârın gerisinde kalıyorsa, bu bir uyarı işaretidir.',
      'İkinci kontrol noktası capex. Büyüme yatırımı yapan şirketlerde FCF kısa vadede baskılanabilir; bu kötü değildir, ancak yatırımın getirisi takip edilmelidir. Üçüncü nokta ise tek seferlik kalemler: varlık satışı veya dava geliri FCF’yi yapay olarak şişirebilir.',
      'Pratik kural: Net kâr, OCF ve FCF’yi birlikte okuyun. Üçü aynı yöne gitmiyorsa şirketin hikâyesinde açıklanması gereken bir detay var demektir.'
    ]
  },
  {
    id: 'aapl-marj',
    cat: 'Şirket analizleri',
    title: 'AAPL: net marj zirvede mi, yoksa yeni bir denge mi?',
    excerpt:
      'Hizmet gelirlerinin payı arttıkça marj yapısı değişiyor. Ürün ve hizmet karmasını net marj üzerinden okumak için kısa bir çerçeve.',
    author: 'Selin A.',
    handle: '@selin',
    initials: 'SA',
    time: '3 sa önce',
    replies: 12,
    tickers: ['AAPL'],
    terms: ['netmarj', 'gelir', 'ttm'],
    body: [
      'Apple’da donanım satışları hacim olarak dalgalı, hizmet gelirleri ise daha istikrarlı ve marj açısından daha verimli. Bu karışım değiştikçe toplam net marj da yavaşça yukarı kayıyor.',
      'Ancak marj iyileşmesini yalnızca hizmet payına bağlamak eksik olur. Tedarik zinciri maliyetleri, kur etkisi ve ürün karması da aynı dönemde rol oynuyor. Bu nedenle çeyreklik marjı tek başına değil, gelir büyümesiyle birlikte okumak gerekiyor.',
      'Tabloda AAPL’u net marj sütununa göre sıralayıp aynı ölçekteki şirketlerle karşılaştırabilirsiniz. TTM kolonunu kullanmak, farklı mali yıl kapanışlarını dengeliyor.',
      'Benim eşiğim: gelir büyümesi tek haneli olsa bile net marj korunuyorsa, şirket fiyatlama gücünü koruyor demektir. Marj daralırken gelir büyümesi hızlanıyorsa, büyüme için fiyattan feragat ediliyor olabilir.'
    ]
  },
  {
    id: 'ttm-nasil-okunur',
    cat: 'Sözlük',
    title: 'TTM nasıl okunur? Dört çeyreği aynı zemine taşımak',
    excerpt:
      'Şirketlerin mali yıl sonları farklı. TTM, elmayla armudu karşılaştırmamak için en pratik araç; ama nasıl hesaplandığını bilmek şart.',
    author: 'Mert Y.',
    handle: '@mert',
    initials: 'MY',
    time: '5 sa önce',
    replies: 9,
    tickers: ['MSFT'],
    terms: ['ttm', 'gelir', 'netkar'],
    body: [
      'TTM, son dört çeyreğin toplamıdır. Takvim yılı kapanışı ile mali yılı farklı olan şirketleri karşılaştırırken, "son 12 ay" penceresi daha adil bir zemin sağlar.',
      'Hesaplarken en güncel çeyrekten geriye doğru dört çeyrek alınır. Eğer bir çeyrek eksikse veya yeniden düzenlenmişse, TTM değişebilir. Bu yüzden verinin dönem sonu tarihini kontrol etmek önemli.',
      'TTM’nin sınırı: hızlı büyüyen veya mevsimsel şirketlerde geçmiş çeyrekler güncelliğini yitirebilir. Bu durumda çeyreklik değişim trendi ile birlikte okumak gerekir.',
      'Tabloda "Son 12 Ay" etiketini gördüğünüzde, bunun dört çeyreğin toplamı olduğunu ve şirketin bildirim tarihine göre değişebileceğini unutmayın.'
    ]
  },
  {
    id: 'pazar-nabzi',
    cat: 'Makro',
    title: 'Kâr eden şirket sayısı artıyor: tablonun genişliği ne söylüyor?',
    excerpt:
      'Endeks seviyesinden bağımsız olarak, SEC verisinde kâr eden şirketlerin oranına bakmak piyasanın iç sağlığını gösteriyor.',
    author: 'Deniz K.',
    handle: '@deniz',
    initials: 'DK',
    time: '1 gün önce',
    replies: 16,
    tickers: [],
    terms: ['netkar', 'netmarj'],
    body: [
      'Piyasa yorumlarında genellikle endeks getirisi konuşulur; oysa kâr eden şirketlerin oranı, yükselişin ne kadar geniş bir tabana yayıldığını gösterir.',
      'Veri setimizde kâr eden ve zarar eden şirket sayısını karşılaştırdığımızda, toparlanmanın belirli sektörlerle sınırlı kalmadığını görüyoruz. Yine de medyan büyümenin ortalamanın altında kalması, büyük şirketlerin toplamı yukarı çektiğini ima ediyor.',
      'Bu nedenle toplam net kâr ile medyan büyümeyi birlikte izlemek gerekiyor. İlki piyasanın büyüklüğünü, ikincisi tipik şirketin deneyimini anlatır.',
      'Piyasalar sayfasındaki nabız kartı bu iki metriği yan yana getiriyor; oradan şirket tablosuna geçip filtrelere bakabilirsiniz.'
    ]
  },
  {
    id: 'tsla-buyume',
    cat: 'Çeyreklik sonuçlar',
    title: 'TSLA: gelir büyümesi ile marj arasındaki denge',
    excerpt:
      'Hacim büyümesi fiyat indirimleriyle geliyorsa, net marj bunu er ya da geç gösterir. Çeyreklik tabloda nelere bakmalı?',
    author: 'Ege T.',
    handle: '@ege',
    initials: 'ET',
    time: '2 gün önce',
    replies: 21,
    tickers: ['TSLA'],
    terms: ['gelir', 'netmarj', 'fcf'],
    body: [
      'Otomotiv tarafında hacim büyümesi tek başına olumlu bir sinyal değil; bunun hangi fiyatlama ile elde edildiğine bakmak gerekiyor. Gelir artarken net marj daralıyorsa, büyümenin maliyeti var demektir.',
      'TSLA özelinde enerji depolama ve hizmet gelirleri, otomotiv marjındaki dalgalanmayı kısmen dengeleyebiliyor. Ancak toplam net marj hâlâ ağırlıklı olarak araç satışlarına bağlı.',
      'FCF tarafında capex yoğunluğu belirleyici. Fabrika yatırımları sürerken FCF’nin net kârdan düşük olması normal; önemli olan yatırım dönemi sonunda nakit üretiminin toparlanması.',
      'Çeyreklik sekmesinde son çeyrek değişimine, şirket detayında ise dört çeyreklik net kâr grafiğine bakın. Tek çeyreklik sıçramalar yerine trendin yönü daha bilgilendirici.'
    ]
  }
];

export const POST_BY_ID = Object.fromEntries(POSTS.map(p => [p.id, p]));

export const POST_CATS = ['Tümü', ...new Set(POSTS.map(p => p.cat))];
