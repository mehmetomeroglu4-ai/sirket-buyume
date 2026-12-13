const STORAGE_KEY = 'finsozluk_lang';
const WORDS = {
  'Piyasalar':'Markets','Şirketler':'Companies','Sözlük':'Glossary','Topluluk':'Community','Finansal Geçmiş':'Financial History',
  'Veri terminali':'Data Terminal','Üyelere özel':'Members Only','ABD Şirket Listesine dön':'Back to U.S. Companies',
  'Favorilerim':'My Favorites','CSV indir':'Download CSV','Genel bakış':'Overview','Çeyreklik':'Quarterly','Kâr edenler':'Profitable',
  'Zarar edenler':'Loss-making','Tümü':'All','FCF pozitif':'Positive FCF','Listelenen şirket':'Listed Companies','Toplam net kâr':'Total Net Income',
  'Medyan büyüme':'Median Growth','Son 12 ay · tüm şirketler':'Last 12 months · all companies','Yıllık net kâr değişimi':'Annual net income change',
  'Şirket veya terim ara…':'Search companies or terms…','Şirket, ticker veya terim ara':'Search companies, ticker or term',
  'Filtreler':'Filters','Görünüm':'View','Son güncelleme':'Last updated','Veri güncel':'Data up to date',
  'Şirket listesi':'Company List','Şirket ara ve ekle':'Search and add a company','Şirket adı veya sembol':'Company name or ticker',
  'Karşılaştırmaya ekle':'Add to comparison','Dönem':'Period','Finansal gösterge':'Financial Metric','Ciro':'Revenue',
  'Brüt kâr':'Gross Profit','Faaliyet kârı':'Operating Income','Net kâr':'Net Income','Faaliyet nakit akışı':'Operating Cash Flow',
  'Serbest nakit akışı':'Free Cash Flow','Toplam varlıklar':'Total Assets','Toplam yükümlülükler':'Total Liabilities',
  'Özkaynak':'Shareholders’ Equity','Nakit':'Cash','Toplam borç':'Total Debt','Brüt kâr marjı':'Gross Margin',
  'Faaliyet marjı':'Operating Margin','Net kâr marjı':'Net Margin','10 yıl':'10 years','15 yıl':'15 years','20 yıl':'20 years',
  'Yükleniyor…':'Loading…','Yükleniyor':'Loading','Sonuç yok. Başka bir kelime deneyin.':'No results. Try another search.',
  'Henüz veri yok.':'No data yet.','Veri bulunamadı.':'No data found.','Giriş yap':'Log in','Çıkış yap':'Log out',
  'Hesap oluştur':'Create account','Üye girişi gerekli':'Member login required','E-posta':'Email','Şifre':'Password',
  'Şifremi unuttum':'Forgot password','Profilim':'My Profile','Yönetim paneli':'Admin Panel','Koyu tema':'Dark Theme',
  'Açık tema':'Light Theme','Temayı değiştir':'Toggle theme','Menüyü aç':'Open menu','Bildirimler':'Notifications',
  'Tümünü okundu işaretle':'Mark all as read','Henüz bildirimin yok.':'You have no notifications yet.',
  'Bildirimler yükleniyor…':'Loading notifications…','Bildirimler şu anda alınamıyor.':'Notifications are unavailable right now.',
  'Bir üye':'A member','gönderini beğendi.':'liked your post.','gönderine yorum yaptı.':'commented on your post.',
  'Topluluk gönderisi':'Community post','Klasik görünüm':'Classic view','Yatırım tavsiyesi değildir':'Not investment advice',
  'Sonuç bulunamadı':'No results found','Daha fazla yükle':'Load more','Daha fazla göster':'Show more',
  'Yeni gönderi':'New post','Gönderi oluştur':'Create post','Gönder':'Post','Yorum yaz':'Write a comment',
  'Yorumlar':'Comments','Beğen':'Like','Beğeniyi kaldır':'Unlike','Paylaş':'Share','Kaydet':'Save','Düzenle':'Edit',
  'Sil':'Delete','İptal':'Cancel','Kaydet':'Save','Güncelle':'Update','Ara':'Search','Filtrele':'Filter',
  'Kategori':'Category','Açıklama':'Description','Formül':'Formula','Nasıl yorumlanır':'How to interpret',
  'İlişkili terimler':'Related terms','Günün terimi':'Term of the day','Tüm terimler':'All terms',
  'Terim ara':'Search terms','Terim bulunamadı':'Term not found','Terim ekle':'Add term',
  'Finansal Geçmiş alanına erişmek için mevcut FinSözlük hesabınızla giriş yapın.':'Log in with your existing FinSözlük account to access Financial History.',
  'Şirketlerin yıllık finansal performansını inceleyin ve en fazla dört şirketi aynı grafikte karşılaştırın.':'Explore companies’ annual financial performance and compare up to four companies on one chart.',
  'Bu alan yalnızca üyelere açıktır.':'This area is available to members only.','Erişim reddedildi':'Access denied',
  'Üye bulunamadı.':'Member not found.','Henüz kayıt yok.':'No records yet.','Henüz gönderi yok.':'No posts yet.',
  'Henüz yorum yok.':'No comments yet.','Henüz terim yok.':'No terms yet.','İçerikler yükleniyor…':'Loading content…',
  'Bildirim yok.':'No notifications.','Yenile':'Refresh','Bekliyor':'Pending','İncelendi':'Reviewed',
  'İşlem yapıldı':'Action taken','Reddedildi':'Dismissed','Yayında':'Published','Taslak':'Draft',
  'Aktif':'Active','Pasif':'Inactive','Sponsorlu':'Sponsored','Sponsorlu değil':'Not sponsored',
  'Banner ekle':'Add banner','Yeni banner':'New banner','Banner düzenle':'Edit banner','Banner görseli':'Banner image',
  'Hedef bağlantı':'Destination URL','Yayın türü':'Ad type','Yayın türü seçin…':'Select ad type…',
  'Konum':'Placement','Başlangıç':'Start date','Bitiş':'End date','Yayında olsun':'Publish',
  'Tüm site – üst yatay':'Site-wide – top horizontal','Tüm site – alt yatay':'Site-wide – bottom horizontal',
  'Tüm site – sol dikey':'Site-wide – left vertical','Tüm site – sağ dikey':'Site-wide – right vertical',
  'Ana sayfa üst':'Homepage – top','Ana sayfa yan panel':'Homepage – sidebar','Topluluk':'Community','Sözlük':'Glossary',
  'Yönetim':'Administration','Genel bakış':'Overview','Reklam alanları':'Ad placements','Üyeler ve roller':'Members and roles',
  'Topluluk ve moderasyon':'Community and moderation','Sözlük içerikleri':'Glossary content','Duyurular':'Announcements',
  'Site ayarları':'Site settings','İşlem kayıtları':'Activity log','Siteye dön':'Back to site',
  'Genel site bilgileri':'General site information','Site adı':'Site name','Site açıklaması':'Site description',
  'İletişim e-postası':'Contact email','Üyelik ve giriş':'Membership and login','Yeni üye kaydına izin ver':'Allow new registrations',
  'Google ile girişe izin ver':'Allow Google sign-in','Topluluk yalnızca üyelere açık olsun':'Make community members-only',
  'Yeni gönderi oluşturmayı aç':'Allow new posts','Yorum yapmayı aç':'Allow comments',
  'İçerik ve reklam':'Content and advertising','Sözlük alanını ziyaretçilere göster':'Show glossary to visitors',
  'Duyuruları göster':'Show announcements','Reklam banner alanlarını göster':'Show banner ads',
  'Görünüm ve dil':'Appearance and language','Varsayılan dil':'Default language','Türkçe':'Turkish',
  'Bakım modu':'Maintenance mode','Bakım modunu etkinleştir':'Enable maintenance mode',
  'Tüm ayarları kaydet':'Save all settings','Varsayılanları yükle':'Load defaults',
  'Ayarlar yükleniyor…':'Loading settings…','Ayarlar yüklendi.':'Settings loaded.',
  'Ayarlar başarıyla kaydedildi.':'Settings saved successfully.','Kaydediliyor…':'Saving…',
  'Kaydedilemedi:':'Could not save:','Yüklenemedi:':'Could not load:',
  'Yönetim paneline erişilemiyor.':'Admin panel unavailable.','Giriş yapmak için hesabınızı kullanın.':'Use your account to log in.',
  'Hata oluştu.':'An error occurred.','Tekrar deneyin.':'Please try again.',
  'Resmî veri':'Official data','Resmî piyasa verileri':'Official market data','Kaynak veriler yükleniyor':'Loading source data',
  'Son kontrol':'Last checked','Yükseldi':'Up','Düştü':'Down','Veri tarihi':'Data date',
  'Son başarılı kayıt, güncel olmayabilir':'Last successful record; may not be current',
  'Piyasa verisi şu anda alınamıyor':'Market data is currently unavailable',
  'Yatırım tavsiyesi değildir':'Not investment advice','Son güncelleme ·':'Last updated ·',
  'Şirket':'Company','Şirket adı':'Company name','Sembol':'Ticker','Piyasa':'Market',
  'Gelir':'Revenue','Net kâr marjı':'Net profit margin','Büyüme':'Growth','Değişim':'Change',
  'Yıllık':'Annual','Çeyreklik':'Quarterly','Dönemsel':'Period','Kaynak':'Source',
  'Finansal veriler':'Financial data','Grafik':'Chart','Tablo':'Table','Yıl':'Year',
  'Endeks':'Index','Karşılaştırma':'Comparison','Karşılaştır':'Compare','Şirket ekle':'Add company',
  'Şirket çıkar':'Remove company','En fazla dört şirket ekleyebilirsiniz.':'You can add up to four companies.',
  'Şirket bulunamadı.':'Company not found.','Veri yüklenemedi.':'Data could not be loaded.',
  'Bu işlem tamamlanamadı.':'This action could not be completed.',
  'Kullanıcı adı':'Username','Görünen ad':'Display name','Kısa biyografi':'Short bio',
  'Profilini düzenle':'Edit profile','Profili kaydet':'Save profile','Hesabım':'My account',
  'Yeni terim':'New term','Terimi düzenle':'Edit term','Terim adı':'Term name',
  'Kısaltma':'Abbreviation','Açıklama':'Description','Formül':'Formula','Yayınla':'Publish',
  'Duyuru oluştur':'Create announcement','Yeni duyuru':'New announcement','Duyuruyu düzenle':'Edit announcement',
  'Başlık':'Title','İçerik':'Content','Herkes':'Everyone','Üyeler':'Members',
  'Güvenlik nedeniyle bu alan yalnızca yöneticilere açıktır.':'For security reasons, this area is available to administrators only.',
  'Önceki reklam':'Previous ad','Sonraki reklam':'Next ad','Reklam alanını kapat':'Close ad placement',
  'Reklam':'Advertisement','Reklam alanı':'Ad placement','Sponsorlu içerik':'Sponsored content',
  'Mobil akış içi sponsorlu kart':'Mobile in-feed sponsored card',
  'Mobil akış içi sponsorlu kart yalnızca 900 px ve altındaki ekranlarda görünür. Masaüstünde sol/sağ dikey banner yerleşimlerini kullanın.':'Mobile in-feed sponsored cards appear only on screens 900 px wide or narrower. Use left/right vertical banner placements on desktop.',
  'Arama önerileri':'Search suggestions','Arama sonuçları':'Search results','Tümü göster':'Show all',
  'Veri kapsamı':'Data coverage','Listelenen şirket':'Listed companies','SEC kaydı tarandı':'SEC filings scanned',
  'Son 12 ay · tüm şirketler':'Last 12 months · all companies','Yıllık net kâr değişimi':'Annual net income change',
  'Kâr':'Profit','Zarar':'Loss','Pozitif':'Positive','Negatif':'Negative','Güncelleme tarihi':'Updated',
  'Yardım':'Help','Gizlilik':'Privacy','Koşullar':'Terms','İletişim':'Contact',
  'Geri dön':'Go back','Devam et':'Continue','Tamam':'OK','Evet':'Yes','Hayır':'No'
};

