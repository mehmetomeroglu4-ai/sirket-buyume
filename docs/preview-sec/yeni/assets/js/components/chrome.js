import { attachSuggest, closeAllSuggestions } from './search.js';
import { showToast } from './toast.js';
import { getTheme, toggleTheme, favCount, getFavs } from '../core/store.js';
import { UPDATED, ROWS } from '../data/rows.js';
import { fmtDateTime } from '../core/format.js';
import { getUser, getClient, onUser, signOut, openAuthModal, username, initials } from '../core/auth.js?v=20261212-10';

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
      <div class="account">
        <button class="avatar guest" id="accountBtn" aria-label="Giriş yap" aria-haspopup="menu" aria-expanded="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="8" r="3.6"/><path d="M5 20c.8-3.6 3.6-5.4 7-5.4s6.2 1.8 7 5.4"/></svg></button>
        <div class="account-menu" id="accountMenu" role="menu" hidden>
          <div class="am-head">
            <span class="avatar sm" id="amAvatar">?</span>
            <div><b id="amName">—</b><span id="amEmail"></span></div>
          </div>
          <a role="menuitem" id="amProfile" href="${base}topluluk/profil.html">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="3.5"/><path d="M5 20c.8-3.5 3.4-5.2 7-5.2s6.2 1.7 7 5.2"/></svg>
            Profilim
          </a>
          <a role="menuitem" href="${base}index.html?filter=favs">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M12 3.5l2.6 5.3 5.9.9-4.2 4.1 1 5.8-5.3-2.8-5.3 2.8 1-5.8L3.5 9.7l5.9-.9z"/></svg>
            Favorilerim <span class="am-count" id="amFavCount">0</span>
          </a>
          <a role="menuitem" href="${base}sozluk/index.html">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H20"/></svg>
            Sözlük
          </a>
          <a role="menuitem" id="amAdmin" href="${base}admin/index.html" hidden>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 19 6v5c0 5-3 8-7 10-4-2-7-5-7-10V6l7-3Z"/><path d="m9 12 2 2 4-4"/></svg>
            Yönetim paneli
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
      <span>Özgün içerikler: <a href="https://creativecommons.org/licenses/by/4.0/deed.tr" target="_blank" rel="license noopener">CC BY 4.0</a> · SEC ve üçüncü taraf içerikler hariçtir</span>
    </div>
  </footer>
