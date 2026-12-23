import { ROWS } from '../data/rows.js';
import { esc } from '../core/format.js';
import { openCompanyDrawer } from '../components/drawer.js';
import { getClient, getUser, onUser, ready, openAuthModal, openModal, closeModal } from '../core/auth.js?v=20261214-authready2';
import { showToast } from '../components/toast.js';
import { getSiteSettings } from '../core/site-settings.js?v=20261212-6';

export const CATS = ['Şirket analizleri', 'Çeyreklik sonuçlar', 'Yatırım fikirleri', 'Genel sohbet'];

export const initialsOf = n => (String(n || '?').replace(/[^A-Za-zÇĞİÖŞÜçğıöşü0-9]/g, '').slice(0, 2) || '?').toLocaleUpperCase('tr-TR');

export function publishedAt(d) {
  const date = new Date(d);
  if (Number.isNaN(date.getTime())) return 'Tarih bilgisi yok';
  return new Intl.DateTimeFormat('tr-TR', { dateStyle: 'long', timeStyle: 'short' }).format(date);
}

export function ago(d) {
  const m = Math.max(0, Math.round((Date.now() - new Date(d)) / 6e4));
  return m < 1 ? 'şimdi' : m < 60 ? m + ' dk önce' : m < 1440 ? Math.round(m / 60) + ' sa önce' : Math.round(m / 1440) + ' gün önce';
}

/** Metindeki $NVDA gibi etiketlerden, listede olan şirket kodlarını çıkarır. */
export function tickersIn(text) {
  const known = new Set(ROWS.map(r => r.ticker));
  return [...new Set([...String(text || '').matchAll(/\$([A-Z][A-Z.\-]{0,5})/g)].map(m => m[1]))].filter(t => known.has(t));
}

function portfolioActivityCard(tx, base, profile) {
  const name = profile?.display_name || profile?.username || 'FinSözlük üyesi';
  const username = profile?.username || '';
  const isBuy = tx.side === 'buy';
  const quantity = Number(tx.quantity).toLocaleString('tr-TR', { maximumFractionDigits: 8 });
  const money = value => {
    if (value == null || !Number.isFinite(Number(value))) return '—';
    try { return new Intl.NumberFormat('tr-TR', { style: 'currency', currency: tx.currency || 'TRY', maximumFractionDigits: 6 }).format(Number(value)); }
    catch { return Number(value).toLocaleString('tr-TR') + ' ' + (tx.currency || ''); }
  };
  const date = tx.trade_date ? new Date(tx.trade_date + 'T12:00:00').toLocaleDateString('tr-TR') : 'Tarih yok';
  const checks = { matched: 'Piyasa aralığıyla uyumlu', near: 'Piyasa fiyatına yakın', discrepant: 'Piyasa fiyatından belirgin farklı', unavailable: 'Piyasa verisi karşılaştırılamadı' };
  return `<article class="post-card portfolio-activity-card">
    <div class="pc-head"><span class="pc-cat">PORTFÖY İŞLEMİ</span><span class="pc-time">${esc(date)}</span></div>
    <div class="portfolio-activity-title"><span class="portfolio-activity-side ${isBuy ? 'buy' : 'sell'}">${isBuy ? 'ALIŞ' : 'SATIŞ'}</span><strong>${esc(tx.symbol)}${tx.asset_name ? ' · ' + esc(tx.asset_name) : ''}</strong></div>
    <div class="portfolio-activity-details"><span>${quantity} adet</span><b>${esc(money(tx.unit_price))} / birim</b><strong>${esc(money(Number(tx.quantity) * Number(tx.unit_price)))}</strong></div>
    ${tx.price_check_status ? `<div class="portfolio-price-check is-${esc(tx.price_check_status)}"><b>${esc(checks[tx.price_check_status] || 'Fiyat kontrolü')}</b>${tx.reference_price != null ? `<span>Referans: ${esc(money(tx.reference_price))}</span>` : ''}${tx.reference_low != null && tx.reference_high != null ? `<span>Günlük aralık: ${esc(money(tx.reference_low))} – ${esc(money(tx.reference_high))}</span>` : ''}</div>` : ''}
    ${tx.note ? `<p>${esc(tx.note)}</p>` : ''}
    <div class="pc-foot"><a class="pc-author" href="${base}topluluk/profil.html?id=${encodeURIComponent(tx.user_id)}"><span class="pc-avatar">${esc(initialsOf(name))}</span>${esc(name)}${username ? ' · @' + esc(username) : ''}</a><span class="pc-replies">Kullanıcı beyanı</span></div>
  </article>`;
}