Object.assign(WORDS, {
  'Değişim':'Change','Son çeyrek':'Latest Quarter','Çeyreklik değişim':'Quarter-over-quarter change',
  'FCF marjı':'FCF Margin','Nakit akışı':'Cash Flow','Yıllık değişim':'Year-over-year change',
  'Önceki sayfa':'Previous page','Şirket':'Company','Ülke':'Country','Değişim (%)':'Change (%)',
  'Net kâr verisi bulunamadı.':'Net income data not found.','Gelir büyümesi verisi bulunamadı.':'Revenue growth data not found.',
  'FCF verisi bulunamadı.':'FCF data not found.','Zarar eden şirket bulunamadı.':'No loss-making companies found.',
  'Marj verisi bulunamadı.':'Margin data not found.','FCF marjı verisi bulunamadı.':'FCF margin data not found.',
  'Terimler arası gezinme':'Browse related terms','Bu metrik için yeterli veri bulunan şirket yok.':'No companies have sufficient data for this metric.',
  'Dönem tanımı olduğu için şirket sıralaması üretilmez.':'Company rankings are not generated for period-based definitions.',
  'Şirket analizleri':'Company Analysis','Çeyreklik sonuçlar':'Quarterly Results','Yatırım fikirleri':'Investment Ideas',
  'Yeni gönderi oluşturma şu anda kapalı.':'Creating new posts is currently disabled.','Gönderiliyor…':'Posting…',
  'Gönderi oluşturulamadı:':'Could not create post:','Gönderin yayınlandı.':'Your post has been published.',
  'Uygunsuz içerik':'Inappropriate content','Yanıltıcı bilgi':'Misleading information','Diğer':'Other',
  'Bildirim gönderilemedi. Veritabanı kurulumu tamamlanmış mı kontrol edin.':'Could not submit report. Please check the database setup.',
  'Aramanla eşleşen gönderi bulunamadı.':'No posts match your search.','İlk gönderiyi sen yaz.':'Be the first to post.',
  'Topluluk servisine ulaşılamadı. Sayfayı yenileyin.':'Could not reach the community service. Refresh the page.',
  'Gönderiler yüklenemedi. Sayfayı yenileyin.':'Could not load posts. Refresh the page.',
  'İstek zaman aşımına uğradı':'The request timed out','Henüz yayınlanmış konu yok.':'No topics have been published yet.',
  'Topluluk gönderileri yükleniyor…':'Loading community posts…',
  'Topluluk servisine şu anda bağlanılamıyor. Lütfen daha sonra tekrar deneyin.':'The community service is unavailable right now. Please try again later.',
  'Ana sayfa topluluk önizlemesi yüklenemedi':'Could not load the homepage community preview',
  'Topluluk gönderileri şu anda yüklenemiyor. Lütfen daha sonra tekrar deneyin.':'Community posts cannot be loaded right now. Please try again later.',
  'Topluluk oturum hazırlığı başarısız':'Community session initialization failed',
  'Topluluk şu anda yüklenemiyor. Lütfen daha sonra tekrar deneyin.':'The community is unavailable right now. Please try again later.',
  'Gönderi yüklenemedi.':'Could not load post.','Bu gönderi bulunamadı ya da silinmiş.':'This post could not be found or has been deleted.',
  'Yönetici · Sil':'Admin · Delete','Yönetici · Gönderiyi sil':'Admin · Delete post','Yanıtlar':'Replies',
  'Yanıtını yaz…':'Write your reply…','Yanıt yazmak için giriş yap':'Log in to reply','Yanıtla':'Reply',
  'Yorum yapma özelliği şu anda kapalı.':'Comments are currently disabled.','Beğeni kaydedilemedi.':'Could not save like.',
  'Gönderi silinsin mi?':'Delete this post?','Yanıt gönderilemedi.':'Could not send reply.',
  'Bu gönderide şirket etiketi yok. Metne $NVDA gibi yazarak etiketleyebilirsin.':'This post has no company tag. Add one by typing a ticker such as $NVDA.',
  'Topluluk üyelere özeldir. Görüntülemek için giriş yapın.':'The community is members-only. Log in to view it.',
  'Profil yüklenemedi.':'Could not load profile.','Profil başlangıç kaydı yapılamadı':'Could not create profile record',
  'Bu üye profili bulunamadı.':'This member profile could not be found.','Henüz biyografi eklenmemiş.':'No bio has been added yet.',
  'Profili düzenle':'Edit profile','Takibi bırak':'Unfollow','Takip işlemi yapılamadı. Veritabanı kurulumu tamamlanmış mı kontrol edin.':'Could not update follow status. Please check the database setup.',
  'Takipten çıkarıldın.':'You unfollowed this member.','Üye takip ediliyor.':'Following member.',
  'Kullanıcı adı 3-20 karakter olmalı; yalnızca İngilizce harf, rakam ve _ kullanılabilir.':'Username must be 3–20 characters and may contain only English letters, numbers, and _.',
  'Bu kullanıcı adı zaten alınmış. Başka bir kullanıcı adı deneyin.':'This username is already taken. Try another one.',
  'Kullanıcı adı güncellenemedi. Lütfen tekrar deneyin.':'Could not update username. Please try again.',
  'Kullanıcı adı oturum bilgisine aktarılamadı:':'Could not update username in session:',
  'Profil güncellendi.':'Profile updated.','Bu alan yalnızca yetkili moderatör hesaplarına açıktır.':'This area is available only to authorized moderator accounts.',
  'Bildirimler alınamadı. Veritabanı kurulumunu kontrol edin.':'Could not load reports. Please check the database setup.',
  'GÖNDERİ':'POST','Ek açıklama yok.':'No additional details.','Güncellenemedi':'Could not update',
  'Banner tablosu bulunamadı. Önce yönetim veritabanı kurulumunu çalıştırın.':'Banner table not found. Run the admin database setup first.',
  'Görsel yok':'No image','Henüz görsel seçilmedi':'No image selected',
  'Geçersiz dosya. PNG, JPG veya WebP ve en fazla 5 MB yükleyin.':'Invalid file. Upload PNG, JPG, or WebP up to 5 MB.',
  'Lütfen bir banner görseli seçin.':'Please select a banner image.',
  'Finans dünyasının bilgi ve paylaşım platformu':'A knowledge and community platform for finance',
  'Sitemiz kısa süreli bakım çalışması nedeniyle geçici olarak hizmet veremiyor.':'Our site is temporarily unavailable due to scheduled maintenance.',
  'Varsayılan tema':'Default theme','Açık':'Light','Varsayılan site tercihleri.':'Default site preferences.',
  'Bakım modu mesajı':'Maintenance message','Ayarlar okunamadı:':'Could not read settings:',
  'Tüm alanlar varsayılan değerlere döndürülsün mü?':'Restore default values for all fields?',
  'Varsayılan değerler yüklendi. Kalıcı olması için Kaydet’e basın.':'Default values loaded. Press Save to apply them.',
  'İşlem kayıtları alınamadı. SQL kurulumunu kontrol edin.':'Could not load activity log. Check the SQL setup.',
  'E-posta veya kullanıcı ara':'Search email or username','Üye listesi alınamadı:':'Could not load member list:',
  'Kendi hesabınızın rolünü değiştiremezsiniz veya bu hesap için Süper Admin yetkisi gerekir.':'You cannot change your own role; this account requires Super Admin privileges.',
  'Engeli kaldır':'Remove restriction','Erişimi engelle':'Block access','Üye bulunamadı.':'Member not found.',
  'Bu üyenin rolü değiştirilsin mi?':'Change this member’s role?','Rol güncellenemedi:':'Could not update role:',
  'Üyenin erişim engeli kaldırılsın mı?':'Remove this member’s access restriction?','Bildirimler alınamadı:':'Could not load reports:',
  'Açıklama yok':'No description','Yönetici · Gönderiyi sil':'Admin · Delete post',
  'Yönetim paneline erişilemiyor.':'Admin panel unavailable.',
  'Bu panel yalnızca admin veya super_admin rolüne atanmış hesaplara açıktır.':'This panel is available only to accounts with the admin or super_admin role.',
  'Devam etmek için yönetici hesabıyla giriş yapın.':'Log in with an administrator account to continue.',
  'Önceki güncellemeye göre yükseldi':'Increased since the previous update',
  'Önceki güncellemeye göre artış':'Increase since the previous update',
  'Önceki güncellemeye göre düştü':'Decreased since the previous update',
  'Önceki güncellemeye göre düşüş':'Decrease since the previous update',
  'Resmî döviz, kıymetli maden ve petrol verileri':'Official currency, precious metals, and oil data',
  'Resmî piyasa verisi henüz yayımlanmadı':'Official market data has not been published yet',
  'Bildirimleri görmek için giriş yap.':'Log in to view notifications.',
  'Menüyü kapat':'Close menu','Hesap menüsü kullanıcı adı okunamadı:':'Could not read username for account menu:',
  'Görüntülemek için giriş yapın.':'Log in to view this content.',
  'Önceki reklam':'Previous ad','Sonraki reklam':'Next ad','Reklam alanını kapat':'Close ad placement'
});