</div>`;
}

export function mountChrome() {
  const base = document.body.dataset.base || '';
  const page = document.body.dataset.page || '';
  const headerHost = document.querySelector('[data-site-header]');
  if (headerHost) {
    headerHost.innerHTML = headerHTML(base, page);
    initHeader(base);
  }
  mountMarketTicker();

  const footerHost = document.querySelector('[data-site-footer]');
  if (footerHost) footerHost.innerHTML = footerHTML(base);

  const favs = favCount();
  document.querySelectorAll('[data-fav-count]').forEach(el => {
    el.textContent = favs.toLocaleString('tr-TR');
  });
}

function mountMarketTicker() {
  if (document.querySelector('.market-ticker')) return;
  const host = document.querySelector('[data-site-header]');
  if (!host) return;
  const ticker = document.createElement('section');
  ticker.className = 'market-ticker';
  ticker.setAttribute('aria-label', 'Döviz ve değerli metal göstergeleri');
  ticker.innerHTML = '<div class="market-ticker-inner"><div class="market-ticker-label"><span class="market-live-dot"></span><b>PİYASALAR</b></div><div class="market-ticker-viewport"><div class="market-ticker-track"><div class="market-ticker-items" data-market-items><span class="market-quote"><b>USD/TRY</b><strong>Yükleniyor…</strong></span><span class="market-quote"><b>EUR/TRY</b><strong>Yükleniyor…</strong></span><span class="market-quote"><b>GRAM ALTIN</b><strong>Yükleniyor…</strong></span></div></div></div><div class="market-ticker-meta" data-market-meta>Veriler alınıyor</div></div>';
  host.insertAdjacentElement('afterend', ticker);
  const fmt = (v, d) => new Intl.NumberFormat('tr-TR', {minimumFractionDigits:d,maximumFractionDigits:d}).format(v);
  const quote = (label, value, digits) => '<span class="market-quote"><b>' + label + '</b><strong>' + fmt(value,digits) + '</strong></span>';
  const setItems = html => {
    const el = ticker.querySelector('[data-market-items]');
    el.innerHTML = html;
    const clone = el.cloneNode(true);
    clone.setAttribute('aria-hidden','true');
    clone.classList.add('market-ticker-clone');
    const track = ticker.querySelector('.market-ticker-track');
    track.querySelector('.market-ticker-clone')?.remove();
    track.appendChild(clone);
    track.classList.toggle('is-moving', !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  };
  const update = async () => {
    const meta = ticker.querySelector('[data-market-meta]');
    const tasks = await Promise.allSettled([
      fetch('https://api.frankfurter.dev/v2/rates?base=USD&quotes=TRY,EUR,GBP',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('FX '+r.status);return r.json();}),
      fetch('https://xaus.com/api/v1/spot?currency=TRY&unit=gram&compact=1',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('Gold '+r.status);return r.json();})
    ]);
    const rows = tasks[0].status === 'fulfilled' && Array.isArray(tasks[0].value) ? tasks[0].value : [];
    const gold = tasks[1].status === 'fulfilled' ? tasks[1].value : null;
    const rate = code => rows.find(x=>x.quote===code)?.rate;
    const usdTry=rate('TRY'), eurUsd=rate('EUR'), gbpUsd=rate('GBP');
    const items=[];
    if(usdTry) items.push(quote('USD/TRY',usdTry,4));
    if(usdTry&&eurUsd) items.push(quote('EUR/TRY',usdTry/eurUsd,4));
    if(usdTry&&gbpUsd) items.push(quote('GBP/TRY',usdTry/gbpUsd,4));
    const gram=Number(gold?.xau?.price_try_per_gram ?? gold?.xau?.try_per_gram ?? gold?.gold?.try_per_gram ?? gold?.prices?.XAU_TRY_GRAM ?? gold?.xau_try_gram ?? (gold?.xau?.currency==='TRY' && gold?.xau?.unit==='gram' ? gold?.xau?.price : NaN));
    const ounce=Number(gold?.spot_try_oz ?? gold?.xau?.price_try_per_oz ?? gold?.xau?.try_per_oz ?? gold?.gold?.try_per_oz ?? gold?.prices?.XAU_TRY_OZ);
    const spotUsd=Number(gold?.spot_usd_oz ?? gold?.xau?.price);
    if(Number.isFinite(gram)&&gram>0) items.push(quote('GRAM ALTIN',gram,2));
    else if(Number.isFinite(ounce)&&ounce>0) items.push(quote('GRAM ALTIN',ounce/31.1034768,2));
    if(Number.isFinite(spotUsd)&&spotUsd>0) items.push(quote('ONS ALTIN · USD',spotUsd,2));
    if(items.length) {
      setItems(items.join(''));
      const fxDate=rows[0]?.date || 'son yayımlanan referans';
      const goldTime=gold?.data_state?.as_of || gold?.updated_at || gold?.xau?.as_of;
      const stale=gold?.data_state?.status==='stale' ? ' · Altın verisi gecikmeli' : '';
      meta.textContent='Kur: ECB / Frankfurter ('+fxDate+') · Altın: XAUS'+(goldTime?' '+new Date(goldTime).toLocaleTimeString('tr-TR',{hour:'2-digit',minute:'2-digit'}):'')+stale;
    } else meta.textContent='Piyasa verisine şu anda ulaşılamıyor';
  };
  update().catch(()=>{ticker.querySelector('[data-market-meta]').textContent='Piyasa verisine şu anda ulaşılamıyor';});
  window.setInterval(()=>update().catch(()=>{}),120000);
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

  let paintSequence = 0;
  const paintUser = async u => {
    if (!accountBtn) return;
    const sequence = ++paintSequence;
    accountBtn.classList.toggle('guest', !u);
    if (u) {
      const role = u.app_metadata?.role || '';
      const adminLink = document.getElementById('amAdmin');
      if (adminLink) adminLink.hidden = !['admin','super_admin','moderator'].includes(role);

      // Önce hızlıca oturumdaki adı göster; ardından asıl kullanıcı adını veritabanından al.
      let displayName = username(u);
      const applyName = name => {
        if (sequence !== paintSequence || getUser()?.id !== u.id) return;
        const safeName = String(name || displayName);
        const shortName = safeName.replace(/[^A-Za-zÇĞİÖŞÜçğıöşü0-9]/g, '').slice(0, 2).toLocaleUpperCase('tr-TR') || '?';
        accountBtn.textContent = shortName;
        accountBtn.setAttribute('aria-label', 'Hesap: ' + safeName);
        document.getElementById('amAvatar').textContent = shortName;
        document.getElementById('amName').textContent = safeName;
        document.getElementById('amEmail').textContent = u.email || '';
      };
      applyName(displayName);
      const sb = getClient();
      if (sb) {
        const { data, error } = await sb.from('community_profiles')
          .select('username').eq('user_id', u.id).maybeSingle();
        if (!error && data?.username) {
          displayName = data.username;
          applyName(displayName);
        } else if (error) {
          console.warn('Hesap menüsü kullanıcı adı okunamadı:', error);
        }
      }
    } else {
      const adminLink = document.getElementById('amAdmin');
      if (adminLink) adminLink.hidden = true;
      accountBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="8" r="3.6"/><path d="M5 20c.8-3.6 3.6-5.4 7-5.4s6.2 1.8 7 5.4"/></svg>';
      accountBtn.setAttribute('aria-label', 'Giriş yap');
      closeAccount();
    }
  };
  onUser(paintUser);
  window.addEventListener('fsz:profile-updated', () => paintUser(getUser()));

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
