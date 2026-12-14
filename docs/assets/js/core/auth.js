/**
 * Üyelik (Supabase). Aşağıdaki iki değer herkese açıktır; gizli anahtar buraya yazılmaz.
 * CDN'den yüklenemezse site üyeliksiz çalışmaya devam eder.
 */
import { getFavs, replaceFavs, clearFavs } from './store.js?v=20261213-favs1';
import { esc } from './format.js';
import { showToast } from '../components/toast.js';

const SB_URL = 'https://hqiiirazqmqvromdahre.supabase.co';
const SB_KEY = 'sb_publishable_XqaKBaUFDSk3kxHG3pT6Yw_QzXu6_4M';

let client = null;
let user = null;
let readyRes;
export const ready = new Promise(r => (readyRes = r));
const listeners = new Set();

export const getClient = () => client;
export const getUser = () => user;
export const username = u => (u && u.user_metadata && u.user_metadata.username) || (u && u.email ? u.email.split('@')[0] : '');
export const initials = u => {
  const n = username(u).replace(/[^A-Za-zÇĞİÖŞÜçğıöşü0-9]/g, '');
  return (n.slice(0, 2) || '?').toLocaleUpperCase('tr-TR');
};

export function onUser(cb) {
  listeners.add(cb);
  cb(user);
  return () => listeners.delete(cb);
}

function setUser(u) {
  const nextUser = u || null;
  const changed = (nextUser && nextUser.id) !== (user && user.id);
  if (changed) {
    user = nextUser;
    // Önceki hesabın favorilerini yeni hesaba taşımadan belleği temizle.
    prevFavs = new Set();
    clearFavs();
  } else {
    user = nextUser;
  }
  listeners.forEach(cb => cb(user));
  if (changed && user) syncFavs();
}

function authError(e) {
  const m = String((e && e.message) || e || '');
  if (/Invalid login/i.test(m)) return 'E-posta veya şifre hatalı.';
  if (/Email not confirmed/i.test(m)) return 'E-postanı henüz doğrulamadın. Gelen kutundaki bağlantıya tıkla.';
  if (/already registered|already been registered/i.test(m)) return 'Bu e-posta zaten kayıtlı. Giriş yapmayı dene.';
  if (/Database error saving new user/i.test(m)) return 'Üyelik kaydı sunucuda tamamlanamadı. Lütfen tekrar dene. Sorun sürerse destek ekibine bildir.';
  if (/Yeni üye kaydı şu anda kapalı|Google ile kayıt şu anda kapalı/i.test(m)) return m;
  if (/rate limit/i.test(m)) return 'Çok fazla deneme yapıldı. Biraz bekleyip tekrar dene.';
  if (/Password/i.test(m)) return 'Şifre en az 8 karakter olmalı.';
  return 'İşlem başarısız oldu. Biraz sonra tekrar dene.';
}

export async function initAuth() {
  try {
    const sources = [
      'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm',
      'https://esm.sh/@supabase/supabase-js@2'
    ];
    let lastError = null;
    for (const source of sources) {
      try {
        const mod = await import(source);
        client = mod.createClient(SB_URL, SB_KEY, {
          auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
        });
        break;
      } catch (error) {
        lastError = error;
        console.warn('Supabase istemcisi bu CDN kaynağından başlatılamadı.', error);
      }
    }
    if (!client) throw lastError || new Error('Supabase istemcisi oluşturulamadı.');

    // Oturum okuma hatası istemcinin kendisini devre dışı bırakmamalı.
    client.auth.onAuthStateChange((_event, session) => setUser(session && session.user));
    try {
      const { data, error } = await client.auth.getSession();
      if (error) console.warn('Mevcut oturum okunamadı; giriş yine de kullanılabilir.', error);
      setUser(data?.session?.user || null);
    } catch (sessionError) {
      console.warn('Mevcut oturum okunamadı; giriş yine de kullanılabilir.', sessionError);
      setUser(null);
    }
  } catch (e) {
    console.error('Supabase üyelik istemcisi başlatılamadı.', e);
    client = null;
    setUser(null);
  } finally {
    readyRes();
  }
}

