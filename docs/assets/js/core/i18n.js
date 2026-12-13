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
  'Arama önerileri':'Search suggestions','Arama sonuçları':'Search results','Tümü göster':'Show all',
  'Veri kapsamı':'Data coverage','Listelenen şirket':'Listed companies','SEC kaydı tarandı':'SEC filings scanned',
  'Son 12 ay · tüm şirketler':'Last 12 months · all companies','Yıllık net kâr değişimi':'Annual net income change',
  'Kâr':'Profit','Zarar':'Loss','Pozitif':'Positive','Negatif':'Negative','Güncelleme tarihi':'Updated',
  'Yardım':'Help','Gizlilik':'Privacy','Koşullar':'Terms','İletişim':'Contact',
  'Geri dön':'Go back','Devam et':'Continue','Tamam':'OK','Evet':'Yes','Hayır':'No'
};
const NORMALIZED = new Map(Object.entries(WORDS).map(([tr,en]) => [tr.trim().toLocaleLowerCase('tr-TR'), en]));
const ATTRS = ['placeholder','title','aria-label'];
let current = 'tr';
function translateTextNode(node) {
  if (!node || !node.nodeValue || !node.nodeValue.trim()) return;
  const parent = node.parentElement;
  if (!parent || parent.closest('script,style,code,pre,textarea,input,[contenteditable="true"],[data-no-translate],[data-user-content]')) return;
  const raw = node.nodeValue, trimmed = raw.trim();
  const translated = NORMALIZED.get(trimmed.toLocaleLowerCase('tr-TR'));
  if (translated) node.nodeValue = raw.replace(trimmed, translated);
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
  const select = document.getElementById('siteLanguage');
  if (select) select.value = current;
  if (current === 'tr') location.reload();
  else {
    translateElement(document.body);
    window.dispatchEvent(new CustomEvent('fsz:language', {detail:{lang:current}}));
  }
}
export function getLanguage() { return current; }
export function initI18n() {
  try { current = localStorage.getItem(STORAGE_KEY) === 'en' ? 'en' : 'tr'; } catch { current = 'tr'; }
  document.documentElement.lang = current;
  document.documentElement.dataset.language = current;
  const tools = document.querySelector('.header-tools');
  if (tools && !document.getElementById('siteLanguage')) {
    const label = document.createElement('label');
    label.className = 'site-language-control';
    label.setAttribute('aria-label','Site language');
    label.innerHTML = '<span class="sr">Site language</span><select id="siteLanguage" aria-label="Site language"><option value="tr">TR</option><option value="en">EN</option></select>';
    tools.append(label);
    label.querySelector('select').addEventListener('change', e => setLanguage(e.target.value));
  }
  if (current === 'en') translateElement(document.body);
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
  observer.observe(document.body, {subtree:true,childList:true,characterData:true});
  return {setLanguage};
}