Object.assign(WORDS, {
  'Ana menü':'Main menu','Tanımı aç':'Open definition','Tüm terimler':'All terms',
  'Terim ara':'Search terms','Terim bulunamadı':'Term not found',
  'Detayları görüntüle':'View details','Filtreleri temizle':'Clear filters',
  'Tüm filtreleri temizle':'Clear all filters','Sayfa başına':'Per page',
  'Aramanızla eşleşen kayıt bulunamadı.':'No matching records found.',
  'Veriler yükleniyor…':'Loading data…','Veri alınamadı.':'Could not retrieve data.',
  'Bir hata oluştu.':'Something went wrong.','Lütfen tekrar deneyin.':'Please try again.',
  'Henüz içerik yok.':'No content yet.','İçerik bulunamadı.':'Content not found.',
  'Giriş yap / Kayıt ol':'Log in / Sign up','Kayıt ol':'Sign up',
  'Hesap':'Account','Hesap menüsü':'Account menu',
  'Bildirimi gönder':'Submit report','İçeriği bildir':'Report content',
  'Bildirim nedeni':'Reason for report','Açıklama (isteğe bağlı)':'Details (optional)',
  'Kısaca açıklayın…':'Briefly describe…','Yorum gönder':'Submit comment',
  'Yanıt gönder':'Submit reply','Takip et':'Follow','Takipçiler':'Followers',
  'Takip edilenler':'Following','Şirketleri karşılaştır':'Compare companies',
  'Karşılaştırma listesi':'Comparison list','Grafik yükleniyor…':'Loading chart…',
  'Grafik verisi bulunamadı.':'Chart data not found.',
  'Yıllık finansal veriler':'Annual financial data',
  'Çeyreklik finansal veriler':'Quarterly financial data',
  'Gelir tablosu':'Income statement','Bilanço':'Balance sheet',
  'Nakit akış tablosu':'Cash flow statement',
  'Mobil akış içi sponsorlu kart':'Mobile in-feed sponsored card',
  'Mobil akış içi sponsorlu kart yalnızca 900 px ve altındaki ekranlarda görünür. Masaüstünde sol/sağ dikey banner yerleşimlerini kullanın.':'The mobile in-feed sponsored card appears only on screens 900 px wide or narrower. Use left/right vertical banners on desktop.',
  'Site dili':'Site language','Sonuçları göster':'Show results',
  'Sonuçları temizle':'Clear results',
  'Sözlük alanı ziyaretçilere kapalı.':'The glossary is not available to visitors.',
  'Terimleri görüntülemek için giriş yapın.':'Log in to view terms.',
  'Genel sohbet':'General discussion','Şirket analizleri':'Company analysis',
  'Çeyreklik sonuçlar':'Quarterly results','Yatırım fikirleri':'Investment ideas',
  'şimdi':'just now','dk önce':'min ago','sa önce':'hr ago','gün önce':'days ago'
});

