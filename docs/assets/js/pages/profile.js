import { getClient, getUser, ready, onUser, openAuthModal, openModal, closeModal } from '../core/auth.js?v=20261214-authready2';
import { esc } from '../core/format.js';
import { showToast } from '../components/toast.js';
import { initialsOf } from './community.js';

const profileUrl = (base, id) => `${base}topluluk/profil.html?id=${encodeURIComponent(id)}`;
const ASSET_TYPES = {
  stock: 'Hisse senedi', etf: 'ETF', fund: 'Yatırım fonu', gold: 'Altın',
  fx: 'Döviz', crypto: 'Kripto varlık', bond: 'Tahvil / bono', other: 'Diğer'
};
const VISIBILITY = { public: 'Herkese açık', followers: 'Yalnızca takipçiler', private: 'Yalnızca ben' };
const SIDE = { buy: 'Alış', sell: 'Satış' };
const escAttr = value => esc(String(value ?? ''));

function money(value, currency) {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return '—';
  try { return new Intl.NumberFormat('tr-TR', { style: 'currency', currency: currency || 'TRY', maximumFractionDigits: 2 }).format(amount); }
  catch { return amount.toLocaleString('tr-TR', { maximumFractionDigits: 2 }) + ' ' + (currency || ''); }
}
function localDate() {
  const d = new Date();
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
}
function tradeDate(value) {
  if (!value) return '—';
  const d = new Date(value + 'T12:00:00');
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString('tr-TR');
}
const PRICE_CHECK_LABELS = {
  matched: 'Piyasa aralığıyla uyumlu',
  near: 'Kontrol gerekli · piyasa aralığına yakın',
  outlier: 'Piyasa aralığından belirgin farklı',
  unavailable: 'Piyasa verisiyle karşılaştırılamadı'
};
function transactionCard(tx, own) {
  const total = Number(tx.quantity) * Number(tx.unit_price);
  const signed = tx.side === 'buy' ? '+' : '−';
  return `<article class="portfolio-trade">
    <div class="portfolio-trade-main">
      <span class="portfolio-side ${tx.side === 'buy' ? 'is-buy' : 'is-sell'}">${SIDE[tx.side] || 'İşlem'}</span>
      <div class="portfolio-asset"><b>${esc(tx.symbol)}</b><span>${esc(ASSET_TYPES[tx.asset_type] || tx.asset_type)}${tx.asset_name ? ' · ' + esc(tx.asset_name) : ''}</span></div>
    </div>
    <div class="portfolio-trade-numbers">
      <b>${signed}${Number(tx.quantity).toLocaleString('tr-TR', { maximumFractionDigits: 8 })}</b>
      <span>${money(tx.unit_price, tx.currency)} / birim</span>
      <strong>${money(total, tx.currency)}</strong>
    </div>
    <div class="portfolio-trade-meta"><span>${tradeDate(tx.trade_date)}</span><span>${esc(VISIBILITY[tx.visibility] || 'Takipçi görünümü')}</span></div>
    ${tx.price_check_status ? `<div class="portfolio-price-check is-${escAttr(tx.price_check_status)}"><b>${esc(PRICE_CHECK_LABELS[tx.price_check_status] || 'Fiyat kontrolü')}</b>${tx.reference_low != null && tx.reference_high != null ? `<span>Günlük aralık: ${money(tx.reference_low, tx.reference_currency || tx.currency)} – ${money(tx.reference_high, tx.reference_currency || tx.currency)}</span>` : ''}${tx.reference_price != null ? `<span>Referans kapanış: ${money(tx.reference_price, tx.reference_currency || tx.currency)}</span>` : ''}${tx.reference_source ? `<small>${esc(tx.reference_source)} · ${tx.reference_at ? new Date(tx.reference_at).toLocaleString('tr-TR') : 'zaman bilgisi yok'}</small>` : ''}</div>` : ''}
    ${tx.note ? `<p class="portfolio-trade-note">${esc(tx.note)}</p>` : ''}
    ${own ? `<button class="btn ghost portfolio-delete" type="button" data-delete-trade="${tx.id}">Kaydı sil</button>` : ''}
  </article>`;
}

