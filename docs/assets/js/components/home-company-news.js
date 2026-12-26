import { getClient, ready } from '../core/auth.js';

const aliases = {
  AMZN: ['amazon'],
  GOOGL: ['alphabet', 'google'],
  GOOG: ['alphabet', 'google'],
  MSFT: ['microsoft'],
  AAPL: ['apple'],
  NVDA: ['nvidia'],
  META: ['meta', 'facebook'],
  TSLA: ['tesla'],
  JPM: ['jpmorgan', 'jp morgan'],
  NFLX: ['netflix']
};
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dateLabel = value => {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('tr-TR', { day:'numeric', month:'short', year:'numeric' });
};
const relevant = row => {
  const title = String(row.article_title || '').toLocaleLowerCase('en');
  const ticker = String(row.ticker || '').toUpperCase();
  const words = aliases[ticker] || [String(row.company_name || '').replace(/,?\s*(inc\.?|corp\.?|corporation|ltd\.?|plc)$/i,'').toLowerCase()];
  return words.some(word => word && (title.includes(word) || new RegExp('(^|[^a-z0-9])' + word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^a-z0-9]|$)', 'i').test(title)));
};

function mountStyles() {
  if (document.getElementById('home-company-news-style')) return;
  const style = document.createElement('style');
  style.id = 'home-company-news-style';
  style.textContent = `
    .home-news{margin:22px 0 26px;padding:20px;background:var(--surface);border:1px solid var(--line);border-radius:18px;box-shadow:var(--shadow-sm)}
    .home-news-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:16px}
    .home-news-title{margin:0;font-size:19px;font-weight:800;letter-spacing:-.035em;color:var(--ink)}
    .home-news-sub{margin:5px 0 0;color:var(--muted);font-size:12px}
    .home-news-controls{display:flex;align-items:center;gap:8px}
    .home-news-controls button{width:34px;height:34px;border:1px solid var(--line);border-radius:10px;background:var(--surface-2);color:var(--ink);cursor:pointer;font-size:19px}
    .home-news-controls button:disabled{opacity:.4;cursor:not-allowed}
    .home-news-grid{display:grid;grid-template-columns:minmax(0,1.55fr) minmax(0,1fr) minmax(0,1fr);gap:14px}
    .home-news-card{min-width:0;overflow:hidden;border:1px solid var(--line);border-radius:14px;background:var(--surface);color:var(--ink);text-decoration:none;display:flex;flex-direction:column;transition:transform .18s,border-color .18s}
    .home-news-card:hover{transform:translateY(-2px);border-color:var(--brand)}
    .home-news-image{width:100%;aspect-ratio:16/9;object-fit:cover;background:var(--surface-2);display:block}
    .home-news-noimage{aspect-ratio:16/9;display:grid;place-items:center;background:linear-gradient(135deg,var(--brand-soft),var(--surface-2));color:var(--brand);font-size:28px;font-weight:800}
    .home-news-copy{padding:13px;display:flex;flex-direction:column;gap:8px;flex:1}
    .home-news-meta{display:flex;align-items:center;gap:7px;flex-wrap:wrap;color:var(--muted);font-size:10px;font-weight:600;text-transform:uppercase;letter-spacing:.04em}
    .home-news-ticker{color:var(--brand)}
    .home-news-card h3{font-size:13px;line-height:1.5;margin:0;font-weight:700;letter-spacing:-.015em}
    .home-news-card.featured h3{font-size:17px;line-height:1.42}
    .home-news-footer{display:flex;justify-content:space-between;align-items:center;margin-top:12px;color:var(--muted);font-size:11px}
    .home-news-dots{display:flex;gap:5px;align-items:center}
    .home-news-dot{width:6px;height:6px;border:0;border-radius:99px;background:var(--line-strong);padding:0}
    .home-news-dot.active{width:18px;background:var(--brand)}
    .home-news-empty{padding:22px;border:1px dashed var(--line-strong);border-radius:12px;color:var(--muted);font-size:13px}
    @media(max-width:800px){.home-news{padding:15px}.home-news-grid{grid-template-columns:1fr 1fr}.home-news-card.featured{grid-column:1/-1}.home-news-card.featured .home-news-image{aspect-ratio:16/7}}
    @media(max-width:520px){.home-news{margin:16px 0 20px}.home-news-title{font-size:17px}.home-news-grid{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;padding-bottom:4px}.home-news-card,.home-news-card.featured{flex:0 0 84%;scroll-snap-align:start}.home-news-card.featured .home-news-image,.home-news-image{aspect-ratio:16/9}.home-news-card.featured h3{font-size:14px}}
    @media(prefers-reduced-motion:reduce){.home-news-card{transition:none}.home-news-card:hover{transform:none}}
  `;
  document.head.append(style);
}

export async function mountHomeCompanyNews() {
  const host = document.getElementById('homeCompanyNews');
  if (!host) return;
  mountStyles();
  host.innerHTML = '<div class="home-news-empty">Şirket haberleri yükleniyor…</div>';
  // Haber vitrini herkese açık olmalı; üyelik/CDN başlatma süresine bağlı kalmasın.
  let data = null;
  let error = null;
  const sb = getClient();
  if (sb) {
    try {
      const result = await sb.from('company_news_cache')
        .select('ticker,company_name,article_title,article_url,source_domain,published_at,image_url')
        .order('published_at', { ascending: false })
        .limit(80);
      data = result.data;
      error = result.error;
    } catch (e) { error = e; }
  }
  // Supabase JS CDN geç açılırsa veya istemci henüz hazır değilse doğrudan
  // herkese açık REST uç noktasını kullan.
  if (!data && error) console.warn('Supabase istemci sorgusu başarısız; REST yedeği deneniyor.', error);
  if (!data) {
    try {
      const params = new URLSearchParams({
        select: 'ticker,company_name,article_title,article_url,source_domain,published_at,image_url',
        order: 'published_at.desc',
        limit: '80'
      });
      const response = await fetch('https://hqiiirazqmqvromdahre.supabase.co/rest/v1/company_news_cache?' + params.toString(), {
        headers: {
          apikey: 'sb_publishable_XqaKBaUFDSk3kxHG3pT6Yw_QzXu6_4M',
          Authorization: 'Bearer sb_publishable_XqaKBaUFDSk3kxHG3pT6Yw_QzXu6_4M'
        },
        cache: 'no-store'
      });
      if (!response.ok) throw new Error('Haber API HTTP ' + response.status);
      data = await response.json();
      error = null;
    } catch (e) { error = e; }
  }
  if (error || !Array.isArray(data)) {
    console.warn('Ana sayfa şirket haberleri alınamadı:', error);
    host.innerHTML = '<div class="home-news-empty">Şirket haberlerine şu anda ulaşılamıyor. Lütfen daha sonra tekrar deneyin.</div>';
    return;
  }
  const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
  const rows = (data || []).filter(row => {
    const published = row.published_at ? new Date(row.published_at).getTime() : 0;
    return row.article_title && row.article_url &&
      /^https?:\/\//i.test(row.article_url) && relevant(row) &&
      published > 0 && published >= cutoff;
  });
  const unique = [...new Map(rows.map(row => [row.article_url, row])).values()].slice(0, 12);
  if (!unique.length) {
    host.innerHTML = '<div class="home-news-empty">Şirketlerle doğrudan ilişkisi doğrulanabilen yeni haber bulunamadı. İlgisiz haberler burada gösterilmez.</div>';
    return;
  }

  let index = 0;
  let timer = null;
  let paused = false;
  const render = () => {
    const visible = [0,1,2].map(offset => unique[(index + offset) % unique.length]).filter((row, i, arr) => arr.indexOf(row) === i);
    host.innerHTML = `
      <div class="home-news-head">
        <div><h2 class="home-news-title">Şirketlerden son haberler</h2><p class="home-news-sub">Son 30 gün · Haber kaynağına doğrudan bağlantılar · Şirketle eşleşen başlıklar</p></div>
        <div class="home-news-controls"><button type="button" data-prev aria-label="Önceki haberler">‹</button><button type="button" data-next aria-label="Sonraki haberler">›</button></div>
      </div>
      <div class="home-news-grid">${visible.map((row, i) => `
        <a class="home-news-card ${i===0?'featured':''}" href="${esc(row.article_url)}" target="_blank" rel="noopener noreferrer">
          ${row.image_url && /^https?:\/\//i.test(row.image_url) ? `<img class="home-news-image" src="${esc(row.image_url)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'home-news-noimage',textContent:'${esc(row.ticker)}'}))">` : `<div class="home-news-noimage">${esc(row.ticker)}</div>`}
          <div class="home-news-copy"><div class="home-news-meta"><span class="home-news-ticker">${esc(row.ticker)}</span><span>·</span><span>${esc(row.source_domain || 'Haber kaynağı')}</span></div><h3>${esc(row.article_title)}</h3><div class="home-news-footer"><span>${esc(dateLabel(row.published_at))}</span><span>Haberi oku ↗</span></div></div>
        </a>`).join('')}</div>
      <div class="home-news-footer"><span>${index+1}–${Math.min(index+visible.length,unique.length)} / ${unique.length} haber</span><div class="home-news-dots">${unique.map((_,i)=>`<button class="home-news-dot ${i===index?'active':''}" data-dot="${i}" aria-label="${i+1}. haber grubu"></button>`).join('')}</div></div>`;
    host.querySelector('[data-prev]')?.addEventListener('click',()=>{index=(index-1+unique.length)%unique.length;render();});
    host.querySelector('[data-next]')?.addEventListener('click',()=>{index=(index+1)%unique.length;render();});
    host.querySelectorAll('[data-dot]').forEach(btn=>btn.addEventListener('click',()=>{index=Number(btn.dataset.dot);render();}));
  };
  const stop = () => { if(timer) clearInterval(timer); timer=null; };
  const start = () => { stop(); if(!paused && unique.length>3 && !document.hidden) timer=setInterval(()=>{index=(index+3)%unique.length;render();},7500); };
  host.addEventListener('mouseenter',()=>{paused=true;stop();});
  host.addEventListener('mouseleave',()=>{paused=false;start();});
  host.addEventListener('focusin',()=>{paused=true;stop();});
  host.addEventListener('focusout',()=>{paused=false;start();});
  document.addEventListener('visibilitychange',start);
  render();
  start();
}