Object.assign(WORDS, {
  'Veri terminali':'Data Terminal','Veriye dayalı tartışma':'Data-driven discussion',
  'Çeyreklik sonuçlar, FCF ve marjlar üzerine notlar.':'Notes on quarterly results, FCF, and margins.',
  'İddia değil, tablodaki veriye dayanan analizler.':'Evidence-based analysis, not speculation.',
  'Yeni gönderi':'New post','Sırala':'Sort','En yeni':'Newest',
  'En çok etkileşim':'Most engaged','Bu hafta özet':'This week at a glance',
  'yazar':'authors','gönderi':'posts','yanıt':'replies','Topluluk kuralları':'Community guidelines',
  'Gönderini tablodaki bir metrik veya dönemle ilişkilendir.':'Link your post to a metric or period in the data table.',
  'Yatırım tavsiyesi verme; veri ve yöntem paylaş.':'Do not give investment advice; share data and methodology.',
  'Kaynağı belirt, kişisel saldırıdan kaçın.':'Cite your sources and avoid personal attacks.',
  'Popüler terimler':'Popular terms','Veriye dön':'Back to data',
  'Finans Sözlüğü':'Financial Glossary','kategori':'categories','Şirket finansallarını okurken karşılaşacağın temel kavramlar.':'Key concepts you will encounter when reading company financial statements.',
  'Terimleri Türkçe veya İngilizce adlarıyla ara; formülleri, yorumları ve ilişkili kavramları incele.':'Search terms by their Turkish or English names; explore formulas, interpretations, and related concepts.',
  'Şirket tablosu':'Company table','Çeyreklik tablo':'Quarterly table',
  'Bu sayfa eğitim amaçlıdır; yatırım tavsiyesi değildir.':'This page is for educational purposes and does not constitute investment advice.',
  'Tanımlar genel kabul gören biçimleri özetler.':'Definitions summarize generally accepted forms.',
  'Şirketler ve veri sağlayıcılar bazı metrikleri farklı yöntemlerle hesaplayabilir.':'Companies and data providers may calculate some metrics using different methods.',
  'Karşılaştırma yaparken kullanılan tanımı, dönemi ve kaynağı kontrol et.':'Check the definition, period, and source when making comparisons.',
  'Sözlükten tabloya':'From glossary to table',
  'Bir terimi öğrendikten sonra şirketlerin finansal sonuçlarını aynı ölçütlerle karşılaştır.':'After learning a term, compare companies’ financial results using the same metrics.',
  'Doğrudan terim bağlantısı':'Direct term link','Her terimin kendi bağlantısı vardır.':'Every term has its own link.',
  'Örneğin #t53 Serbest Nakit Akışı bağlantısını paylaşabilirsin.':'For example, you can share the Free Cash Flow link #t53.',
  'Özgün içerikler:':'Original content:','SEC ve üçüncü taraf içerikler hariçtir':'excluding SEC and third-party content',
  'Gönderideki şirketler':'Companies in this post','Diğer gönderiler':'Other posts',
  'Üye profili':'Member profile','İçerik bildirimleri':'Content reports',
  'Üyeler tarafından bildirilen gönderi ve yorumları inceleyin.':'Review posts and comments reported by members.',
  'Şirketlerin yıllık finansal performansını inceleyin ve en fazla dört şirketi aynı grafikte karşılaştırın.':'Explore companies’ annual financial performance and compare up to four companies on one chart.',
  'Finansal performans':'Financial performance','Yıllık karşılaştırma':'Annual comparison',
  'İlk yıl = 100':'First year = 100','Mali yıl bitiş tarihleri esas alınır.':'Fiscal year-end dates are used.',
  'SEC’te bulunmayan değerler tahmin edilmez.':'Values not available in SEC filings are not estimated.',
  'Şirketler':'Companies','Kâr eden şirketlerin oranı':'Share of profitable companies',
  'Piyasa nabzı':'Market pulse','En büyük net kâr':'Largest net income',
  'En hızlı gelir büyümesi':'Fastest revenue growth','Geliri $1 Mr üzeri şirketler':'Companies with revenue above $1B',
  'Tabloda gör':'View in table','FCF liderleri':'FCF leaders',
  'Son 12 ay serbest nakit akışı':'Last 12 months free cash flow',
  'En yüksek net marj':'Highest net margin','En yüksek FCF marjı':'Highest FCF margin',
  'FCF / gelir · son 12 ay':'FCF / revenue · last 12 months',
  'En büyük zarar':'Largest loss','Son 12 ay net kâr · USD':'Last 12 months net income · USD',
  'Şirket tablosu Veri kapsamı':'Company table Data coverage',
  'FCF pozitif oranı':'Positive FCF ratio','kâr eden':'profitable','zarar eden':'loss-making',
  'Arama veya filtreyi değiştirerek tekrar deneyin.':'Try changing your search or filters.',
  'Bilgi:':'Note:','Banka, sigorta, kredi, menkul kıymet ve diğer finans şirketlerinde işletme nakit akışı − yatırım harcaması hesabı karşılaştırılabilir bir FCF ölçüsü vermediğinden bu şirketler FCF tablosu ve pozitif FCF sayacına dahil edilmez.':'For banks, insurers, lenders, securities firms, and other financial companies, operating cash flow minus capital expenditures does not provide a comparable FCF measure. These companies are excluded from the FCF table and positive FCF count.',
  'Sonuç bulunamadı':'No results found','1–10 /':'1–10 of',
  'Sözlük · Günün terimi':'Glossary · Term of the day','Günün terimi yükleniyor…':'Loading term of the day…',
  'Sözlükten günlük terim yükleniyor.':'Loading the daily glossary term.',
  'Sözlükte oku':'Read in glossary','Gelir büyümesi 12 ay':'Revenue growth · 12 months',
  'Topluluktan':'From the community','Topluluk gönderileri yükleniyor…':'Loading community posts…',
  'FinSözlük hakkında':'About FinSözlük','Veri kaynakları ve finansal göstergeler':'Data sources and financial metrics',
  'FinSözlük ile şirket finansallarını nasıl inceleyebilirsiniz?':'How to analyze company financials with FinSözlük',
  'FinSözlük, ABD’de halka açık şirketlerin finansal performansını SEC EDGAR bildirimlerinden derlenen verilerle karşılaştırmanıza yardımcı olur.':'FinSözlük helps you compare the financial performance of U.S.-listed companies using data compiled from SEC EDGAR filings.',
  'FinSözlük, ABD\'de halka açık şirketlerin finansal performansını SEC EDGAR bildirimlerinden derlenen verilerle karşılaştırmanıza yardımcı olur.':'FinSözlük helps you compare the financial performance of U.S.-listed companies using data compiled from SEC EDGAR filings.',
  'Finansal tutarlar ABD doları (USD) cinsinden gösterilir.':'Financial amounts are shown in U.S. dollars (USD).',
  'Şirketlerin mali yıl takvimleri farklı olabileceğinden, karşılaştırma yaparken her göstergenin dönem sonu tarihini de kontrol edin.':'Companies may have different fiscal calendars, so check each metric’s period-end date when comparing them.',
  'Son 12 aylık finansal sonuçlar':'Last twelve months financial results',
  'Son 12 ay (TTM), şirketin en güncel raporlama dönemlerinden hareketle geriye dönük on iki aylık performansını ifade eder.':'Last twelve months (TTM) represents a company’s performance over the preceding twelve months based on its latest reporting periods.',
  'Net kâr ve gelirdeki yıllık değişim, aynı uzunluktaki önceki dönemle karşılaştırma için kullanılır.':'Annual changes in net income and revenue are compared with the preceding period of equal length.',
  'Bu oranlar şirketlerin büyüklüklerini tek başına açıklamaz; faaliyet alanı, borçluluk, marjlar ve nakit üretimiyle birlikte değerlendirilmelidir.':'These rates do not explain company size on their own; consider them alongside industry, debt, margins, and cash generation.',
  'Serbest nakit akışı (FCF)':'Free cash flow (FCF)',
  'Serbest nakit akışı, işletme faaliyetlerinden sağlanan nakitten sermaye harcamalarının çıkarılmasıyla hesaplanır.':'Free cash flow is calculated by subtracting capital expenditures from cash generated by operating activities.',
  'Pozitif FCF, şirketin yatırım harcamaları sonrasında nakit ürettiğini gösterebilir; ancak tek başına finansal sağlamlık veya gelecekteki getiri anlamına gelmez.':'Positive FCF may indicate that a company generates cash after investment spending, but it does not by itself imply financial strength or future returns.',
  'Hesaplama ve raporlama farklılıkları nedeniyle şirketin resmî SEC bildirimlerini kontrol etmek önemlidir.':'Because calculation and reporting practices vary, it is important to check the company’s official SEC filings.',
  'Finansal veriler ve piyasa göstergeleri':'Financial data and market indicators',
  'Şirket finansallarını incelemek için şirket dizinini kullanabilir, piyasalar sayfasında döviz ve emtia göstergelerini takip edebilir, finans terimlerinin açıklamaları için FinSözlük sözlüğüne göz atabilirsiniz.':'Use the company directory to review financial statements, follow currency and commodity indicators on the markets page, and browse the FinSözlük glossary for financial definitions.',
  'Piyasa göstergeleri ile şirket finansalları farklı kaynaklardan gelebilir; her veri setinin kaynak ve güncelleme tarihini ayrı değerlendirin.':'Market indicators and company financials may come from different sources; assess the source and update date of each dataset separately.',
  'FinSözlük bilgilendirme ve eğitim amaçlıdır; yatırım tavsiyesi veya alım-satım önerisi sunmaz.':'FinSözlük is for informational and educational purposes and does not provide investment advice or trading recommendations.',
  'Yatırım kararı vermeden önce şirketlerin resmî raporlarını inceleyin.':'Review companies’ official reports before making investment decisions.',
  'Bu sayfadaki bilgiler yatırım tavsiyesi değildir.':'The information on this page is not investment advice.',
  'Veriler SEC EDGAR’dan alınır, hatalar olabilir.':'Data is sourced from SEC EDGAR and may contain errors.',
  'FinSözlük — Şirketler · Finansal veri terminali':'FinSözlük — Companies · Financial Data Terminal',
  'FinSözlük — Döviz, altın ve emtia piyasaları':'FinSözlük — Currency, Gold and Commodity Markets',
  'FinSözlük — 93 finans terimi, formüller ve açıklamalar':'FinSözlük — 93 Financial Terms, Formulas and Explanations',
  'finsozluk — Topluluk':'finsozluk — Community',
  'Gönderi — finsozluk Topluluk':'Post — finsozluk Community',
  'Üye Profili — finsozluk':'Member Profile — finsozluk',
  'Moderasyon — finsozluk':'Moderation — finsozluk',
  'Finansal Geçmiş | finsozluk':'Financial History | finsozluk',
  'Yönetim Paneli — finsozluk':'Admin Panel — finsozluk',
});

