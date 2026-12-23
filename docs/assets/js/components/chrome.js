import { showToast } from './toast.js';
import { getTheme, toggleTheme, favCount, getFavs } from '../core/store.js';
import { getUser, getClient, onUser, signOut, openAuthModal, username, initials } from '../core/auth.js?v=20261214-authready2';

let closeAllSuggestions = () => {};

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
  { page: 'history', href: 'financial-history.html', label: 'Finansal Geçmiş' },
  { page: 'fixed-income', href: 'fixed-income.html', label: 'Tahvil & Faiz' }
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
    <button class="mobile-menu-btn" id="mobileMenuBtn" type="button" aria-label="Menüyü aç" aria-controls="mobileNav" aria-expanded="false">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>
    </button>
    <nav class="mobile-nav" id="mobileNav" aria-label="Mobil menü" hidden>${navHTML(page, base)}</nav>
    <div class="header-tools">
      <div class="search-host">
        <div class="search-mini">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 4 4"/></svg>
          <input id="globalSearch" type="search" role="combobox" aria-autocomplete="list" placeholder="Şirket veya terim ara…" aria-label="Şirket, ticker veya terim ara" autocomplete="off" aria-expanded="false" aria-controls="globalSuggest">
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
  return `<div class="shell">
  <footer class="foot">
    <div class="left">
      <b>finsozluk</b>
      <span class="dot"></span>
      <span>ABD şirketleri · SEC EDGAR</span>
      <span class="dot"></span>
      <span>Resmî finansal bildirimler</span>
    </div>
    <div class="foot-links">
      <a href="${base}sozluk/index.html">Sözlük</a>
      <a href="${base}topluluk/index.html">Topluluk</a>
      <a href="${base}financial-history.html">Finansal Geçmiş</a>
      <a href="${base}fixed-income.html">Tahvil &amp; Faiz</a>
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
  const base = document.body.dataset.base || '';
  const ticker = document.createElement('section');
  ticker.className = 'market-ticker';
  ticker.setAttribute('aria-label', 'Resmî döviz, kıymetli maden ve petrol verileri');
  ticker.innerHTML = '<div class="market-ticker-inner"><div class="market-ticker-label"><span class="market-live-dot"></span><b>RESMÎ VERİ</b></div><div class="market-ticker-viewport"><div class="market-ticker-track"><div class="market-ticker-items" data-market-items><span class="market-quote"><b>RESMÎ PİYASA VERİLERİ</b><strong>Yükleniyor…</strong></span></div></div></div><div class="market-ticker-meta" data-market-meta>Kaynak veriler yükleniyor</div></div>';
  host.insertAdjacentElement('afterend', ticker);
  const fmt = (v, digits) => new Intl.NumberFormat('tr-TR', {minimumFractionDigits:digits,maximumFractionDigits:digits}).format(v);
  const render = data => {
    const track = ticker.querySelector('.market-ticker-track');
    track.querySelector('.market-ticker-clone')?.remove();
    const items = ticker.querySelector('[data-market-items]');
    items.replaceChildren();
    const entries = Object.values(data.items || {});
    entries.forEach(item => {
      const link = document.createElement('a');
      link.className = 'market-quote';
      link.href = item.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.title = item.source + ' · Veri tarihi: ' + item.date + (item.stale ? ' · Son başarılı kayıt, güncel olmayabilir' : '');
      const label = document.createElement('b');
      label.textContent = item.label;
      const value = document.createElement('strong');
      value.textContent = fmt(item.value, item.digits || 2) + (item.unit === 'TRY/gr' ? ' ₺' : item.unit === 'USD/varil' ? ' $' : '');
      link.append(label, value);
      // Kurun yanında yalnızca yön sembolü göster: artış yeşil, düşüş kırmızı.
      // Değişim yoksa veya karşılaştırma verisi bulunmuyorsa gereksiz ok/değer basma.
      const change = Number(item.change);
      const hasComparison = item.change !== null && item.change !== undefined && Number.isFinite(change);
      if (hasComparison && change > 0) {
        const delta = document.createElement('small');
        delta.className = 'market-up';
        delta.textContent = '▲';
        delta.style.cssText = 'display:inline-block!important;color:#16a36a!important;font-size:15px!important;font-weight:900!important;line-height:1!important;opacity:1!important;visibility:visible!important;'
        delta.title = 'Önceki güncellemeye göre yükseldi';
        delta.setAttribute('aria-label', 'Önceki güncellemeye göre artış');
        link.append(delta);
      } else if (hasComparison && change < 0) {
        const delta = document.createElement('small');
        delta.className = 'market-down';
        delta.textContent = '▼';
        delta.style.cssText = 'display:inline-block!important;color:#e05252!important;font-size:15px!important;font-weight:900!important;line-height:1!important;opacity:1!important;visibility:visible!important;'
        delta.title = 'Önceki güncellemeye göre düştü';
        delta.setAttribute('aria-label', 'Önceki güncellemeye göre düşüş');
        link.append(delta);
      }
      const date = document.createElement('small');
      date.className = item.stale ? 'market-date market-stale' : 'market-date';
      date.textContent = (item.stale ? 'ESKİ · ' : '') + String(item.date || '');
      link.append(date);
      items.append(link);
    });
    if (!entries.length) {
      const empty = document.createElement('span');
      empty.className = 'market-quote';
      empty.textContent = 'Piyasa verisi şu anda alınamıyor';
      items.append(empty);
    }
    const clone = items.cloneNode(true);
    clone.setAttribute('aria-hidden','true');
    clone.querySelectorAll('a,button,input,[tabindex]').forEach(el => el.setAttribute('tabindex','-1'));
    clone.classList.add('market-ticker-clone');
    track.appendChild(clone);
    track.classList.toggle('is-moving', entries.length > 2 && !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const updated = data.updated_at ? new Date(data.updated_at).toLocaleString('tr-TR',{dateStyle:'short',timeStyle:'short'}) : '—';
    ticker.querySelector('[data-market-meta]').textContent = 'Son kontrol ' + updated + ' · Tarih her değerde';
  };
  const update = async () => {
    const response = await fetch(base + 'data/market-data.json?ts=' + Date.now(), {cache:'no-store'});
    if (!response.ok) throw new Error('Market data ' + response.status);
    render(await response.json());
  };
  update().catch(() => {
    ticker.querySelector('[data-market-meta]').textContent = 'Resmî piyasa verisi henüz yayımlanmadı';
  });
  window.setInterval(() => update().catch(() => {}), 300000);
}

function initHeader(base) {
  const notificationStyle = document.createElement('style');
  notificationStyle.textContent = '.notifications{position:relative;flex:none}.notification-btn{position:relative}.notification-btn[hidden]{display:none}.notification-btn svg{width:18px;height:18px}.notification-count{position:absolute;top:-3px;right:-3px;min-width:16px;height:16px;padding:0 4px;border-radius:99px;background:var(--red);color:#fff;font-size:9px;font-weight:800;display:grid;place-items:center;border:2px solid var(--surface)}.notification-count[hidden]{display:none}.notification-panel{position:absolute;right:-48px;top:calc(100% + 12px);width:min(360px,calc(100vw - 28px));z-index:90;background:var(--surface);border:1px solid var(--line);border-radius:14px;box-shadow:var(--shadow);overflow:hidden}.notification-panel[hidden]{display:none}.notification-panel-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:13px 14px;border-bottom:1px solid var(--line)}.notification-panel-head b{font-size:13px}.notification-panel-head button{border:0;background:none;color:var(--brand);font:600 10px Inter;cursor:pointer}.notification-list{max-height:390px;overflow:auto}.notification-empty{padding:22px 14px;text-align:center;color:var(--muted);font-size:11px}.notification-item{display:block;padding:12px 14px;border-bottom:1px solid var(--line-2);text-decoration:none;color:var(--ink);font-size:11px}.notification-item:hover{background:var(--surface-2)}.notification-item.unread{background:var(--brand-soft)}.notification-copy{display:block;line-height:1.45}.notification-copy b{font-weight:700}.notification-copy small{display:block;color:var(--muted);font-size:9.5px;margin-top:3px}@media(max-width:760px){.notification-panel{right:-42px}.header-tools{gap:5px}}';
  document.head.appendChild(notificationStyle);
  const accountBtn = document.getElementById('accountBtn');
  const headerTools = document.querySelector('.header-tools');
  let notificationButton = document.getElementById('notificationBtn');
  let notificationPanel = document.getElementById('notificationPanel');
  if (headerTools && !notificationButton) {
    const wrap = document.createElement('div');
    wrap.className = 'notifications';
    wrap.innerHTML = '<button class="icon-btn notification-btn" id="notificationBtn" type="button" aria-label="Bildirimler" aria-expanded="false" title="Bildirimler"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></svg><span class="notification-count" id="notificationCount" hidden></span></button><section class="notification-panel" id="notificationPanel" hidden><div class="notification-panel-head"><b>Bildirimler</b><button type="button" id="notificationReadAll">Tümünü okundu işaretle</button></div><div class="notification-list" id="notificationList"><p class="notification-empty">Bildirimler yükleniyor…</p></div></section>';
    headerTools.insertBefore(wrap, headerTools.querySelector('.account'));
    notificationButton = wrap.querySelector('#notificationBtn');
    notificationPanel = wrap.querySelector('#notificationPanel');
  }
  let notificationChannel = null;
  const notificationList = document.getElementById('notificationList');
  const notificationCount = document.getElementById('notificationCount');
  const notificationReadAll = document.getElementById('notificationReadAll');
  const closeNotifications = () => {
    if (notificationPanel) notificationPanel.hidden = true;
    notificationButton?.setAttribute('aria-expanded', 'false');
  };
  const loadNotifications = async () => {
    const u = getUser(), sb = getClient();
    if (!u || !sb || !notificationList) return;
    const { data, error } = await sb.from('community_notifications')
      .select('id,actor_username,notification_type,topic_id,topic_title,is_read,created_at')
      .eq('recipient_id', u.id).order('created_at', { ascending: false }).limit(15);
    if (error) {
      notificationList.innerHTML = '<p class="notification-empty">Bildirimler şu anda alınamıyor.</p>';
      console.warn('Bildirimler yüklenemedi:', error);
      return;
    }
    const rows = data || [];
    const unread = rows.filter(x => !x.is_read).length;
    if (notificationCount) {
      notificationCount.hidden = !unread;
      notificationCount.textContent = unread > 9 ? '9+' : String(unread);
    }
    if (!rows.length) {
      notificationList.innerHTML = '<p class="notification-empty">Henüz bildirimin yok.</p>';
      return;
    }
    notificationList.replaceChildren();
    rows.forEach(item => {
      const link = document.createElement('a');
      link.className = 'notification-item' + (item.is_read ? '' : ' unread');
      link.href = base + 'topluluk/konu.html?id=' + encodeURIComponent(item.topic_id);
      const strong = document.createElement('b');
      strong.textContent = item.actor_username || 'Bir üye';
      const action = document.createElement('span');
      action.textContent = item.notification_type === 'like' ? ' gönderini beğendi.' : ' gönderine yorum yaptı.';
      const title = document.createElement('small');
      title.textContent = item.topic_title || 'Topluluk gönderisi';
      const time = document.createElement('small');
      time.textContent = new Date(item.created_at).toLocaleString('tr-TR');
      const copy = document.createElement('span');
      copy.className = 'notification-copy';
      copy.append(strong, action, title, time);
      link.append(copy);
      link.addEventListener('click', () => {
        if (!item.is_read) sb.from('community_notifications').update({is_read:true}).eq('id',item.id).then(() => {});
      });
      notificationList.append(link);
    });
  };
  const syncNotificationUser = u => {
    if (notificationChannel && getClient()) getClient().removeChannel(notificationChannel);
    notificationChannel = null;
    if (notificationButton) notificationButton.hidden = !u;
    if (!u) {
      if (notificationCount) notificationCount.hidden = true;
      closeNotifications();
      if (notificationList) notificationList.innerHTML = '<p class="notification-empty">Bildirimleri görmek için giriş yap.</p>';
      return;
    }
    loadNotifications();
    const sb = getClient();
    if (sb) notificationChannel = sb.channel('community-notifications-' + u.id)
      .on('postgres_changes', {event:'INSERT',schema:'public',table:'community_notifications',filter:'recipient_id=eq.'+u.id}, loadNotifications)
      .subscribe();
  };
  notificationButton?.addEventListener('click', e => {
    e.stopPropagation();
    if (!getUser()) { openAuthModal('login'); return; }
    const open = notificationPanel.hidden;
    notificationPanel.hidden = !open;
    notificationButton.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) loadNotifications();
  });
  notificationReadAll?.addEventListener('click', async () => {
    const u = getUser(), sb = getClient();
    if (!u || !sb) return;
    const result = await sb.from('community_notifications').update({is_read:true}).eq('recipient_id',u.id).eq('is_read',false);
    if (result.error) showToast('Bildirimler güncellenemedi.');
    else loadNotifications();
  });
  notificationPanel?.addEventListener('click', e => e.stopPropagation());
  onUser(syncNotificationUser);
  const accountMenu = document.getElementById('accountMenu');
  const themeBtn = document.getElementById('themeBtn');
  const searchInput = document.getElementById('globalSearch');
  const searchPanel = document.getElementById('globalSuggest');
  const themeLabel = document.getElementById('amThemeLabel');
  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const mobileNav = document.getElementById('mobileNav');
  const closeMobileNav = () => {
    if (!mobileNav || !mobileMenuBtn) return;
    mobileNav.hidden = true;
    mobileMenuBtn.setAttribute('aria-expanded', 'false');
    mobileMenuBtn.setAttribute('aria-label', 'Menüyü aç');
  };
  mobileMenuBtn?.addEventListener('click', e => {
    e.stopPropagation();
    const open = mobileNav.hidden;
    mobileNav.hidden = !open;
    mobileMenuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    mobileMenuBtn.setAttribute('aria-label', open ? 'Menüyü kapat' : 'Menüyü aç');
  });
  mobileNav?.addEventListener('click', e => {
    if (e.target.closest('a')) closeMobileNav();
  });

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
      if (adminLink) adminLink.hidden = !['admin','super_admin'].includes(role);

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
    if (!e.target.closest('.notifications')) closeNotifications();
    if (!e.target.closest('.search-host')) closeAllSuggestions();
    if (!e.target.closest('.mobile-nav') && !e.target.closest('.mobile-menu-btn')) closeMobileNav();
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { closeAccount(); closeMobileNav(); closeNotifications(); }
  });

  /* global arama */
  if (searchInput && searchPanel) {
    import('./search.js').then(({ attachSuggest, closeAllSuggestions: close }) => {
      closeAllSuggestions = close;
      attachSuggest({ input: searchInput, panel: searchPanel, base });
    }).catch(error => console.warn('Arama modülü yüklenemedi:', error));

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