function openTransactionModal(sb, user, onDone) {
  openModal(`
    <h3>Portföye işlem ekle</h3>
    <p class="fsz-muted">Gerçekleşen alış veya satış işlemini kaydet. Bu kayıt aracı kurumdan doğrulanmaz; senin paylaştığın bilgidir.</p>
    <form id="portfolioTradeForm" class="fsz-form">
      <label>İşlem türü<select name="side"><option value="buy">Alış</option><option value="sell">Satış</option></select></label>
      <label>Varlık türü<select name="asset_type">${Object.entries(ASSET_TYPES).map(([v,l]) => `<option value="${v}">${l}</option>`).join('')}</select></label>
      <label>Varlık kodu / sembol<input name="symbol" required maxlength="24" placeholder="Örn. THYAO, AAPL, XAU"></label>
      <label>Varlık adı (isteğe bağlı)<input name="asset_name" maxlength="100" placeholder="Örn. Türk Hava Yolları"></label>
      <div class="portfolio-form-grid">
        <label>Adet / miktar<input name="quantity" type="number" min="0.00000001" step="any" required placeholder="10"></label>
        <label>Birim fiyat<input name="unit_price" type="number" min="0" step="any" required placeholder="250"></label>
      </div>
      <button class="btn ghost" id="checkPortfolioPrice" type="button" style="width:100%">Piyasa fiyatıyla karşılaştır</button>
      <div class="portfolio-price-check-result" id="portfolioPriceCheckResult" aria-live="polite"></div>
      <div class="portfolio-form-grid">
        <label>Para birimi<select name="currency"><option>TRY</option><option>USD</option><option>EUR</option><option>GBP</option><option>JPY</option></select></label>
        <label>İşlem tarihi<input name="trade_date" type="date" required min="${localDate()}" max="${localDate()}" value="${localDate()}"></label>
      </div>
      <label>Kimler görebilir?<select name="visibility"><option value="followers" selected>Yalnızca takipçilerim</option><option value="public">Giriş yapan herkes</option><option value="private">Yalnızca ben</option></select></label>
      <label>Not (isteğe bağlı)<textarea name="note" rows="2" maxlength="500" placeholder="İşlemle ilgili kısa not…"></textarea></label>
      <button class="btn primary" type="submit" style="width:100%">İşlemi kaydet</button>
      <p class="fsz-muted" id="portfolioTradeMsg" aria-live="polite"></p>
    </form>`, {
      onMount(modal) {
        let priceCheck = null;
        const form = modal.querySelector('#portfolioTradeForm');
        const checkButton = modal.querySelector('#checkPortfolioPrice');
        const checkResult = modal.querySelector('#portfolioPriceCheckResult');
        const invalidateCheck = () => {
          if (!priceCheck) return;
          priceCheck = null;
          checkResult.textContent = 'Bilgiler değişti. Kaydetmeden önce fiyatı yeniden karşılaştır.';
        };
        ['symbol', 'asset_type', 'currency', 'unit_price'].forEach(name => {
          form.elements[name].addEventListener('input', invalidateCheck);
          form.elements[name].addEventListener('change', invalidateCheck);
        });
        checkButton.onclick = async () => {
          const symbol = String(form.elements.symbol.value || '').trim().toLocaleUpperCase('tr-TR');
          const unitPrice = Number(form.elements.unit_price.value);
          if (!symbol || !Number.isFinite(unitPrice) || unitPrice <= 0) {
            checkResult.textContent = 'Önce geçerli bir varlık kodu ve sıfırdan büyük birim fiyat gir.';
            return;
          }
          checkButton.disabled = true;
          checkResult.textContent = 'Aynı gün piyasa verisi sorgulanıyor…';
          try {
            const { data, error } = await sb.functions.invoke('portfolio-price-check', {
              body: { symbol, asset_type: form.elements.asset_type.value, currency: form.elements.currency.value, unit_price: unitPrice }
            });
            if (error) throw error;
            priceCheck = data || { status: 'unavailable', message: 'Piyasa verisi alınamadı.' };
          } catch (error) {
            console.warn('Portföy fiyat karşılaştırması:', error);
            priceCheck = { status: 'unavailable', message: 'Fiyat servisine ulaşılamadı. İşlemi manuel olarak kaydedebilirsin.' };
          }
          const labels = {
            matched: '✓ Piyasa aralığıyla uyumlu',
            near: '! Fiyat piyasa aralığının çok az dışında',
            outlier: '⚠ Fiyat piyasa aralığından belirgin farklı',
            unavailable: '— Karşılaştırma yapılamadı'
          };
          const details = priceCheck.reference_low != null && priceCheck.reference_high != null
            ? ` Günlük aralık: ${money(priceCheck.reference_low, priceCheck.currency || form.elements.currency.value)} – ${money(priceCheck.reference_high, priceCheck.currency || form.elements.currency.value)}.`
            : '';
          checkResult.textContent = `${labels[priceCheck.status] || labels.unavailable}. ${priceCheck.message || ''}${details}`;
          checkResult.dataset.status = priceCheck.status || 'unavailable';
          checkButton.disabled = false;
        };
        form.onsubmit = async event => {
          event.preventDefault();
          const form = event.currentTarget;
          const values = Object.fromEntries(new FormData(form));
          const quantity = Number(values.quantity), price = Number(values.unit_price);
          const msg = modal.querySelector('#portfolioTradeMsg');
          const button = form.querySelector('[type="submit"]');
          if (values.trade_date !== localDate()) {
            msg.textContent = 'İşlem tarihi yalnızca bugünün tarihi olabilir.';
            return;
          }
          if (!Number.isFinite(quantity) || quantity <= 0 || !Number.isFinite(price) || price < 0) {
            msg.textContent = 'Adet pozitif, birim fiyat sıfır veya daha büyük olmalıdır.';
            return;
          }
          const symbol = String(values.symbol || '').trim().toLocaleUpperCase('tr-TR');
          if (!symbol || symbol.length > 24) { msg.textContent = 'Geçerli bir varlık kodu gir.'; return; }
          button.disabled = true; msg.textContent = 'Kaydediliyor…';
          const { error } = await sb.from('community_portfolio_transactions').insert({
            user_id: user.id, asset_type: values.asset_type, symbol,
            asset_name: String(values.asset_name || '').trim(),
            side: values.side, quantity, unit_price: price, currency: values.currency,
            trade_date: values.trade_date, visibility: values.visibility,
            note: String(values.note || '').trim(),
            price_check_status: priceCheck?.status || null,
            reference_price: priceCheck?.reference_price ?? null,
            reference_low: priceCheck?.reference_low ?? null,
            reference_high: priceCheck?.reference_high ?? null,
            reference_currency: priceCheck?.currency || null,
            reference_source: priceCheck?.reference_source || null,
            reference_at: priceCheck?.reference_at || null
          });
          button.disabled = false;
          if (error) { msg.textContent = 'İşlem kaydedilemedi. Lütfen tekrar dene.'; console.warn('Portföy kaydı:', error); return; }
          closeModal(); showToast('Portföy işlemi kaydedildi.'); onDone();
        };
      }
    }
  );
}

