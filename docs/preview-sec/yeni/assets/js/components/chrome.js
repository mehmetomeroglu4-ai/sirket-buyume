import { attachSuggest, closeAllSuggestions } from './search.js';
import { showToast } from './toast.js';
import { getTheme, toggleTheme, favCount, getFavs } from '../core/store.js';
import { UPDATED, ROWS } from '../data/rows.js';
import { fmtDateTime } from '../core/format.js';
import { getUser, onUser, signOut, openAuthModal, username, initials } from '../core/auth.js';

const LOGO = `
<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="lgBlue" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#3f7bff"/>
      <stop offset="1" stop-color="#1b3fae"/>
    </linearGradient>
  </defs>
  <symbol id="logoA" viewBox="0 0 64 64">
    <rect x="2" y="2" width="60" height="60" rx="18" fill="url(#lgBlue)"/>
    <path d="M20 12h24a9 9 0 0 1 9 9v12a9 9 0 0 1-9 9H32l-8 8 1.5-8H20a9 9 0 0 1-9-9V21a9 9 0 0 1 9-9z" fill="#fff"/>
    <rect x="19" y="27" width="5" height="8" rx="2.5" fill="#2457d6"/>
    <rect x="27" y="23" width="5" height="12" rx="2.5" fill="#2457d6"/>
    <rect x="35" y="19" width="5" height="16" rx="2.5" fill="#0a7d3c"/>
  </symbol>
</svg>`;

const NAV = [
  { page: 'markets', href: 'piyasalar/index.html', label: 'Piyasalar' },
  { page: 'companies', href: 'index.html', label: 'Şirketler' },
  { page: 'glossary', href: 'sozluk/index.html', label: 'Sözlük' },
  { page: 'community', href: 'topluluk/index.html', label: 'Topluluk' },
  { page: 'history', href: 'financial-history.html', label: 'Finansal Geçmiş' }
];

function navHTML(page, base) {
  const active = page === 'term' ? 'glossary' : page === 'post' ? 'community' : page;
  return NAV.map(
    n =>
      `<a href="${base}${n.href}" class="${n.page === active ? 'active' : ''}"${
        n.page === active ? ' aria-current="page"' : ''
      }>${n.label}</a>`
  ).join('');
}

function headerHTML(base, page) {
  return `${LOGO}
<header class="site-header">
  <div class="shell header-inner">
    <a class="brand" href="${base}index.html" aria-label="finsozluk ana sayfa">
      <svg class="mark" viewBox="0 0 64 64" aria-hidden="true"><use href="#logoA"/></svg>
      <span class="word"><span class="fin">fin</span><span class="soz">sozluk</span></span>
    </a>
    <nav class="main-nav" aria-label="Ana menü">${navHTML(page, base)}</nav>
    <div class="header-tools">
      <div class="search-host">
        <div class="search-mini">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 4 4"/></svg>
          <input id="globalSearch" type="search" placeholder="Şirket veya terim ara…" aria-label="Şirket, ticker veya terim ara" autocomplete="off" aria-expanded="false" aria-controls="globalSuggest">
          <kbd>⌘K</kbd>
        </div>
        <div class="suggest" id="globalSuggest" role="listbox" aria-label="Arama önerileri"></div>
      </div>
      <button class="icon-btn" id="themeBtn" aria-label="Temayı değiştir" title="Temayı değiştir">
        <svg class="moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5 8.5 8.5 0 1 0 20.5 14.5Z"/></svg>
        <svg class="sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>
      </button>
      <button class="lang-btn" id="languageBtn" type="button" aria-label="Switch to English" title="English">EN</button>
      <div class="account">
        <button class="avatar guest" id="accountBtn" aria-label="Giriş yap" aria-haspopup="menu" aria-expanded="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="8" r="3.6"/><path d="M5 20c.8-3.6 3.6-5.4 7-5.4s6.2 1.8 7 5.4"/></svg></button>
        <div class="account-menu" id="accountMenu" role="menu" hidden>
          <div class="am-head">
            <span class="avatar sm" id="amAvatar">?</span>
            <div><b id="amName">—</b><span id="amEmail"></span></div>
          </div>
          <a role="menuitem" href="${base}index.html?filter=favs">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M12 3.5l2.6 5.3 5.9.9-4.2 4.1 1 5.8-5.3-2.8-5.3 2.8 1-5.8L3.5 9.7l5.9-.9z"/></svg>
            Favorilerim <span class="am-count" id="amFavCount">0</span>
          </a>
          <a role="menuitem" href="${base}sozluk/index.html">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H20"/></svg>
            Sözlük
          </a>
          <button role="menuitem" id="amTheme">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5 8.5 8.5 0 1 0 20.5 14.5Z"/></svg>
            <span id="amThemeLabel">Koyu tema</span>
          </button>
          <div class="am-sep"></div>
          <a role="menuitem" href="${base}../index.html">Klasik görünüm</a>
          <button role="menuitem" id="amLogout">Çıkış yap</button>
        </div>
      </div>
    </div>
  </div>
</header>`;
}