function postCard(p, base) {
  const tickers = tickersIn(p.title + ' ' + p.body)
    .map(t => `<button class="mini-ticker" data-ticker="${esc(t)}" aria-label="${esc(t)} detayını aç">${esc(t)}</button>`)
    .join('');
  const excerpt = p.body.length > 190 ? p.body.slice(0, 190).trimEnd() + '…' : p.body;
  const replies = p.comments && p.comments[0] ? p.comments[0].count : 0;
  const likes = p.likes && p.likes[0] ? p.likes[0].count : 0;
  return `<article class="post-card">
    <div class="pc-head"><span class="pc-cat">${esc(p.category)}</span><span class="pc-time" title="${esc(publishedAt(p.created_at))}">${esc(publishedAt(p.created_at))}</span></div>
    <h3><a href="${base}topluluk/konu.html?id=${encodeURIComponent(p.id)}">${esc(p.title)}</a></h3>
    <p>${esc(excerpt)}</p>
    <div class="pc-foot">
      <a class="pc-author" href="${base}topluluk/profil.html?id=${encodeURIComponent(p.user_id || '')}" aria-label="${esc(p.username)} profilini aç"><span class="pc-avatar">${esc(initialsOf(p.username))}</span>${esc(p.username)}</a>
      <span class="pc-replies">♡ ${likes} · 💬 ${replies}</span>
      <span class="pc-tickers">${tickers}</span>
    </div>
  </article>`;
}

export async function openNewTopic(onDone) {
  const settings = await getSiteSettings();
  if (!settings.community_posting_enabled) { showToast('Yeni gönderi oluşturma şu anda kapalı.'); return; }
  if (!getUser()) { openAuthModal('login'); return; }
  openModal(
    `<h3>Yeni gönderi</h3>
     <p class="fsz-muted">Yatırım tavsiyesi vermeden, veri ve yöntemle yaz. Şirket etiketlemek için $NVDA gibi yaz.</p>
     <form id="fszTopic" class="fsz-form">
       <label>Kategori<select name="category">${CATS.map(c => `<option>${esc(c)}</option>`).join('')}</select></label>
       <label>Başlık<input name="title" required minlength="5" maxlength="140" placeholder="En az 5 karakter"></label>
       <label>Metin<textarea name="body" required maxlength="5000" rows="6"></textarea></label>
       <button class="btn primary" type="submit" style="width:100%">Yayınla</button>
       <p id="fszTopicMsg" class="fsz-muted" aria-live="polite"></p>
     </form>`,
    {
      onMount(m) {
        m.querySelector('#fszTopic').onsubmit = async e => {
          e.preventDefault();
          const v = Object.fromEntries(new FormData(e.target)), msg = m.querySelector('#fszTopicMsg');
          const btn = e.target.querySelector('button[type=submit]'); btn.disabled = true; msg.textContent = 'Gönderiliyor…';
          const { error } = await getClient().from('topics').insert({ category: v.category, title: v.title.trim(), body: v.body.trim() });
          btn.disabled = false;
          if (error) { msg.textContent = 'Gönderi oluşturulamadı: ' + (error.message || 'bilinmeyen hata'); return; }
          closeModal(); showToast('Gönderin yayınlandı.'); onDone && onDone();
        };
      }
    }
  );
}


export function openCommunityReport(targetType, targetId) {
  if (!getUser()) { openAuthModal('login'); return; }
  const labels = { spam: 'Spam', abuse: 'Uygunsuz içerik', misinformation: 'Yanıltıcı bilgi', harassment: 'Taciz / hakaret', other: 'Diğer' };
  openModal(`
    <h3>İçeriği bildir</h3>
    <p class="fsz-muted">Bildirim yalnızca yetkili moderatörler tarafından incelenir.</p>
    <form id="communityReportForm" class="fsz-form">
      <label>Bildirim nedeni<select name="reason">${Object.entries(labels).map(([v,l]) => `<option value="${v}">${l}</option>`).join('')}</select></label>
      <label>Açıklama (isteğe bağlı)<textarea name="details" rows="3" maxlength="500" placeholder="Kısaca açıklayın…"></textarea></label>
      <button class="btn primary" type="submit" style="width:100%">Bildirimi gönder</button>
      <p class="fsz-muted" id="communityReportMsg" aria-live="polite"></p>
    </form>`, {
      onMount(m) {
        m.querySelector('#communityReportForm').onsubmit = async e => {
          e.preventDefault();
          const v = Object.fromEntries(new FormData(e.target));
          const msg = m.querySelector('#communityReportMsg'), btn = e.target.querySelector('[type=submit]');
          btn.disabled = true; msg.textContent = 'Gönderiliyor…';
          const { error } = await getClient().from('community_reports').insert({
            reporter_id: getUser().id, target_type: targetType, target_id: Number(targetId),
            reason: v.reason, details: v.details.trim()
          });
          btn.disabled = false;
          if (error) { msg.textContent = 'Bildirim gönderilemedi. Veritabanı kurulumu tamamlanmış mı kontrol edin.'; return; }
          closeModal(); showToast('Bildirimin moderasyon ekibine iletildi.');
        };
      }
    }
  );
}