export async function signOut() {
  if (client) await client.auth.signOut();
  showToast('Çıkış yapıldı.');
}

/* ---------- favoriler: her hesap için Supabase tek kaynak ---------- */

let byCik = Object.create(null);
let byTicker = Object.create(null);
let companyMapsPromise = null;
async function ensureCompanyMaps() {
  if (!companyMapsPromise) {
    companyMapsPromise = import('../data/rows.js?v=20261214-bootfix1').then(({ ROWS }) => {
      byCik = Object.fromEntries(ROWS.map(r => [r.cik, r.ticker]));
      byTicker = Object.fromEntries(ROWS.map(r => [r.ticker, r.cik]));
    }).catch(error => {
      companyMapsPromise = null;
      console.warn('Şirket eşleştirme verisi henüz yüklenemedi:', error);
    });
  }
  return companyMapsPromise;
}
let prevFavs = getFavs();

async function syncFavs() {
  const syncingUser = user;
  if (!client || !syncingUser) return;
  await ensureCompanyMaps();
  try {
    const { data, error } = await client
      .from('favorites')
      .select('cik')
      .eq('user_id', syncingUser.id);
    if (error) throw error;
    // İstek sürerken hesap değiştiyse eski yanıtı ekrana uygulama.
    if (!user || user.id !== syncingUser.id) return;
    const accountFavs = (data || []).map(x => byCik[x.cik]).filter(Boolean);
    prevFavs = new Set(accountFavs);
    replaceFavs(accountFavs);
  } catch (e) {
    console.warn('Hesap favorileri yüklenemedi; başka hesaptan yerel favori kullanılmadı.', e);
  }
}

let favWriteQueue = Promise.resolve();
window.addEventListener('fsz:favs', ev => {
  const requestedFavs = new Set(ev.detail);
  favWriteQueue = favWriteQueue.then(async () => {
    const activeUser = user;
    if (!client || !activeUser) return;
    if (!user || user.id !== activeUser.id) return;
    await ensureCompanyMaps();
    // Her değişikliği sırayla yaz; hızlı tıklamalarda DELETE/UPSERT sırası bozulmasın.
    const added = [...requestedFavs].filter(t => !prevFavs.has(t));
    const removed = [...prevFavs].filter(t => !requestedFavs.has(t));
    try {
      for (const t of added) {
        if (!user || user.id !== activeUser.id) return;
        if (!byTicker[t]) continue;
        const { error } = await client.from('favorites').upsert(
          { user_id: activeUser.id, cik: byTicker[t] },
          { onConflict: 'user_id,cik' }
        );
        if (error) throw error;
      }
      for (const t of removed) {
        if (!user || user.id !== activeUser.id) return;
        if (!byTicker[t]) continue;
        const { error } = await client.from('favorites')
          .delete()
          .eq('user_id', activeUser.id)
          .eq('cik', byTicker[t]);
        if (error) throw error;
      }
      if (!user || user.id !== activeUser.id) return;
      prevFavs = requestedFavs;
    } catch (e) {
      console.warn('Favori değişikliği sunucuya kaydedilemedi.', e);
      if (user && user.id === activeUser.id) await syncFavs();
    }
  }).catch(error => console.warn('Favori kuyruğu hatası:', error));
});

/* ---------- giriş / kayıt penceresi ---------- */

export function openModal(html, { onMount } = {}) {
  closeModal();
  const wrap = document.createElement('div');
  wrap.className = 'fsz-modal';
  wrap.innerHTML = `<div class="fsz-modal-card" role="dialog" aria-modal="true">${html}<button class="fsz-modal-x" aria-label="Kapat">×</button></div>`;
  document.body.appendChild(wrap);
  wrap.addEventListener('pointerdown', e => { if (e.target === wrap) closeModal(); });
  wrap.querySelector('.fsz-modal-x').onclick = closeModal;
  document.addEventListener('keydown', escClose);
  const first = wrap.querySelector('input,textarea,select');
  if (first) first.focus();
  if (onMount) onMount(wrap);
  return wrap;
}
const escClose = e => { if (e.key === 'Escape') closeModal(); };
export function closeModal() {
  document.querySelectorAll('.fsz-modal').forEach(m => m.remove());
  document.removeEventListener('keydown', escClose);
}