function footerHTML(base) {
  const updated = UPDATED ? fmtDateTime(UPDATED) : '—';
  return `<div class="shell">
  <footer class="foot">
    <div class="left">
      <b>finsozluk</b>
      <span class="dot"></span>
      <span>${ROWS.length.toLocaleString('tr-TR')} şirket · SEC EDGAR</span>
      <span class="dot"></span>
      <span>Son güncelleme · ${updated}</span>
    </div>
    <div class="foot-links">
      <a href="${base}sozluk/index.html">Sözlük</a>
      <a href="${base}topluluk/index.html">Topluluk</a>
      <a href="${base}financial-history.html">Finansal Geçmiş</a>
      <a href="https://www.sec.gov/edgar" target="_blank" rel="noopener">SEC EDGAR</a>
      <span>Yatırım tavsiyesi değildir</span>
    </div>
  </footer>
</div>`;
}

function localizeHistoryChrome(lang) {
  if (document.body.dataset.page !== 'history') return;
  const en = lang === 'en';
  const navLabels = en
    ? ['Markets', 'Companies', 'Glossary', 'Community', 'Financial History']
    : ['Piyasalar', 'Şirketler', 'Sözlük', 'Topluluk', 'Finansal Geçmiş'];
  document.querySelectorAll('.main-nav a').forEach((a, i) => { if (navLabels[i]) a.textContent = navLabels[i]; });
  const set = (selector, value) => { const el = document.querySelector(selector); if (el) el.textContent = value; };
  const search = document.getElementById('globalSearch');
  if (search) {
    search.placeholder = en ? 'Search companies or terms…' : 'Şirket veya terim ara…';
    search.setAttribute('aria-label', en ? 'Search company, ticker or term' : 'Şirket, ticker veya terim ara');
  }
  const suggest = document.getElementById('globalSuggest');
  if (suggest) suggest.setAttribute('aria-label', en ? 'Search suggestions' : 'Arama önerileri');
  const account = document.getElementById('accountBtn');
  if (account && !getUser()) account.setAttribute('aria-label', en ? 'Sign in' : 'Giriş yap');
  const fav = document.querySelector('.account-menu a[href*="filter=favs"]');
  if (fav) fav.childNodes.forEach(n => { if (n.nodeType === Node.TEXT_NODE && n.textContent.trim()) n.textContent = en ? ' My favorites ' : ' Favorilerim '; });
  const glossary = document.querySelector('.account-menu a[href*="sozluk/index.html"]');
  if (glossary) glossary.lastChild.textContent = en ? ' Glossary' : ' Sözlük';
  set('#amThemeLabel', en ? (getTheme() === 'dark' ? 'Light theme' : 'Dark theme') : (getTheme() === 'dark' ? 'Açık tema' : 'Koyu tema'));
  const classic = document.querySelector('.account-menu a[href*="../index.html"]');
  if (classic) classic.textContent = en ? 'Classic view' : 'Klasik görünüm';
  set('#amLogout', en ? 'Sign out' : 'Çıkış yap');
  const footLeft = document.querySelector('.foot .left');
  if (footLeft) {
    const spans = footLeft.querySelectorAll('span');
    if (spans[1]) spans[1].textContent = en ? spans[1].textContent.replace(' şirket', ' companies') : spans[1].textContent.replace(' companies', ' şirket');
    if (spans[3]) spans[3].textContent = en ? spans[3].textContent.replace('Son güncelleme', 'Last updated') : spans[3].textContent.replace('Last updated', 'Son güncelleme');
  }
  const links = document.querySelectorAll('.foot-links a');
  const labels = en ? ['Glossary', 'Community', 'Financial History', 'SEC EDGAR'] : ['Sözlük', 'Topluluk', 'Finansal Geçmiş', 'SEC EDGAR'];
  links.forEach((a, i) => { if (labels[i]) a.textContent = labels[i]; });
  const disclaimer = document.querySelector('.foot-links span');
  if (disclaimer) disclaimer.textContent = en ? 'Not investment advice' : 'Yatırım tavsiyesi değildir';
}