export function initCommunityPage() {
  const feed = document.getElementById('postFeed');
  const cats = document.getElementById('postCats');
  if (!feed || !cats) return;
  const base = document.body.dataset.base || '';
  let cat = 'Tümü', all = [], query = '', sort = 'new';
  let scope = 'all', memberSearchTimer = null;

  cats.innerHTML = ['Tümü', ...CATS].map((c, i) => `<button class="chip ${i === 0 ? 'on' : ''}" data-cat="${esc(c)}">${esc(c)}</button>`).join('');

  const searchInput = document.getElementById('communitySearch');
  const sortSelect = document.getElementById('communitySort');
  const setText = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };

  let activityProfiles = new Map();
  const render = () => {
    let list = cat === 'Tümü' ? [...all] : all.filter(p => p.feed_type !== 'portfolio' && p.category === cat);
    const q = query.trim().toLocaleLowerCase('tr-TR');
    if (q) list = list.filter(p => [p.title, p.body, p.username, p.category, p.symbol, p.asset_name].some(v => String(v || '').toLocaleLowerCase('tr-TR').includes(q)));
    if (sort === 'popular') {
      list.sort((a, b) => {
        const score = p => (p.likes?.[0]?.count || 0) + (p.comments?.[0]?.count || 0);
        return score(b) - score(a) || new Date(b.created_at || b.trade_date) - new Date(a.created_at || a.trade_date);
      });
    } else list.sort((a, b) => new Date(b.created_at || b.trade_date) - new Date(a.created_at || a.trade_date));
    feed.innerHTML = list.length ? list.map(p => p.feed_type === 'portfolio'
      ? portfolioActivityCard(p, base, activityProfiles.get(p.user_id))
      : postCard(p, base)).join('')
      : `<div class="feed-empty">${q ? 'Aramanla eşleşen içerik bulunamadı.' : 'Henüz içerik yok. İlk gönderiyi sen yaz veya takip etmeye başla.'}</div>`;
    feed.querySelectorAll('[data-ticker]').forEach(btn => btn.addEventListener('click', e => {
      e.preventDefault(); e.stopPropagation();
      const row = ROWS.find(r => r.ticker === btn.dataset.ticker);
      if (row) openCompanyDrawer(row);
    }));
    const topics = all.filter(p => p.feed_type !== 'portfolio');
    setText('statPosts', topics.length.toLocaleString('tr-TR'));
    setText('statAuthors', new Set(topics.map(p => p.username)).size.toLocaleString('tr-TR'));
    setText('statReplies', topics.reduce((a, p) => a + (p.comments?.[0]?.count || 0), 0).toLocaleString('tr-TR'));
  };
  const load = async () => {
    const settings = await getSiteSettings();
    if (settings.member_only_community && !getUser()) {
      feed.innerHTML = '<div class="feed-empty"><b>Topluluk üyelere özeldir.</b><p>Gönderileri ve yorumları görmek için giriş yapın.</p><button class="btn primary" id="communityLogin">Giriş yap / Kayıt ol</button></div>';
      feed.querySelector('#communityLogin')?.addEventListener('click', () => openAuthModal('login'));
      return;
    }
    const sb = getClient();
    if (!sb) { feed.innerHTML = '<div class="feed-empty">Topluluk servisine ulaşılamadı. Sayfayı yenileyin.</div>'; return; }
    feed.innerHTML = '<div class="feed-empty">Yükleniyor…</div>';
    let topicsQuery = sb.from('topics')
      .select('id,user_id,username,category,title,body,created_at,comments(count),likes(count)')
      .order('created_at', { ascending: false });
    let followedIds = null;
    if (scope === 'following') {
      const currentUser = getUser();
      if (!currentUser) {
        feed.innerHTML = '<div class="feed-empty"><b>Takip akışı için giriş yap.</b><p>Giriş yaptıktan sonra takip ettiğin kişilerin gönderilerini ve paylaşıma açtıkları işlemleri burada görebilirsin.</p><button class="btn primary" id="followingLogin">Giriş yap</button></div>';
        feed.querySelector('#followingLogin')?.addEventListener('click', () => openAuthModal('login'));
        return;
      }
      const { data: relations, error: followError } = await sb.from('community_follows').select('following_id').eq('follower_id', currentUser.id).limit(300);
      if (followError) { feed.innerHTML = '<div class="feed-empty">Takip listesi yüklenemedi. Lütfen tekrar deneyin.</div>'; console.warn(followError); return; }
      followedIds = (relations || []).map(row => row.following_id).filter(Boolean);
      if (!followedIds.length) {
        all = []; render();
        feed.innerHTML = '<div class="feed-empty"><b>Henüz kimseyi takip etmiyorsun.</b><p>Sağdaki Üye bul alanından üyeleri arayıp takip etmeye başlayabilirsin.</p></div>';
        return;
      }
      topicsQuery = topicsQuery.in('user_id', followedIds);
    }
    const [topicsResult, transactionsResult] = await Promise.all([
      topicsQuery.limit(60),
      (() => {
        let txQuery = sb.from('community_portfolio_transactions')
          .select('id,user_id,asset_type,symbol,asset_name,side,quantity,unit_price,currency,trade_date,visibility,note,price_check_status,reference_price,reference_low,reference_high,reference_currency,reference_source,reference_at,created_at')
          .order('trade_date', { ascending: false }).order('created_at', { ascending: false });
        if (followedIds) txQuery = txQuery.in('user_id', followedIds);
        return txQuery.limit(60);
      })()
    ]);
    if (topicsResult.error) { feed.innerHTML = '<div class="feed-empty">Gönderiler yüklenemedi. Sayfayı yenileyin.</div>'; console.warn(topicsResult.error); return; }
    const topics = (topicsResult.data || []).map(row => ({ ...row, feed_type: 'topic' }));
    const transactions = transactionsResult.error ? [] : (transactionsResult.data || []).map(row => ({ ...row, feed_type: 'portfolio' }));
    if (transactionsResult.error) console.warn('Topluluk portföy hareketleri yüklenemedi:', transactionsResult.error);
    const authorIds = [...new Set(transactions.map(row => row.user_id).filter(Boolean))];
    activityProfiles = new Map();
    if (authorIds.length) {
      const { data: profiles, error: profilesError } = await sb.from('community_profiles').select('user_id,username,display_name').in('user_id', authorIds);
      if (!profilesError) (profiles || []).forEach(profile => activityProfiles.set(profile.user_id, profile));
    }
    all = [...topics, ...transactions];
    render();
  };

  cats.addEventListener('click', e => {
    const btn = e.target.closest('[data-cat]'); if (!btn) return;
    cat = btn.dataset.cat;
    cats.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', c === btn));
    render();
  });

  document.getElementById('feedScope')?.addEventListener('click', event => {
    const button = event.target.closest('[data-scope]');
    if (!button) return;
    scope = button.dataset.scope;
    document.querySelectorAll('#feedScope [data-scope]').forEach(item => item.classList.toggle('active', item === button));
    load();
  });

  const followingList = document.getElementById('followingPeopleList');
  const followingCount = document.getElementById('followingPeopleCount');
  const loadFollowingPeople = async () => {
    if (!followingList) return;
    const currentUser = getUser();
    if (!currentUser) {
      followingList.innerHTML = '<p class="member-search-empty">Takip listesini görmek için giriş yap.</p>';
      return;
    }
    const sb = getClient();
    const { data: links, error } = await sb.from('community_follows').select('following_id').eq('follower_id', currentUser.id).order('created_at', { ascending: false }).limit(40);
    if (error) { followingList.innerHTML = '<p class="member-search-empty">Takip listesi yüklenemedi.</p>'; return; }
    const ids = (links || []).map(x => x.following_id);
    if (followingCount) followingCount.textContent = ids.length + ' kişi';
    if (!ids.length) { followingList.innerHTML = '<p class="member-search-empty">Henüz takip ettiğin üye yok. Üye bul alanını kullan.</p>'; return; }
    const { data: people, error: peopleError } = await sb.from('community_profiles').select('user_id,username,display_name').in('user_id', ids).limit(40);
    if (peopleError) { followingList.innerHTML = '<p class="member-search-empty">Üye bilgileri yüklenemedi.</p>'; return; }
    const byId = new Map((people || []).map(person => [person.user_id, person]));
    followingList.innerHTML = ids.map(id => {
      const person = byId.get(id);
      if (!person) return '';
      const name = person.display_name || person.username || 'FinSözlük üyesi';
      return `<div class="following-person"><span class="following-person-avatar">${esc(initialsOf(name))}</span><div class="following-person-info"><a href="${base}topluluk/profil.html?id=${encodeURIComponent(id)}">${esc(name)}</a><small>@${esc(person.username)}</small></div></div>`;
    }).join('') || '<p class="member-search-empty">Takip ettiğin üyeler henüz profil bilgilerini tamamlamamış.</p>';
  };

  const memberInput = document.getElementById('memberSearch');
  const memberResults = document.getElementById('memberSearchResults');
  const searchMembers = async () => {
    if (!memberInput || !memberResults) return;
    const term = memberInput.value.trim().replace(/[^A-Za-z0-9ÇĞİÖŞÜçğıöşü_ .-]/g, ' ');
    if (term.length < 2) {
      memberResults.innerHTML = '<p class="member-search-empty">En az 2 karakter yaz.</p>';
      return;
    }
    const currentUser = getUser();
    if (!currentUser) {
      memberResults.innerHTML = '<p class="member-search-empty">Üye araması için giriş yapmalısın. <button class="btn ghost" id="memberSearchLogin">Giriş yap</button></p>';
      memberResults.querySelector('#memberSearchLogin')?.addEventListener('click', () => openAuthModal('login'));
      return;
    }
    const sb = getClient();
    memberResults.innerHTML = '<p class="member-search-empty">Üyeler aranıyor…</p>';
    const { data: people, error } = await sb.from('community_profiles')
      .select('user_id,username,display_name,bio')
      .or(`username.ilike.%${term}%,display_name.ilike.%${term}%`)
      .limit(12);
    if (error) { memberResults.innerHTML = '<p class="member-search-empty">Üye araması şu anda yapılamıyor.</p>'; console.warn(error); return; }
    const { data: links } = await sb.from('community_follows').select('following_id').eq('follower_id', currentUser.id);
    const followed = new Set((links || []).map(row => row.following_id));
    const matches = (people || []).filter(person => person.user_id !== currentUser.id);
    if (!matches.length) { memberResults.innerHTML = '<p class="member-search-empty">Eşleşen üye bulunamadı.</p>'; return; }
    memberResults.innerHTML = matches.map(person => {
      const name = person.display_name || person.username || 'FinSözlük üyesi';
      const isFollowing = followed.has(person.user_id);
      return `<div class="member-result" data-member-id="${esc(person.user_id)}">
        <span class="member-result-avatar">${esc(initialsOf(name))}</span>
        <div class="member-result-info"><a href="${base}topluluk/profil.html?id=${encodeURIComponent(person.user_id)}">${esc(name)}</a><small>@${esc(person.username)}</small></div>
        <button class="member-follow-btn ${isFollowing ? 'following' : ''}" type="button" data-follow-user="${esc(person.user_id)}">${isFollowing ? 'Takipte' : 'Takip et'}</button>
      </div>`;
    }).join('');
    memberResults.querySelectorAll('[data-follow-user]').forEach(button => button.addEventListener('click', async () => {
      const targetId = button.dataset.followUser;
      const wasFollowing = followed.has(targetId);
      button.disabled = true;
      const result = wasFollowing
        ? await sb.from('community_follows').delete().eq('follower_id', currentUser.id).eq('following_id', targetId)
        : await sb.from('community_follows').insert({ follower_id: currentUser.id, following_id: targetId });
      if (result.error) { button.disabled = false; showToast('Takip işlemi yapılamadı.'); return; }
      showToast(wasFollowing ? 'Takipten çıkarıldın.' : 'Üye takip ediliyor.');
      searchMembers(); loadFollowingPeople();
      if (scope === 'following') load();
    }));
  };

  memberInput?.addEventListener('input', () => {
    clearTimeout(memberSearchTimer);
    memberSearchTimer = setTimeout(searchMembers, 280);
  });

  searchInput?.addEventListener('input', () => { query = searchInput.value; render(); });
  sortSelect?.addEventListener('change', () => { sort = sortSelect.value; render(); });
  document.getElementById('newPostBtn')?.addEventListener('click', () => openNewTopic(load));
  ready.then(() => {
    const u = getUser();
    if (['admin','super_admin','moderator'].includes(u?.app_metadata?.role)) {
      const actions = document.querySelector('.head-actions');
      if (actions && !document.getElementById('moderationLink')) {
        const link = document.createElement('a');
        link.id = 'moderationLink'; link.className = 'btn ghost';
        link.href = base + 'topluluk/moderasyon.html'; link.textContent = 'Moderasyon';
        actions.appendChild(link);
      }
    }
  });

  feed.innerHTML = '<div class="feed-empty">Yükleniyor…</div>';
  ready.then(() => {
    load();
    loadFollowingPeople();
    onUser(() => { load(); loadFollowingPeople(); if (memberInput?.value.trim().length >= 2) searchMembers(); });
  });
}