export function openAuthModal(mode = 'login') {
  const reg = mode === 'register';
  openModal(
    `<h3>${reg ? 'Hesap oluştur' : 'Giriş yap'}</h3>
     <p class="fsz-muted">${reg ? 'Favorilerin ve topluluk için bir hesap oluştur.' : 'Favorilerin ve topluluk için hesabınla giriş yap.'}</p>
     <button class="btn fsz-google-btn" id="fszGoogleAuth" type="button" style="width:100%;display:flex;align-items:center;justify-content:center;gap:10px;background:#fff;color:#202124;border:1px solid #dadce0;margin:14px 0 10px;font-weight:600">
       <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.76 7.18l7.73 6C44.42 37.91 46.98 31.77 46.98 24.55z"/><path fill="#FBBC05" d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.76-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.87.93 7.52 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.91-5.8l-7.73-6c-2.14 1.45-4.89 2.3-8.18 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>
       Google ile ${reg ? 'kayıt ol' : 'giriş yap'}
     </button>
     <div class="fsz-muted" style="display:flex;align-items:center;gap:10px;margin:8px 0 14px"><span style="height:1px;background:var(--line,#ddd);flex:1"></span><span>veya e-posta ile</span><span style="height:1px;background:var(--line,#ddd);flex:1"></span></div>
     <form id="fszAuth" class="fsz-form">
       ${reg ? '<label>Kullanıcı adı<input name="username" autocomplete="username" required placeholder="3-20 karakter: harf, rakam, _"></label>' : ''}
       <label>E-posta<input name="email" type="email" autocomplete="email" required placeholder="ornek@eposta.com"></label>
       <label>Şifre<input name="pw" type="password" autocomplete="${reg ? 'new-password' : 'current-password'}" required minlength="8" placeholder="En az 8 karakter"></label>
       ${reg ? '' : '<p style="margin:-4px 0 0;text-align:right"><button class="fsz-link" id="fszForgot" type="button">Şifremi unuttum</button></p>'}
       ${reg ? '<label>Şifre (tekrar)<input name="pw2" type="password" autocomplete="new-password" required minlength="8"></label>' : ''}
       <button class="btn primary" type="submit" style="width:100%">${reg ? 'Hesap oluştur' : 'Giriş yap'}</button>
       <p id="fszAuthMsg" class="fsz-muted" aria-live="polite"></p>
     </form>
     <p class="fsz-muted" style="text-align:center">${reg ? 'Zaten üye misin?' : 'Hesabın yok mu?'}
       <button class="fsz-link" id="fszSwitch" type="button">${reg ? 'Giriş yap' : 'Kayıt ol'}</button></p>`,
    {
      onMount(m) {
        const switchBtn = m.querySelector('#fszSwitch');
        const googleBtn = m.querySelector('#fszGoogleAuth');
        const authForm = m.querySelector('#fszAuth');
        const authMsg = m.querySelector('#fszAuthMsg');
        const forgotBtn = m.querySelector('#fszForgot');
        if (forgotBtn) forgotBtn.onclick = async () => {
          const email = authForm.elements.email.value.trim();
          if (!email) { authMsg.textContent = 'Önce e-posta adresini yaz.'; authForm.elements.email.focus(); return; }
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { authMsg.textContent = 'Geçerli bir e-posta adresi yaz.'; authForm.elements.email.focus(); return; }
          await ready;
          if (!client) { authMsg.textContent = 'Üyelik servisine ulaşılamadı. Sayfayı yenileyip tekrar dene.'; return; }
          forgotBtn.disabled = true;
          authMsg.textContent = 'Bağlantı gönderiliyor…';
          try {
            const redirectTo = new URL('../../../reset-password.html', import.meta.url).href;
            const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo });
            if (error) throw error;
            authMsg.textContent = 'Şifre yenileme bağlantısı bu e-posta adresi için gönderilebildiyse gelen kutuna ulaşacaktır. Spam klasörünü de kontrol et.';
          } catch (err) {
            console.error('Şifre yenileme e-postası gönderilemedi:', err);
            authMsg.textContent = authError(err);
            forgotBtn.disabled = false;
          }
        };
        if (reg) authForm.querySelector('[type="submit"]').disabled = true;
        googleBtn.disabled = true;
        import('./site-settings.js?v=20261213-authfix1').then(({ getSiteSettings }) => getSiteSettings()).then(settings => {
          googleBtn.hidden = !settings.google_login_enabled;
          googleBtn.disabled = false;
          if (!settings.member_registration_enabled) {
            switchBtn.hidden = true;
            if (reg) {
              authForm.hidden = true;
              authMsg.textContent = 'Yeni üye kaydı şu anda yönetim tarafından kapatılmıştır.';
            }
          } else if (reg) {
            authForm.querySelector('[type="submit"]').disabled = false;
          }
        }).catch(error => {
          console.error('Site ayarları yüklenemedi:', error);
          googleBtn.hidden = true;
          googleBtn.disabled = false;
          if (reg) authForm.querySelector('[type=submit]').disabled = false;
        });
        switchBtn.onclick = () => openAuthModal(reg ? 'login' : 'register');
        m.querySelector('#fszGoogleAuth').onclick = async () => {
          const googleBtn = m.querySelector('#fszGoogleAuth');
          const msg = m.querySelector('#fszAuthMsg');
          await ready;
          if (!client) { msg.textContent = 'Üyelik servisine ulaşılamadı. Sayfayı yenileyip tekrar dene.'; return; }
          googleBtn.disabled = true;
          msg.textContent = 'Google hesabına yönlendiriliyorsun…';
          try {
            const { error } = await client.auth.signInWithOAuth({
              provider: 'google',
              options: {
                redirectTo: window.location.href,
                queryParams: { access_type: 'offline', prompt: 'select_account' }
              }
            });
            if (error) throw error;
          } catch (err) {
            console.error('Google OAuth başlatılamadı:', err);
            msg.textContent = authError(err);
            googleBtn.disabled = false;
          }
        };
        m.querySelector('#fszAuth').onsubmit = async e => {
          e.preventDefault();
          const f = e.target, msg = m.querySelector('#fszAuthMsg'), btn = f.querySelector('button[type=submit]');
          const v = Object.fromEntries(new FormData(f));
          await ready;
          if (!client) { msg.textContent = 'Üyelik servisine ulaşılamadı. Sayfayı yenileyip tekrar dene.'; return; }
          btn.disabled = true; msg.textContent = 'Bekleyin…';
          try {
            if (reg) {
              if (!/^[A-Za-z0-9_]{3,20}$/.test(v.username)) { msg.textContent = 'Kullanıcı adı 3-20 karakter olmalı (harf, rakam, _).'; return; }
              if (v.pw !== v.pw2) { msg.textContent = 'Şifreler aynı değil.'; return; }
              const { data, error } = await client.auth.signUp({
                email: v.email.trim(), password: v.pw,
                options: { data: { username: v.username }, emailRedirectTo: location.origin + location.pathname }
              });
              if (error) throw error;
              if (data.session) { closeModal(); showToast('Hesabın oluşturuldu.'); }
              else msg.textContent = 'Kayıt alındı. E-postana gelen doğrulama bağlantısına tıkla, sonra giriş yap.';
            } else {
              const { data, error } = await client.auth.signInWithPassword({ email: v.email.trim(), password: v.pw });
              if (error) throw error;
              if (!data.user || !data.user.email_confirmed_at) {
                await client.auth.signOut({ scope: 'local' });
                msg.textContent = 'E-postanı henüz doğrulamadın. Gelen kutundaki bağlantıya tıkla.';
                return;
              }
              closeModal(); showToast('Giriş yapıldı.');
            }
          } catch (err) { msg.textContent = authError(err); }
          finally { btn.disabled = false; }
        };
      }
    }
  );
}
export { esc };