function openPositions(transactions) {
  const positions = new Map();
  for (const tx of transactions) {
    const key = [tx.asset_type, tx.symbol, tx.currency].join('|');
    const item = positions.get(key) || { asset_type: tx.asset_type, symbol: tx.symbol, currency: tx.currency, quantity: 0 };
    item.quantity += (tx.side === 'buy' ? 1 : -1) * Number(tx.quantity);
    positions.set(key, item);
  }
  return [...positions.values()].filter(x => Math.abs(x.quantity) > 0.00000001)
    .sort((a, b) => Math.abs(b.quantity) - Math.abs(a.quantity));
}

export function initProfilePage() {
  const root = document.getElementById('profileRoot');
  if (!root) return;
  const base = document.body.dataset.base || '../';
  let started = false;

  const start = async () => {
    const user = getUser();
    if (!user) {
      root.innerHTML = '<div class="feed-empty"><b>Üye profilleri topluluğa özeldir.</b><p>Profili görüntülemek için giriş yapın.</p><button class="btn primary" id="profileLogin">Giriş yap</button></div>';
      root.querySelector('#profileLogin')?.addEventListener('click', () => openAuthModal('login'));
      started = false;
      return;
    }
    if (started) return;
    started = true;
    try {
    const sb = getClient();
    const requestedId = new URLSearchParams(location.search).get('id');
    const targetId = requestedId || user.id;
    const own = targetId === user.id;
    if (!sb || !targetId) { root.innerHTML = '<div class="feed-empty">Profil yüklenemedi.</div>'; return; }

    if (own) {
      const metaName = String(user.user_metadata?.username || user.email?.split('@')[0] || 'uye');
      const { error } = await sb.from('community_profiles').upsert({
        user_id: user.id, username: metaName, display_name: metaName
      }, { onConflict: 'user_id', ignoreDuplicates: true });
      if (error) console.warn('Profil başlangıç kaydı yapılamadı', error);
    }

    const [p, topics, comments, followers, following, relation, txResult] = await Promise.all([
      sb.from('community_profiles').select('user_id,username,display_name,bio,created_at').eq('user_id', targetId).maybeSingle(),
      sb.from('topics').select('id,title,category,created_at', { count: 'exact' }).eq('user_id', targetId).order('created_at', { ascending: false }).limit(8),
      sb.from('comments').select('id', { count: 'exact', head: true }).eq('user_id', targetId),
      sb.from('community_follows').select('follower_id', { count: 'exact', head: true }).eq('following_id', targetId),
      sb.from('community_follows').select('following_id', { count: 'exact', head: true }).eq('follower_id', targetId),
      own ? Promise.resolve({ data: null }) : sb.from('community_follows').select('follower_id').eq('follower_id', user.id).eq('following_id', targetId).maybeSingle(),
      sb.from('community_portfolio_transactions').select('id,user_id,asset_type,symbol,asset_name,side,quantity,unit_price,currency,trade_date,visibility,note,price_check_status,reference_price,reference_low,reference_high,reference_currency,reference_source,reference_at,created_at').eq('user_id', targetId).order('trade_date', { ascending: false }).order('created_at', { ascending: false }).limit(100)
    ]);

    const profile = p.data;
    let fallbackUsername = '';
    if (!profile && !own) {
      const { data: latest } = await sb.from('topics').select('username').eq('user_id', targetId).order('created_at', { ascending: false }).limit(1).maybeSingle();
      if (!latest) { root.innerHTML = '<div class="feed-empty">Bu üye profili bulunamadı.</div>'; return; }
      fallbackUsername = latest.username || '';
    }
    const username = profile?.username || (own ? user.user_metadata?.username || user.email?.split('@')[0] : fallbackUsername || 'FinSözlük üyesi');
    const display = profile?.display_name || username;
    const bio = profile?.bio || '';
    const posts = topics.data || [];
    const transactions = txResult.data || [];
    if (txResult.error) console.warn('Portföy işlemleri yüklenemedi:', txResult.error);
    const positions = openPositions(transactions);
    const isFollowing = !!relation.data;
    const joined = profile?.created_at ? new Date(profile.created_at).toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' }) : '—';

    root.innerHTML = `
      <section class="profile-hero panel">
        <div class="profile-avatar">${esc(initialsOf(display))}</div>
        <div class="profile-identity"><span class="pc-cat">TOPLULUK ÜYESİ</span><h1>${esc(display)}</h1><p>@${esc(username)}</p><div class="profile-bio">${esc(bio || 'Henüz biyografi eklenmemiş.')}</div><small>Katılım: ${esc(joined)}</small></div>
        ${own ? '<button class="btn primary" id="editProfile">Profili düzenle</button>' : '<button class="btn primary" id="followProfile">'+(isFollowing ? 'Takibi bırak' : 'Takip et')+'</button>'}
      </section>
      <section class="profile-stats">
        <div class="panel"><b>${topics.count ?? posts.length}</b><span>Gönderi</span></div>
        <div class="panel"><b>${comments.count ?? 0}</b><span>Yorum</span></div>
        <div class="panel"><b>${followers.count ?? 0}</b><span>Takipçi</span></div>
        <div class="panel"><b>${following.count ?? 0}</b><span>Takip</span></div>
      </section>
      <section class="panel portfolio-panel">
        <div class="portfolio-heading"><div><span class="pc-cat">YATIRIM GEÇMİŞİ</span><h2>Portföy ve işlemler</h2><p class="side-note">${own ? 'Alış ve satışlarını kaydet; görünürlüğü her işlem için sen belirle.' : 'Bu üyenin seninle paylaştığı yatırım işlemleri.'}</p></div>
          ${own ? '<button class="btn primary" id="addPortfolioTrade">+ İşlem ekle</button>' : ''}
        </div>
        <div class="portfolio-summary">
          <div><b>${transactions.length}</b><span>Görülebilen işlem</span></div>
          <div><b>${positions.length}</b><span>Açık pozisyon</span></div>
        </div>
        ${positions.length ? `<div class="portfolio-positions"><h3>Açık pozisyonlar</h3><div class="portfolio-position-grid">${positions.map(x => `<div class="portfolio-position"><b>${esc(x.symbol)}</b><span>${esc(ASSET_TYPES[x.asset_type] || x.asset_type)}</span><strong>${x.quantity.toLocaleString('tr-TR', { maximumFractionDigits: 8 })} birim</strong></div>`).join('')}</div></div>` : '<p class="side-note portfolio-empty">Henüz paylaşılmış açık pozisyon yok.</p>'}
        <div class="portfolio-history-head"><h3>İşlem geçmişi</h3><span>En son 100 kayıt</span></div>
        <div class="portfolio-trade-list">${transactions.length ? transactions.map(tx => transactionCard(tx, own)).join('') : '<div class="feed-empty">Henüz görünür bir portföy işlemi yok.</div>'}</div>
        <p class="portfolio-disclaimer">Portföy bilgileri kullanıcı tarafından manuel girilir; aracı kurum kayıtlarıyla doğrulanmaz. Gösterilen adetler paylaşılan işlemlerden hesaplanır, canlı piyasa değeri veya getiri iddiası içermez.</p>
      </section>
      <section class="panel profile-posts"><div class="side-head"><h2>Son gönderiler</h2></div>
        ${posts.length ? posts.map(x => `<a class="side-post" href="${base}topluluk/konu.html?id=${x.id}"><span>${esc(x.category)}</span><b>${esc(x.title)}</b></a>`).join('') : '<p class="side-note">Henüz gönderi yok.</p>'}
      </section>`;

    root.querySelector('#followProfile')?.addEventListener('click', async e => {
      const btn = e.currentTarget; btn.disabled = true;
      const result = isFollowing
        ? await sb.from('community_follows').delete().eq('follower_id', user.id).eq('following_id', targetId)
        : await sb.from('community_follows').insert({ follower_id: user.id, following_id: targetId });
      if (result.error) { btn.disabled = false; showToast('Takip işlemi yapılamadı.'); return; }
      showToast(isFollowing ? 'Takipten çıkarıldın.' : 'Üye takip ediliyor.');
      started = false; start();
    });

    root.querySelector('#addPortfolioTrade')?.addEventListener('click', () => openTransactionModal(sb, user, () => { started = false; start(); }));
    root.querySelectorAll('[data-delete-trade]').forEach(button => button.addEventListener('click', async () => {
      const id = button.dataset.deleteTrade;
      if (!window.confirm('Bu portföy işlemini silmek istiyor musun?')) return;
      button.disabled = true;
      const { error } = await sb.from('community_portfolio_transactions').delete().eq('id', id).eq('user_id', user.id);
      if (error) { button.disabled = false; showToast('İşlem silinemedi.'); return; }
      showToast('Portföy işlemi silindi.'); started = false; start();
    }));

    root.querySelector('#editProfile')?.addEventListener('click', () => {
      root.innerHTML = `
        <section class="panel profile-edit"><h2>Profili düzenle</h2>
          <form id="profileForm" class="fsz-form">
            <label>Kullanıcı adı<input name="username" autocomplete="username" required minlength="3" maxlength="20" pattern="[A-Za-z0-9_]{3,20}" value="${esc(username)}"><small class="fsz-muted">3-20 karakter; İngilizce harf, rakam ve alt çizgi.</small></label>
            <label>Görünen ad<input name="display_name" required maxlength="40" value="${esc(display)}"></label>
            <label>Kısa biyografi<textarea name="bio" rows="4" maxlength="240" placeholder="Finans ve yatırım alanındaki ilgi alanların…">${esc(bio)}</textarea></label>
            <div class="profile-form-actions"><button class="btn primary" type="submit">Kaydet</button><button class="btn ghost" type="button" id="cancelProfile">Vazgeç</button></div>
            <p class="fsz-muted" id="profileMsg" aria-live="polite"></p>
          </form>
        </section>`;
      root.querySelector('#cancelProfile').onclick = () => { started = false; start(); };
      root.querySelector('#profileForm').onsubmit = async e => {
        e.preventDefault();
        const v = Object.fromEntries(new FormData(e.target));
        const msg = root.querySelector('#profileMsg'), btn = e.target.querySelector('[type=submit]');
        btn.disabled = true; msg.textContent = 'Kaydediliyor…';
        const nextUsername = String(v.username || '').trim();
        if (!/^[A-Za-z0-9_]{3,20}$/.test(nextUsername)) {
          btn.disabled = false; msg.textContent = 'Kullanıcı adı 3-20 karakter olmalı; yalnızca İngilizce harf, rakam ve _ kullanılabilir.'; return;
        }
        if (nextUsername !== username) {
          const usernameResult = await sb.rpc('fsz_update_my_username', { p_username: nextUsername });
          if (usernameResult.error) {
            btn.disabled = false;
            msg.textContent = /zaten alınmış|duplicate key|unique constraint/i.test(usernameResult.error.message || '')
              ? 'Bu kullanıcı adı zaten alınmış. Başka bir kullanıcı adı deneyin.'
              : 'Kullanıcı adı güncellenemedi. Lütfen tekrar deneyin.';
            return;
          }
          const metadataResult = await sb.auth.updateUser({ data: { username: nextUsername } });
          if (metadataResult.error) console.warn('Kullanıcı adı oturum bilgisine aktarılamadı:', metadataResult.error);
        }
        const result = await sb.from('community_profiles')
          .update({ display_name: v.display_name.trim(), bio: v.bio.trim() })
          .eq('user_id', user.id);
        btn.disabled = false;
        if (result.error) { msg.textContent = 'Profil bilgileri kaydedilemedi. Tekrar deneyin.'; return; }
        window.dispatchEvent(new CustomEvent('fsz:profile-updated'));
        showToast('Profil güncellendi.'); started = false; start();
      };
    });
    } catch (error) {
      console.error('Profil yüklenirken hata oluştu:', error);
      started = false;
      root.innerHTML = '<div class="feed-empty"><b>Profil şu anda yüklenemedi.</b><p>Bağlantı veya üyelik servisi yanıt vermemiş olabilir. Yeniden deneyebilirsin.</p><button class="btn primary" id="profileRetry" type="button">Yeniden dene</button></div>';
      root.querySelector('#profileRetry')?.addEventListener('click', () => start());
    }
  };

  ready.then(() => { onUser(() => { started = false; start(); }); });
}
