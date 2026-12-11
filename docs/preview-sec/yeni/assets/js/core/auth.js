/**
 * Üyelik (Supabase). Aşağıdaki iki değer herkese açıktır; gizli anahtar buraya yazılmaz.
 * CDN'den yüklenemezse site üyeliksiz çalışmaya devam eder.
 */
import { ROWS } from '../data/rows.js';
import { getFavs, mergeFavs } from './store.js';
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
  const changed = (u && u.id) !== (user && user.id);
  user = u || null;
  listeners.forEach(cb => cb(user));
  if (changed && user) syncFavs();
}

function authError(e) {
  const m = String((e && e.message) || e || '');
  if (/Invalid login/i.test(m)) return 'E-posta veya şifre hatalı.';
  if (/Email not confirmed/i.test(m)) return 'E-postanı henüz doğrulamadın. Gelen kutundaki bağlantıya tıkla.';
  if (/already registered|already been registered/i.test(m)) return 'Bu e-posta zaten kayıtlı. Giriş yapmayı dene.';
  if (/Database error saving new user/i.test(m)) return 'Bu kullanıcı adı alınmış ya da geçersiz (3-20 karakter: harf, rakam, _).';
  if (/rate limit/i.test(m)) return 'Çok fazla deneme yapıldı. Biraz bekleyip tekrar dene.';
  if (/Password/i.test(m)) return 'Şifre en az 8 karakter olmalı.';
  return 'İşlem başarısız oldu. Biraz sonra tekrar dene.';
}

export async function initAuth() {
  try {
    const mod = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
    client = mod.createClient(SB_URL, SB_KEY);
    const { data } = await client.auth.getSession();
    setUser(data.session && data.session.user);
    client.auth.onAuthStateChange((_ev, sess) => setUser(sess && sess.user));
  } catch (e) {
    console.warn('Üyelik servisine ulaşılamadı', e);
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

/* ---------- favoriler: bu tarayıcıda (ticker) + hesapta (cik) ---------- */

const byCik = Object.fromEntries(ROWS.map(r => [r.cik, r.ticker]));
const byTicker = Object.fromEntries(ROWS.map(r => [r.ticker, r.cik]));
let prevFavs = getFavs();

async function syncFavs() {
  if (!client || !user) return;
  try {
    const { data, error } = await client.from('favorites').select('cik');
    if (error) throw error;
    const serverCiks = new Set((data || []).map(x => x.cik));
    const missing = [...getFavs()].map(t => byTicker[t]).filter(c => c && !serverCiks.has(c));
    if (missing.length) {
      const { error: e2 } = await client.from('favorites').upsert(missing.map(cik => ({ user_id: user.id, cik })));
      if (e2) throw e2;
    }
    mergeFavs([...serverCiks].map(c => byCik[c]).filter(Boolean));
    prevFavs = getFavs();
  } catch (e) {
    console.warn('favori senkronu başarısız', e);
  }
}

window.addEventListener('fsz:favs', async ev => {
  const now = ev.detail;
  const added = [...now].filter(t => !prevFavs.has(t));
  const removed = [...prevFavs].filter(t => !now.has(t));
  prevFavs = new Set(now);
  if (!client || !user) return;
  try {
    for (const t of added) if (byTicker[t]) await client.from('favorites').upsert({ user_id: user.id, cik: byTicker[t] });
    for (const t of removed) if (byTicker[t]) await client.from('favorites').delete().eq('user_id', user.id).eq('cik', byTicker[t]);
  } catch (e) {
    console.warn('favori kaydı başarısız', e);
  }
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
     <form id="fszAuth" class="fsz-form">
       ${reg ? '<label>Kullanıcı adı<input name="username" autocomplete="username" required placeholder="3-20 karakter: harf, rakam, _"></label>' : ''}
       <label>E-posta<input name="email" type="email" autocomplete="email" required placeholder="ornek@eposta.com"></label>
       <label>Şifre<input name="pw" type="password" autocomplete="${reg ? 'new-password' : 'current-password'}" required minlength="8" placeholder="En az 8 karakter"></label>
       ${reg ? '<label>Şifre (tekrar)<input name="pw2" type="password" autocomplete="new-password" required minlength="8"></label>' : ''}
       <button class="btn primary" type="submit" style="width:100%">${reg ? 'Hesap oluştur' : 'Giriş yap'}</button>
       <p id="fszAuthMsg" class="fsz-muted" aria-live="polite"></p>
     </form>
     <p class="fsz-muted" style="text-align:center">${reg ? 'Zaten üye misin?' : 'Hesabın yok mu?'}
       <button class="fsz-link" id="fszSwitch" type="button">${reg ? 'Giriş yap' : 'Kayıt ol'}</button></p>`,
    {
      onMount(m) {
        m.querySelector('#fszSwitch').onclick = () => openAuthModal(reg ? 'login' : 'register');
        m.querySelector('#fszAuth').onsubmit = async e => {
          e.preventDefault();
          const f = e.target, msg = m.querySelector('#fszAuthMsg'), btn = f.querySelector('button[type=submit]');
          const v = Object.fromEntries(new FormData(f));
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
