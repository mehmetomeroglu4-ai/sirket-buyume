import { TERMS } from '../data/terms.js';
import { ROWS } from '../data/rows.js';
import { esc, tile } from '../core/format.js';
import { openCompanyDrawer } from '../components/drawer.js';
import { getClient, getUser, onUser, ready, openAuthModal } from '../core/auth.js?v=20261213-authfix1';
import { showToast } from '../components/toast.js';
import { getSiteSettings } from '../core/site-settings.js?v=20261212-6';
import { ago, initialsOf, tickersIn, openCommunityReport } from './community.js';

function bindTickers(scope) {
  scope.querySelectorAll('[data-ticker]').forEach(btn =>
    btn.addEventListener('click', e => {
      e.preventDefault();
      const row = ROWS.find(r => r.ticker === btn.dataset.ticker);
      if (row) openCompanyDrawer(row);
    }));
}

export function initPostPage() {
  const root = document.getElementById('postRoot');
  if (!root) return;
  const base = document.body.dataset.base || '';
  const id = Number(new URLSearchParams(location.search).get('id'));
  let started = false;

  const start = async () => {
    if (started) return;
    const settings = await getSiteSettings();
    if (!getUser() && settings.member_only_community) {
      root.innerHTML = '<div class="feed-empty"><b>Topluluk üyelere özeldir.</b><p>Bu gönderiyi görüntülemek ve yorumları okumak için giriş yapın.</p><button class="btn primary" id="postLogin">Giriş yap / Kayıt ol</button></div>';
      root.querySelector('#postLogin')?.addEventListener('click', () => openAuthModal('login'));
      return;
    }
    started = true;
    const sb = getClient();
    if (!sb || !id) { root.innerHTML = '<p class="side-note">Gönderi yüklenemedi.</p>'; return; }
    const [t, c, l, o] = await Promise.all([
      sb.from('topics').select('id,user_id,username,category,title,body,created_at').eq('id', id).maybeSingle(),
      sb.from('comments').select('id,user_id,username,body,created_at').eq('topic_id', id).order('created_at', { ascending: true }),
      sb.from('likes').select('user_id').eq('topic_id', id),
      sb.from('topics').select('id,title,category').neq('id', id).order('created_at', { ascending: false }).limit(3)
    ]);
    if (t.error || !t.data) { root.innerHTML = '<p class="side-note">Bu gönderi bulunamadı ya da silinmiş.</p>'; return; }
    const topic = t.data;
    let comments = c.data || [], likes = l.data || [];
    document.title = `${topic.title} — finsozluk Topluluk`;
    const crumb = document.getElementById('postBreadcrumb');
    if (crumb) crumb.innerHTML = `<a href="${base}topluluk/index.html">Topluluk</a> <span>/</span> <b>${esc(topic.category)}</b>`;

    const tks = tickersIn(topic.title + ' ' + topic.body);
    const tickers = tks.map(x => `<button class="mini-ticker" data-ticker="${esc(x)}">${esc(x)}</button>`).join('');

    const replyHTML = r => `<div class="reply" data-id="${r.id}"><span class="pc-avatar">${esc(initialsOf(r.username))}</span>
      <div><div class="reply-meta"><b>${esc(r.username)}</b> <a class="profile-inline-link" href="${base}topluluk/profil.html?id=${encodeURIComponent(r.user_id)}">Profili</a> <span>· ${esc(ago(r.created_at))}</span>
      ${getUser() && (getUser().id === r.user_id || ['admin','super_admin','moderator'].includes(getUser().app_metadata?.role)) ? '<button class="reply-del" data-del="' + r.id + '">' + (getUser().id === r.user_id ? 'Sil' : 'Yönetici · Sil') + '</button>' : ''}
      ${getUser() && getUser().id !== r.user_id ? '<button class="reply-del" data-report-comment="' + r.id + '">Bildir</button>' : ''}</div>
      <p data-user-content>${esc(r.body)}</p></div></div>`;

    const draw = () => {
      const me = getUser();
      const liked = !!me && likes.some(x => x.user_id === me.id);
      root.innerHTML = `
        <div class="post-hero">
          <span class="pc-cat">${esc(topic.category)}</span>
          <h1 data-user-content>${esc(topic.title)}</h1>
          <div class="post-meta">
            <span class="pc-avatar lg">${esc(initialsOf(topic.username))}</span>
            <span><a class="profile-inline-link" href="${base}topluluk/profil.html?id=${encodeURIComponent(topic.user_id)}"><b>${esc(topic.username)}</b></a></span><span class="dot"></span>
            <span>${esc(ago(topic.created_at))}</span><span class="dot"></span>
            <span>${comments.length} yanıt</span>
          </div>
          <div class="post-tags">${tickers}</div>
        </div>
        <div class="post-body" data-user-content>${topic.body.split(/\n{2,}|\n/).filter(Boolean).map(p => `<p>${esc(p)}</p>`).join('')}</div>
        <div class="post-actions">
          <button class="btn ghost ${liked ? 'on' : ''}" id="likePost">Faydalı <span id="likeCount">${likes.length}</span></button>
          ${me && (me.id === topic.user_id || ['admin','super_admin','moderator'].includes(me.app_metadata?.role)) ? '<button class="btn ghost" id="delPost">' + (me.id === topic.user_id ? 'Sil' : 'Yönetici · Gönderiyi sil') + '</button>' : '<button class="btn ghost" id="reportPost">Bildir</button>'}
        </div>
        <section class="replies" aria-label="Yanıtlar">
          <div class="replies-head"><h2>Yanıtlar <span>${comments.length}</span></h2></div>
          <div id="replyList">${comments.map(replyHTML).join('') || '<p class="side-note">Henüz yanıt yok.</p>'}</div>
          ${settings.community_comments_enabled ? `
          <form class="reply-form" id="replyForm">
            <span class="pc-avatar">${me ? esc(initialsOf(me.user_metadata && me.user_metadata.username || me.email)) : '?'}</span>
            <div>
              <textarea id="replyText" rows="3" maxlength="2000" placeholder="${me ? 'Yanıtını yaz…' : 'Yanıt yazmak için giriş yap'}" aria-label="Yanıt metni"></textarea>
              <div class="reply-form-foot"><span>Topluluk kurallarına uygun, yatırım tavsiyesi içermeyen yanıtlar.</span>
              <button class="btn primary" type="submit">${me ? 'Yanıtla' : 'Giriş yap'}</button></div>
            </div>
          </form>` : '<div class="feed-empty">Yorum yapma özelliği şu anda kapalı.</div>'}
        </section>`;
      bindTickers(root);
      document.getElementById('likePost').onclick = async () => {
        const u = getUser(); if (!u) return openAuthModal('login');
        const r = liked ? await sb.from('likes').delete().eq('topic_id', id).eq('user_id', u.id) : await sb.from('likes').insert({ topic_id: id });
        if (r.error) return showToast('Beğeni kaydedilemedi.');
        likes = liked ? likes.filter(x => x.user_id !== u.id) : [...likes, { user_id: u.id }];
        draw();
      };
      document.getElementById('reportPost')?.addEventListener('click', () => openCommunityReport('topic', id));
      root.querySelectorAll('[data-report-comment]').forEach(b => b.addEventListener('click', () => openCommunityReport('comment', b.dataset.reportComment)));
      document.getElementById('delPost')?.addEventListener('click', async () => {
        if (!confirm('Gönderi silinsin mi?')) return;
        const r = await sb.from('topics').delete().eq('id', id);
        if (r.error) return showToast('Silinemedi.');
        location.href = base + 'topluluk/index.html';
      });
      root.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => {
        const r = await sb.from('comments').delete().eq('id', Number(b.dataset.del));
        if (r.error) return showToast('Silinemedi.');
        comments = comments.filter(x => x.id !== Number(b.dataset.del)); draw();
      });
      document.getElementById('replyForm')?.addEventListener('submit', async e => {
        e.preventDefault();
        if (!getUser()) return openAuthModal('login');
        const text = document.getElementById('replyText').value.trim(); if (!text) return;
        const r = await sb.from('comments').insert({ topic_id: id, body: text }).select('id,user_id,username,body,created_at').single();
        if (r.error) return showToast('Yanıt gönderilemedi.');
        comments = [...comments, r.data]; draw();
      });
    };
    draw();
    onUser(() => { if (started) draw(); });

    const ch = document.getElementById('postCompanies');
    if (ch) {
      const rows = tks.map(x => ROWS.find(r => r.ticker === x)).filter(Boolean);
      ch.innerHTML = rows.length ? rows.map(r => `<button class="mini-company" data-ticker="${esc(r.ticker)}">${tile(r.ticker)}
        <span><b>${esc(r.name)}</b><em>${esc(r.ticker)}</em></span></button>`).join('')
        : '<p class="side-note">Bu gönderide şirket etiketi yok. Metne $NVDA gibi yazarak etiketleyebilirsin.</p>';
      bindTickers(ch);
    }
    const rel = document.getElementById('postRelated');
    if (rel) rel.innerHTML = (o.data || []).map(p => `<a class="side-post" href="${base}topluluk/konu.html?id=${p.id}"><span>${esc(p.category)}</span><b>${esc(p.title)}</b></a>`).join('') || '<p class="side-note">Başka gönderi yok.</p>';
    const tm = document.getElementById('postTerms');
    if (tm) tm.innerHTML = TERMS.slice(0, 4).map(x => `<a class="related-chip" href="${base}sozluk/terim.html?id=${x.id}">${esc(x.name)}<span>${esc(x.abbr)}</span></a>`).join('');
  };

  ready.then(() => {
    start();
    onUser(u => {
      if (u && !started) start();
      if (!u && started) {
        started = false;
        root.innerHTML = '<p class="side-note">Topluluk üyelere özeldir. Görüntülemek için giriş yapın.</p>';
      }
    });
  });
}