const PAGE_TRANSLATIONS = {
  'Veri terminali':'Data terminal','Şirketler':'Companies','Veri güncel':'Data current',
  'ABD halka açık şirketlerinin net kârı, geliri ve serbest nakit akışı — SEC EDGAR\'dan, tek ekranda.':'Net income, revenue and free cash flow of US-listed companies — from SEC EDGAR, all in one place.',
  'Favorilerim':'My favorites','CSV indir':'Download CSV','Veri kapsamı':'Data coverage',
  'Listelenen şirket':'Listed companies','SEC kaydı tarandı':'SEC filings scanned',
  'Toplam net kâr':'Total net income','Son 12 ay · tüm şirketler':'Last 12 months · all companies',
  'Medyan büyüme':'Median growth','Yıllık net kâr değişimi':'Annual net income change',
  'FCF pozitif':'Positive FCF','Genel bakış':'Overview','Çeyreklik':'Quarterly',
  'Son güncelleme':'Last updated','Şirket veya terim ara…':'Search companies or terms…',
  'Şirket, ticker veya terim ara':'Search company, ticker or term','Arama önerileri':'Search suggestions',
  'Tümü':'All','Kâr edenler':'Profitable','Zarar edenler':'Loss-making',
  'Sonuç bulunamadı':'No results found','Arama veya filtreyi değiştirerek tekrar deneyin.':'Try changing your search or filters.',
  'Şirket listesi':'Company list','Yan panel':'Side panel','Sözlük · Günün terimi':'Glossary · Term of the day',
  'Serbest Nakit Akışı':'Free Cash Flow',
  'Şirketin yatırım harcamalarını çıkardıktan sonra elinde kalan nakit. Temettü, hisse geri alımı ve borç ödemesi için kullanılabilir.':'Cash a company has left after capital expenditures. It can be used for dividends, share buybacks and debt repayment.',
  'Sözlükte oku':'Read in glossary','Gelir büyümesi':'Revenue growth','Topluluktan':'From the community',
  'Tümü':'All posts','Piyasalar':'Markets','Sözlük':'Glossary','Topluluk':'Community',
  'Finansal Geçmiş':'Financial History','Giriş yap':'Sign in','Çıkış yap':'Sign out',
  'Koyu tema':'Dark theme','Açık tema':'Light theme','Klasik görünüm':'Classic view',
  'Net kâr (12A)':'Net income (LTM)','Gelir (12A)':'Revenue (LTM)','FCF (12A)':'FCF (LTM)',
  'Değişim':'Change','Trend':'Trend','Son çeyrek':'Latest quarter',
  'Çeyreklik değişim':'Quarterly change','FCF marjı':'FCF margin','Nakit akışı':'Cash flow',
  'Capex':'Capex','Şirket':'Company','Ülke':'Country','Fark':'Difference',
  'Değişim %':'Change %','Durum':'Status','Yatırım tavsiyesi değildir':'Not investment advice',
  'Şirket analizleri':'Company analysis','Çeyreklik sonuçlar':'Quarterly results',
  'Sonraki sayfa':'Next page','Önceki sayfa':'Previous page',
  'Veriye dayalı tartışma':'Data-driven discussion',
  'Çeyreklik sonuçlar, FCF ve marjlar üzerine notlar. İddia değil, tablodaki veriye dayanan analizler.':'Notes on quarterly results, FCF and margins. Data-backed analysis, not speculation.',
  'Yeni gönderi':'New post','Gönderiler':'Posts','Kategoriler':'Categories',
  'Bu hafta':'This week','özet':'summary','gönderi':'posts','yazar':'authors','yanıt':'replies',
  'Topluluk kuralları':'Community guidelines',
  'Gönderini tablodaki bir metrik veya dönemle ilişkilendir.':'Link your post to a metric or period in the data.',
  'Yatırım tavsiyesi verme; veri ve yöntem paylaş.':'Do not give investment advice; share data and methodology.',
  'Kaynağı belirt, kişisel saldırıdan kaçın.':'Cite your sources and avoid personal attacks.',
  'Popüler terimler':'Popular terms','Veriye dön':'Back to data',
  'FCF pozitif şirketler':'Companies with positive FCF','Piyasa nabzı':'Market pulse',
  'Gönderideki şirketler':'Companies mentioned','İlgili terimler':'Related terms',
  'Diğer gönderiler':'Other posts','Çeyreklik tablo':'Quarterly table',
  'Gönderi — finsozluk Topluluk':'Post — finsozluk Community',
  'Topluluk üyelere özeldir.':'The community is for members only.',
  'Gönderileri ve yorumları görmek için giriş yapın.':'Sign in to view posts and comments.',
  'Bu gönderiyi görüntülemek ve yorumları okumak için giriş yapın.':'Sign in to view this post and read comments.',
  'Giriş yap / Kayıt ol':'Sign in / Create account',
  'Henüz gönderi yok. İlk gönderiyi sen yaz.':'No posts yet. Be the first to post.',
  'Henüz yayınlanmış konu yok.':'No published topics yet.',
  'Topluluk gönderileri üyelere özeldir.':'Community posts are for members only.',
  'Topluluk şu anda yüklenemiyor.':'The community is currently unavailable.',
  'Gerçek gönderiler şu anda alınamıyor.':'Live posts cannot be loaded right now.',
  'Gönderiler yüklenemedi. Sayfayı yenileyin.':'Could not load posts. Refresh the page.',
  'Topluluk servisine ulaşılamadı. Sayfayı yenileyin.':'Could not reach the community service. Refresh the page.',
  'Yükleniyor…':'Loading…','Yeni gönderi':'New post','Kategori':'Category',
  'Başlık':'Title','Metin':'Text','En az 5 karakter':'At least 5 characters',
  'Yayınla':'Publish','Gönderiliyor…':'Publishing…',
  'Gönderi oluşturulamadı:':'Could not create post:',
  'Gönderin yayınlandı.':'Your post has been published.',
  'Yatırım tavsiyesi vermeden, veri ve yöntemle yaz. Şirket etiketlemek için $NVDA gibi yaz.':'Write using data and methodology, not investment advice. Tag companies like $NVDA.',
  'Yanıtlar':'Replies','Henüz yanıt yok.':'No replies yet.',
  'Yanıtını yaz…':'Write your reply…','Yanıt yazmak için giriş yap':'Sign in to write a reply',
  'Yanıtla':'Reply','Giriş yap':'Sign in','Faydalı':'Helpful',
  'Beğeni kaydedilemedi.':'Could not save like.','Silinemedi.':'Could not delete.',
  'Bu gönderi bulunamadı ya da silinmiş.':'This post could not be found or was deleted.',
  'Bu gönderide şirket etiketi yok. Metne $NVDA gibi yazarak etiketleyebilirsin.':'No companies are tagged in this post. Tag one in the text using $NVDA.',
  'Başka gönderi yok.':'No other posts.',
  'Topluluk':'Community','Şirket analizleri':'Company analysis',
  'Tümü':'All','Genel sohbet':'General discussion',
  'Son 12 Ay':'Last 12 Months','Serbest Nakit Akışı':'Free Cash Flow','Net Marj':'Net Margin'
};
function currentLanguage() {
  try { return localStorage.getItem('sirket-lang') === 'en' ? 'en' : 'tr'; } catch (_) { return 'tr'; }
}
function translateSite(lang) {
  const en = lang === 'en';
  const reverse = Object.fromEntries(Object.entries(PAGE_TRANSLATIONS).map(([tr, value]) => [value, tr]));
  const dict = en ? PAGE_TRANSLATIONS : reverse;
  // Metin düğümleri çoğu sayfada tek kelimeden değil, birden fazla parçadan
  // oluşabiliyor. Bu nedenle yalnızca birebir eşleşme değil, bilinen ifadeleri
  // uzun olandan kısaya doğru metnin içinde de çeviriyoruz.
  const pairs = Object.entries(dict).sort((a, b) => b[0].length - a[0].length);
  const translateText = value => {
    let result = value;
    for (const [source, target] of pairs) {
      if (source && result.includes(source)) result = result.split(source).join(target);
    }
    return result;
  };
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  nodes.forEach(node => {
    if (!node.nodeValue || !node.nodeValue.trim()) return;
    const translated = translateText(node.nodeValue);
    if (translated !== node.nodeValue) node.nodeValue = translated;
  });
  document.querySelectorAll('input[placeholder],textarea[placeholder],[aria-label],[title]').forEach(el => {
    for (const attr of ['placeholder', 'aria-label', 'title']) {
      const value = el.getAttribute(attr);
      if (!value) continue;
      const translated = translateText(value);
      if (translated !== value) el.setAttribute(attr, translated);
    }
  });
  document.documentElement.lang = en ? 'en' : 'tr';
  const btn = document.getElementById('languageBtn');
  if (btn) {
    const label = en ? 'TR' : 'EN';
    const aria = en ? 'Türkçeye geç' : 'Switch to English';
    const title = en ? 'Türkçe' : 'English';
    if (btn.textContent !== label) btn.textContent = label;
    if (btn.getAttribute('aria-label') !== aria) btn.setAttribute('aria-label', aria);
    if (btn.title !== title) btn.title = title;
  }
  if (document.body.dataset.page === 'companies') {
    document.title = en ? 'finsozluk — Companies · Financial data terminal' : 'finsozluk — Şirketler · Finansal veri terminali';
  }
  window.dispatchEvent(new CustomEvent('fsz:language', { detail: { lang } }));
}
function initLanguageToggle() {
  const btn = document.getElementById('languageBtn');
  if (!btn) return;
  const apply = lang => {
    try { localStorage.setItem('sirket-lang', lang); } catch (_) {}
    translateSite(lang);
  };
  btn.addEventListener('click', () => apply(currentLanguage() === 'en' ? 'tr' : 'en'));
  translateSite(currentLanguage());
  if (!window.__fszLanguageObserver) {
    // Çeviri sırasında bazı sayfalardaki dil dinleyicileri textContent
    // yazar. İzleyici açık kalırsa bu yazımlar yeni DOM değişikliği gibi
    // algılanıp sonsuz bir yeniden çeviri döngüsü oluşturabilir.
    const observer = new MutationObserver(() => {
      observer.disconnect();
      try {
        translateSite(currentLanguage());
      } finally {
        observer.observe(document.body, { childList: true, subtree: true });
      }
    });
    window.__fszLanguageObserver = observer;
    observer.observe(document.body, { childList: true, subtree: true });
  }
}

