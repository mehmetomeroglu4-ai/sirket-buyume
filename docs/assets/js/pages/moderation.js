import { getClient, getUser, ready, onUser, openAuthModal } from '../core/auth.js?v=20261214-authready2';
import { esc } from '../core/format.js';

export function initModerationPage() {
  const root = document.getElementById('moderationRoot');
  if (!root) return;
  const load = async () => {
    const user = getUser();
    if (!user) {
      root.innerHTML = '<div class="feed-empty">Moderasyon paneli için giriş yapın.<button class="btn primary" id="moderationLogin">Giriş yap</button></div>';
      root.querySelector('#moderationLogin')?.addEventListener('click', () => openAuthModal('login'));
      return;
    }
    if (!['admin','super_admin','moderator'].includes(user.app_metadata?.role)) {
      root.innerHTML = '<div class="feed-empty">Bu alan yalnızca yetkili moderatör hesaplarına açıktır.</div>';
      return;
    }
    const sb = getClient();
    const { data, error } = await sb.from('community_reports')
      .select('id,target_type,target_id,reason,details,status,created_at')
      .order('created_at', { ascending: false }).limit(100);
    if (error) { root.innerHTML = '<div class="feed-empty">Bildirimler alınamadı. Veritabanı kurulumunu kontrol edin.</div>'; return; }
    if (!data?.length) { root.innerHTML = '<div class="feed-empty">Bekleyen bildirim yok.</div>'; return; }
    root.innerHTML = data.map(r => `
      <article class="panel moderation-card" data-report="${r.id}">
        <div class="pc-head"><span class="pc-cat">${r.target_type === 'topic' ? 'GÖNDERİ' : 'YORUM'} #${r.target_id}</span><span class="pc-time">${esc(new Date(r.created_at).toLocaleString('tr-TR'))}</span></div>
        <h3>${esc(({spam:'Spam',abuse:'Uygunsuz içerik',misinformation:'Yanıltıcı bilgi',harassment:'Taciz / hakaret',other:'Diğer'})[r.reason] || r.reason)}</h3>
        <p>${esc(r.details || 'Ek açıklama yok.')}</p>
        <div class="moderation-actions"><span class="report-status">Durum: ${esc(r.status)}</span>
          <button class="btn ghost" data-status="reviewed">İncelendi</button>
          <button class="btn ghost" data-status="actioned">İşlem yapıldı</button>
          <button class="btn ghost" data-status="dismissed">Reddedildi</button>
        </div>
      </article>`).join('');
    root.querySelectorAll('[data-status]').forEach(btn => btn.addEventListener('click', async () => {
      const card = btn.closest('[data-report]'); btn.disabled = true;
      const result = await sb.from('community_reports').update({ status: btn.dataset.status, reviewed_at: new Date().toISOString() }).eq('id', Number(card.dataset.report));
      btn.disabled = false;
      if (result.error) { card.querySelector('.report-status').textContent = 'Güncellenemedi'; return; }
      card.querySelector('.report-status').textContent = 'Durum: ' + btn.dataset.status;
    }));
  };
  ready.then(() => { onUser(load); });
}