Object.assign(WORDS, {
  'ABD halka açık şirketlerinin net kârı, geliri ve serbest nakit akışı — SEC EDGAR\'dan, tek ekranda.':'Net income, revenue, and free cash flow for U.S. public companies — from SEC EDGAR, all in one place.',
  'Tek tek şirketlerin ötesinde tablonun genişliği: kârlılık, büyüme, nakit üretimi ve marjlar.':'Beyond individual companies: breadth of profitability, growth, cash generation, and margins.',
  'Kâr eden şirketlerin oranı, yükselişin ne kadar geniş bir tabana yayıldığını gösterir.':'The share of profitable companies shows how broadly gains are distributed.',
  'Şirketler ve veri sağlayıcılar bazı metrikleri farklı yöntemlerle hesaplayabilir.':'Companies and data providers may calculate some metrics using different methods.',
  'Son güncelleme ·':'Last updated ·','Son 12 ay · tüm şirketler':'Last 12 months · all companies',
  'Yıllık net kâr değişimi':'Annual net income change','Listelenen şirket':'Listed companies',
  'SEC kaydı tarandı':'SEC filings scanned','Toplam net kâr':'Total net income',
  'Veri güncel':'Data up to date','Kâr edenler':'Profitable','Zarar edenler':'Loss-making',
  'FCF pozitif':'Positive FCF','Genel bakış':'Overview','Çeyreklik':'Quarterly',
  'Sonuç bulunamadı':'No results found','Arama veya filtreyi değiştirerek tekrar deneyin.':'Try changing your search or filters.',
  '1–10 /':'1–10 of','Gelir büyümesi':'Revenue growth','12 ay':'12 months',
  'Bilgi':'Note','Bilgi:':'Note:'
});