export function mountChrome() {
  const base = document.body.dataset.base || '';
  const page = document.body.dataset.page || '';
  const headerHost = document.querySelector('[data-site-header]');
  if (headerHost) {
    headerHost.innerHTML = headerHTML(base, page);
    initHeader(base);
  }

  const footerHost = document.querySelector('[data-site-footer]');
  if (footerHost) footerHost.innerHTML = footerHTML(base);
  // Header kelepçesi oluşturulduktan sonra dil düğmesini bağla.
  initLanguageToggle();
  if (page === 'history') {
    window.addEventListener('fsz:language', e => localizeHistoryChrome(e.detail?.lang || 'tr'));
    localizeHistoryChrome(localStorage.getItem('sirket-lang') === 'en' ? 'en' : 'tr');
  }

  const favs = favCount();
  document.querySelectorAll('[data-fav-count]').forEach(el => {
    el.textContent = favs.toLocaleString('tr-TR');
  });
}

function initHeader(base) {
  const accountBtn = document.getElementById('accountBtn');
  const accountMenu = document.getElementById('accountMenu');
  const themeBtn = document.getElementById('themeBtn');
  const searchInput = document.getElementById('globalSearch');
  const searchPanel = document.getElementById('globalSuggest');
  const themeLabel = document.getElementById('amThemeLabel');

  const syncThemeLabel = () => {
    if (themeLabel) themeLabel.textContent = getTheme() === 'dark' ? 'Açık tema' : 'Koyu tema';
  };
  const syncFavs = () => {
    const n = getFavs().size.toLocaleString('tr-TR');
    const am = document.getElementById('amFavCount');
    if (am) am.textContent = n;
    document.querySelectorAll('[data-fav-count]').forEach(el => (el.textContent = n));
  };

  syncThemeLabel();
  syncFavs();
  window.addEventListener('fsz:theme', syncThemeLabel);
  window.addEventListener('fsz:favs', syncFavs);

  themeBtn?.addEventListener('click', () => toggleTheme());

  /* hesap menüsü */
  const closeAccount = () => {
    if (!accountMenu) return;
    accountMenu.hidden = true;
    accountBtn.setAttribute('aria-expanded', 'false');
  };

  const paintUser = u => {
    if (!accountBtn) return;
    accountBtn.classList.toggle('guest', !u);
    if (u) {
      accountBtn.textContent = initials(u);
      accountBtn.setAttribute('aria-label', 'Hesap: ' + username(u));
      document.getElementById('amAvatar').textContent = initials(u);
      document.getElementById('amName').textContent = username(u);
      document.getElementById('amEmail').textContent = u.email || '';
    } else {
      accountBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="8" r="3.6"/><path d="M5 20c.8-3.6 3.6-5.4 7-5.4s6.2 1.8 7 5.4"/></svg>';
      accountBtn.setAttribute('aria-label', 'Giriş yap');
      closeAccount();
    }
  };
  onUser(paintUser);

  accountBtn?.addEventListener('click', e => {
    e.stopPropagation();
    if (!getUser()) { openAuthModal('login'); return; }
    const open = accountMenu.hidden;
    accountMenu.hidden = !open;
    accountBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  });

  accountMenu?.addEventListener('click', e => {
    const item = e.target.closest('button, a');
    if (!item) return;
    if (item.id === 'amTheme') {
      toggleTheme();
    } else if (item.id === 'amLogout') {
      signOut();
    }
    closeAccount();
  });

  document.addEventListener('pointerdown', e => {
    if (!e.target.closest('.account')) closeAccount();
    if (!e.target.closest('.search-host')) closeAllSuggestions();
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeAccount();
  });

  /* global arama */
  if (searchInput && searchPanel) {
    attachSuggest({
      input: searchInput,
      panel: searchPanel,
      base
    });

    document.addEventListener('keydown', e => {
      const tag = (document.activeElement && document.activeElement.tagName) || '';
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInput.focus();
        searchInput.select();
      } else if (e.key === '/' && !/input|textarea|select/i.test(tag)) {
        // Tablo araması varsa ona, yoksa global aramaya git.
        const tableSearch = document.getElementById('tableSearch');
        if (tableSearch) {
          e.preventDefault();
          tableSearch.focus();
        }
      }
    });

    searchInput.addEventListener('keydown', e => {
      if (e.defaultPrevented) return;
      if (e.key === 'Enter' && !searchPanel.querySelector('.sitem.active')) {
        const q = searchInput.value.trim();
        if (q) location.href = `${base}index.html?q=${encodeURIComponent(q)}`;
      }
    });

    const params = new URLSearchParams(location.search);
    if (params.get('suggest')) {
      setTimeout(() => {
        searchInput.focus({ preventScroll: true });
        searchInput.dispatchEvent(new Event('focus'));
      }, 250);
    }
    if (params.get('menu')) {
      setTimeout(() => {
        accountMenu.hidden = false;
        accountBtn.setAttribute('aria-expanded', 'true');
      }, 120);
    }
  }
}