/** Ana sayfa sağ panelinde yalnızca Supabase'den gelen gerçek gönderileri gösterir. */
export function initCommunityPreview() {
  const host = document.getElementById('communityPreviewFeed');
  if (!host) return;
  const base = document.body.dataset.base || '';
  let requestId = 0;
  const withTimeout = (promise, ms) => new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('İstek zaman aşımına uğradı')), ms);
    promise.then(value => { clearTimeout(timer); resolve(value); }, error => { clearTimeout(timer); reject(error); });
  });

  const renderPreview = rows => {
    if (!rows.length) {
      host.innerHTML = '<div class="community-preview-empty">Henüz yayınlanmış konu yok.</div>';
      return;
    }
    host.innerHTML = rows.map(p => {
      const replies = p.comments && p.comments[0] ? p.comments[0].count : 0;
      const title = esc(p.title || '');
      const category = esc(p.category || 'Genel sohbet');
      const author = esc(p.username || 'Üye');
      return `<a class="post" href="${base}topluluk/konu.html?id=${encodeURIComponent(p.id)}">
        <span class="cat">${category}</span>
        <span class="ttl">${title}</span>
        <span class="meta">@${author} · ${esc(publishedAt(p.created_at))} · ${replies} yanıt</span>
      </a>`;
    }).join('');
  };

  const loadPreview = async () => {
    const currentRequest = ++requestId;
    host.innerHTML = '<div class="community-preview-empty">Topluluk gönderileri yükleniyor…</div>';
    try {
      const settings = await withTimeout(getSiteSettings(), 6000).catch(() => ({}));
      if (currentRequest !== requestId) return;
      if (settings.member_only_community && !getUser()) {
        host.innerHTML = '<div class="community-preview-empty">Topluluk gönderileri yalnızca üyelere açıktır. <button class="btn ghost" id="previewLogin">Giriş yap</button></div>';
        host.querySelector('#previewLogin')?.addEventListener('click', () => openAuthModal('login'));
        return;
      }

      const sb = getClient();
      if (!sb) {
        host.innerHTML = '<div class="community-preview-empty">Topluluk servisine şu anda bağlanılamıyor. Lütfen daha sonra tekrar deneyin.</div>';
        return;
      }

      const { data, error } = await withTimeout(
        sb.from('topics')
          .select('id,username,category,title,created_at,comments(count)')
          .order('created_at', { ascending: false }).limit(2),
        12000
      );
      if (currentRequest !== requestId) return;
      if (error) throw error;
      renderPreview(data || []);
    } catch (error) {
      if (currentRequest !== requestId) return;
      console.warn('Ana sayfa topluluk önizlemesi yüklenemedi', error);
      host.innerHTML = '<div class="community-preview-empty">Topluluk gönderileri şu anda yüklenemiyor. Lütfen daha sonra tekrar deneyin.</div>';
    }
  };

  loadPreview();
  ready.then(() => {
    loadPreview();
    onUser(() => loadPreview());
  }).catch(error => {
    console.warn('Topluluk oturum hazırlığı başarısız', error);
    if (host.querySelector('.community-preview-empty')?.textContent.includes('yükleniyor')) {
      host.innerHTML = '<div class="community-preview-empty">Topluluk şu anda yüklenemiyor. Lütfen daha sonra tekrar deneyin.</div>';
    }
  });
}