const NORMALIZED = new Map(Object.entries(WORDS).map(([tr,en]) => [tr.trim().toLocaleLowerCase('tr-TR'), en]));
const PREFIXES = [...NORMALIZED.entries()].filter(([key]) => key.length >= 4).sort((a,b) => b[0].length - a[0].length);
const ATTRS = ['placeholder','title','aria-label'];
let current = 'tr';
function translateTextNode(node) {
  if (!node || !node.nodeValue || !node.nodeValue.trim()) return;
  const parent = node.parentElement;
  if (!parent || parent.closest('script,style,code,pre,textarea,input,[contenteditable="true"],[data-no-translate],[data-user-content]')) return;
  const raw = node.nodeValue, trimmed = raw.trim();
  const lower = trimmed.toLocaleLowerCase('tr-TR');
  const translated = NORMALIZED.get(lower);
  if (translated) {
    node.nodeValue = raw.replace(trimmed, translated);
    return;
  }
  // Translate known interface prefixes while preserving dates, counts and other dynamic values.
  const prefix = PREFIXES.find(([key]) => lower.startsWith(key) && /^\s/.test(trimmed.slice(key.length, key.length + 1)));
  if (prefix) node.nodeValue = raw.replace(trimmed, prefix[1] + trimmed.slice(prefix[0].length));
}
function translateElement(root=document) {
  if (current !== 'en') return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  nodes.forEach(translateTextNode);
  const elements = root.querySelectorAll ? [root, ...root.querySelectorAll(ATTRS.map(a=>'['+a+']').join(','))] : [];
  elements.forEach(el => {
    if (!el || !el.getAttribute || el.closest?.('[data-no-translate],[data-user-content]')) return;
    ATTRS.forEach(attr => {
      const value = el.getAttribute(attr);
      if (!value) return;
      const t = NORMALIZED.get(value.trim().toLocaleLowerCase('tr-TR'));
      if (t) el.setAttribute(attr, t);
    });
  });
}
function setLanguage(lang) {
  current = lang === 'en' ? 'en' : 'tr';
  try { localStorage.setItem(STORAGE_KEY, current); } catch {}
  document.documentElement.lang = current;
  document.documentElement.dataset.language = current;
  ['siteLanguage','mobileSiteLanguage'].forEach(id => {
    const select = document.getElementById(id);
    if (select) select.value = current;
  });
  if (current === 'tr') location.reload();
  else {
    translateElement(document.head);
    translateElement(document.body);
    window.dispatchEvent(new CustomEvent('fsz:language', {detail:{lang:current}}));
  }
}
export function getLanguage() { return current; }
export function initI18n() {
  try { current = localStorage.getItem(STORAGE_KEY) === 'en' ? 'en' : 'tr'; } catch { current = 'tr'; }
  document.documentElement.lang = current;
  document.documentElement.dataset.language = current;
  const tools = document.querySelector('.header-tools') || document.querySelector('.header-inner') || document.querySelector('.company-language-control') || document.querySelector('.reset-card') || document.querySelector('main');
  if (!document.getElementById('siteLanguageStyle')) {
    const style = document.createElement('style'); style.id = 'siteLanguageStyle';
    style.textContent = '.site-language-control{display:flex;align-items:center;flex:none;margin-left:auto;gap:7px}.site-language-control select{height:32px;min-width:48px;padding:0 7px;border:1px solid var(--line,#dce2eb);border-radius:8px;background:var(--surface,#fff);color:var(--ink,#172033);font:700 10px Inter,sans-serif;cursor:pointer}.site-language-mobile{display:flex;width:100%;justify-content:space-between;padding:8px 12px;border-top:1px solid var(--line);margin:4px 0 0}.site-language-caption{font-size:12px;font-weight:600;color:var(--muted,var(--ink))}';
    document.head.append(style);
  }
  if (tools && !document.getElementById('siteLanguage')) {
    const label = document.createElement('label');
    label.className = 'site-language-control';
    label.setAttribute('aria-label','Site language');
    label.innerHTML = '<span class="sr">Site language</span><select id="siteLanguage" aria-label="Site language"><option value="tr">TR</option><option value="en">EN</option></select>';
    tools.append(label);
    label.querySelector('select').addEventListener('change', e => setLanguage(e.target.value));
  }
  const languageSelect = document.getElementById('siteLanguage');
  if (languageSelect) languageSelect.value = current;
  // Mobil dil seçicisini hamburger menüsünün içine koy; masaüstü araç alanından bağımsız görünür.
  const mobileNav = document.getElementById('mobileNav');
  if (mobileNav && !document.getElementById('mobileSiteLanguage')) {
    const mobileLabel = document.createElement('label');
    mobileLabel.className = 'site-language-control site-language-mobile';
    mobileLabel.setAttribute('aria-label', 'Mobile site language');
    mobileLabel.innerHTML = '<span class="site-language-caption">Language</span><select id="mobileSiteLanguage" aria-label="Site language"><option value="tr">TR</option><option value="en">EN</option></select>';
    mobileNav.append(mobileLabel);
    mobileLabel.querySelector('select').addEventListener('change', e => setLanguage(e.target.value));
  }
  const mobileLanguageSelect = document.getElementById('mobileSiteLanguage');
  if (mobileLanguageSelect) mobileLanguageSelect.value = current;
  if (current === 'en') { translateElement(document.head); translateElement(document.body); }
  const observer = new MutationObserver(records => {
    if (current !== 'en') return;
    for (const record of records) {
      if (record.type === 'characterData') translateTextNode(record.target);
      record.addedNodes?.forEach(node => {
        if (node.nodeType === Node.TEXT_NODE) translateTextNode(node);
        else if (node.nodeType === Node.ELEMENT_NODE) translateElement(node);
      });
    }
  });
  observer.observe(document.head, {subtree:true,childList:true,characterData:true});
  observer.observe(document.body, {subtree:true,childList:true,characterData:true});
  return {setLanguage};
}
