import { getClient, getUser, ready, onUser, openAuthModal } from '../core/auth.js?v=20261213-authfix1';
import { esc } from '../core/format.js';
import { showToast } from '../components/toast.js';
import { initialsOf } from './community.js';

const profileUrl = (base, id) => `${base}topluluk/profil.html?id=${encodeURIComponent(id)}`;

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
    const sb = getClient();
    const requestedId = new URLSearchParams(location.search).get('id');
    const targetId = requestedId || user.id;
    const own = targetId === user.id;
    if (!sb || !targetId) { root.innerHTML = '<div class="feed-empty">Profil yüklenemedi.</div>'; return; }

    if (own) {
      const metaName = String(user.user_metadata?.username || user.email?.split('@')[0] || 'uye');
      const { error } = await sb.from('community_profiles').upsert({
        user_id: user.id,
        username: metaName,
        display_name: metaName
      }, { onConflict: 'user_id', ignoreDuplicates: true });
      if (error) console.warn('Profil başlangıç kaydı yapılamadı', error);
    }

    const [p, topics, comments, followers, following, relation] = await Promise.all([
      sb.from('community_profiles').select('user_id,username,display_name,bio,created_at').eq('user_id', targetId).maybeSingle(),
      sb.from('topics').select('id,title,category,created_at', { count: 'exact' }).eq('user_id', targetId).order('created_at', { ascending: false }).limit(8),
      sb.from('comments').select('id', { count: 'exact', head: true }).eq('user_id', targetId),
      sb.from('community_follows').select('follower_id', { count: 'exact', head: true }).eq('following_id', targetId),
      sb.from('community_follows').select('following_id', { count: 'exact', head: true }).eq('follower_id', targetId),
      own ? Promise.resolve({ data: null }) : sb.from('community_follows').select('follower_id').eq('follower_id', user.id).eq('following_id', targetId).maybeSingle()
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
    const isFollowing = !!relation.data;
    const joined = profile?.created_at ? new Date(profile.created_at).toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' }) : '—';

    root.innerHTML = `
      <section class="profile-hero panel">
        <div class="profile-avatar">${esc(initialsOf(display))}</div>
        <div class="profile-identity"><span class="pc-cat">TOPLULUK ÜYESİ</span><h1>${esc(display)}</h1><p>@${esc(username)}</p><div class="profile-bio" data-user-content>${esc(bio || 'Henüz biyografi eklenmemiş.')}</div><small>Katılım: ${esc(joined)}</small></div>
        ${own ? '<button class="btn primary" id="editProfile">Profili düzenle</button>' : '<button class="btn primary" id="followProfile">'+(isFollowing ? 'Takibi bırak' : 'Takip et')+'</button>'}
      </section>
      <section class="profile-stats">
        <div class="panel"><b>${topics.count ?? posts.length}</b><span>Gönderi</span></div>
        <div class="panel"><b>${comments.count ?? 0}</b><span>Yorum</span></div>
        <div class="panel"><b>${followers.count ?? 0}</b><span>Takipçi</span></div>
        <div class="panel"><b>${following.count ?? 0}</b><span>Takip</span></div>
      </section>
      <section class="panel profile-posts"><div class="side-head"><h2>Son gönderiler</h2></div>
        ${posts.length ? posts.map(x => `<a class="side-post" href="${base}topluluk/konu.html?id=${x.id}"><span>${esc(x.category)}</span><b>${esc(x.title)}</b></a>`).join('') : '<p class="side-note">Henüz gönderi yok.</p>'}
      </section>`;

    root.querySelector('#followProfile')?.addEventListener('click', async e => {
      const btn = e.currentTarget; btn.disabled = true;
      const result = isFollowing
        ? await sb.from('community_follows').delete().eq('follower_id', user.id).eq('following_id', targetId)
        : await sb.from('community_follows').insert({ follower_id: user.id, following_id: targetId });
      if (result.error) { btn.disabled = false; showToast('Takip işlemi yapılamadı. Veritabanı kurulumu tamamlanmış mı kontrol edin.'); return; }
      showToast(isFollowing ? 'Takipten çıkarıldın.' : 'Üye takip ediliyor.');
      started = false; start();
    });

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
          // Veritabanı adı güncellendi; üst menü bu alanı Supabase oturum metadata'sından okur.
          const metadataResult = await sb.auth.updateUser({ data: { username: nextUsername } });
          if (metadataResult.error) {
            console.warn('Kullanıcı adı oturum bilgisine aktarılamadı:', metadataResult.error);
          }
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
  };

  ready.then(() => { onUser(() => { started = false; start(); }); });
}
