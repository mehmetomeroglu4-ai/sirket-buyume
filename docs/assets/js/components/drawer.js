import { TERM_IDS } from '../data/terms.js';
import {
  $,
  $$,
  esc,
  money,
  pct,
  ratio,
  dir,
  fmtDate,
  hue,
  tile
} from '../core/format.js';
import { isFav, toggleFav } from '../core/store.js?v=20261213-favs1';

const starIcon =
  '<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" fill="none"><path d="M12 3.5l2.6 5.3 5.9.9-4.2 4.1 1 5.8-5.3-2.8-5.3 2.8 1-5.8L3.5 9.7l5.9-.9z"/></svg>';

let drawer;
let backdrop;
let body;

export function mountDrawer() {
  if (document.getElementById('drawer')) {
    drawer = document.getElementById('drawer');
    backdrop = document.getElementById('drawerBackdrop');
    body = document.getElementById('drawerBody');
    return;
  }

  const wrap = document.createElement('div');
  wrap.innerHTML = `
    <div class="backdrop" id="drawerBackdrop"></div>
    <aside class="drawer" id="drawer" role="dialog" aria-modal="true" aria-label="Şirket profili" aria-hidden="true" inert>
      <div class="drawer-top">
        <span id="drawerLabel">Şirket profili</span>
        <button class="close" id="drawerClose" aria-label="Kapat">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>
        </button>
      </div>
      <div class="drawer-body" id="drawerBody"></div>
    </aside>`;
  document.body.append(...wrap.children);

  drawer = document.getElementById('drawer');
  backdrop = document.getElementById('drawerBackdrop');
  body = document.getElementById('drawerBody');
  $('#drawerClose').addEventListener('click', closeDrawer);
  backdrop.addEventListener('click', closeDrawer);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && isDrawerOpen()) closeDrawer();
  });
}

function openShell(label) {
  $('#drawerLabel').textContent = label;
  body.scrollTop = 0;
  drawer.classList.add('open');
  backdrop.classList.add('open');
  drawer.inert = false;
  drawer.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
}

export function closeDrawer() {
  if (!drawer) return;
  drawer.classList.remove('open');
  backdrop.classList.remove('open');
  drawer.setAttribute('aria-hidden', 'true');
  drawer.inert = true;
  document.body.style.overflow = '';
}

export function isDrawerOpen() {
  return !!drawer && drawer.classList.contains('open');
}

export function openCompanyDrawer(row) {
  if (!drawer) mountDrawer();
  if (!row) return;

  const fav = isFav(row.ticker);
  const dv = dir(row.pct);
  const quarters = (row.q ? row.q.quarters : []).filter(x => x.val != null);
  const vals = quarters.map(x => x.val).filter(v => v != null);
  let bars = '<div class="nochart">Çeyreklik veri bulunmuyor.</div>';

  if (quarters.length) {
    const max = Math.max(0, ...vals, 0);
    const min = Math.min(0, ...vals, 0);
    const range = max - min || 1;
    const zero = (max / range) * 100;
    bars =
      '<div class="bars">' +
      quarters
        .map(x => {
          if (x.val == null) {
            return `<div class="bar-col"><div class="bar-track"><i class="zero" style="bottom:${100 - zero}%"></i><span class="bar null" style="bottom:${100 - zero}%;height:5%"></span></div><span class="ql">Q${x.q}</span><span class="qv">—</span></div>`;
          }
          const h = (Math.abs(x.val) / range) * 100;
          const style =
            x.val >= 0 ? `bottom:${100 - zero}%` : `top:${zero}%`;
          return `<div class="bar-col"><div class="bar-track"><i class="zero" style="bottom:${100 - zero}%"></i><span class="bar ${x.val < 0 ? 'neg' : ''}" style="${style};height:${Math.max(1.5, h)}%" title="${money(x.val)}"></span></div><span class="ql">Q${x.q}</span><span class="qv">${money(x.val)}</span></div>`;
        })
        .join('') +
      '</div>';
  }

  const metric = (label, value, change) => {
    const d = change == null ? 'flat' : dir(change);
    const sub =
      change == null
        ? ''
        : `<div class="d ${d}">${d === 'up' ? '▲' : d === 'down' ? '▼' : ''} ${pct(change)}</div>`;
    return `<div class="metric"><div class="k">${label}</div><div class="v">${value}</div>${sub}</div>`;
  };

  const base = document.body.dataset.base || '';
  const sec = row.cik
    ? 'https://www.sec.gov/edgar/browse/?CIK=' + Number(row.cik)
    : 'https://www.sec.gov/edgar/search/';

  const tags = [
    'Net kâr',
    ...(row.rev ? ['Faaliyet marjı', 'Net marj'] : []),
    ...(row.fcf ? ['Serbest nakit akışı'] : [])
  ]
    .map(label => ({
      label,
      id: TERM_IDS[label.toLocaleLowerCase('tr')]
    }))
    .filter(t => t.id);

  body.innerHTML = `
    <div class="d-head">
      <span class="d-tile tile" style="--h:${hue(row.ticker)}">${esc(row.ticker.slice(0, 2).toUpperCase())}</span>
      <div style="min-width:0">
        <div class="d-name">${esc(row.name)}</div>
        <div class="d-sub">${esc(row.ticker)} <i></i> ${esc(row.country)} <i></i> SEC EDGAR</div>
      </div>
      <button class="star-btn d-star" data-drawer-star="${esc(row.ticker)}" aria-label="Favorilere ekle" aria-pressed="${fav}" style="${fav ? 'opacity:1;color:var(--gold)' : ''}">
        <svg viewBox="0 0 24 24" style="width:18px;height:18px;${fav ? 'fill:currentColor' : ''}"><path d="M12 3.5l2.6 5.3 5.9.9-4.2 4.1 1 5.8-5.3-2.8-5.3 2.8 1-5.8L3.5 9.7l5.9-.9z"/></svg>
      </button>
    </div>

    <div class="d-hero-label">Net kâr · son 12 ay</div>
    <div class="d-hero-row">
      <div class="d-hero-value">${money(row.ttm)}</div>
      <span class="d-chg ${dv}">${dv === 'up' ? '▲' : dv === 'down' ? '▼' : ''} ${pct(row.pct)}</span>
    </div>
    <div class="d-period">Dönem sonu ${fmtDate(row.end)}${row.stale ? ' · daha yeni çeyrek bildirimi var' : ''}</div>

    <div class="chart">
      <div class="chart-head"><span>Çeyreklik net kâr</span><span>${quarters.length ? 'Son ' + quarters.length + ' çeyrek' : ''}</span></div>
      ${bars}
    </div>

    <div class="d-metrics">
      ${metric('Gelir (12A)', row.rev ? money(row.rev.rev) : '—', row.rev ? row.rev.pct : null)}
      ${metric('FCF (12A)', row.fcf ? money(row.fcf.fcf) : '—', row.fcf ? row.fcf.pct : null)}
      ${metric('Faaliyet marjı', row.rev && row.rev.om != null ? ratio(row.rev.om) : '—', null)}
      ${metric('Net marj', row.rev && row.rev.nm != null ? ratio(row.rev.nm) : '—', null)}
    </div>

    <div class="related">
      <h5>İlgili terimler</h5>
      <div class="tags">
        ${tags.map(t => `<a class="tag" href="${base}sozluk/terim.html?id=${t.id}">${t.label}</a>`).join('')}
      </div>
    </div>

    <div class="d-actions">
      <a class="btn primary" href="${base}company.html?ticker=${encodeURIComponent(row.ticker)}&name=${encodeURIComponent(row.name)}&country=${encodeURIComponent(row.country)}&cik=${encodeURIComponent(row.cik || '')}">Haberler ve şirket profili</a>
      <a class="btn ghost" href="${sec}" target="_blank" rel="noopener">SEC bildirimini aç
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7M9 7h8v8"/></svg>
      </a>
      <button class="btn ghost ${fav ? 'on' : ''}" data-star="${esc(row.ticker)}">${starIcon} ${fav ? 'Favorilerde' : 'Favorilere ekle'}</button>
    </div>
    <div class="d-note">Kaynak: SEC EDGAR · Veriler şirketlerin kendi mali yıl bildirimlerine göre hesaplanır. Yatırım tavsiyesi değildir.</div>`;

  const rowStar = $('[data-star]', body);
  const topStar = $('[data-drawer-star]', body);

  const syncStars = on => {
    if (rowStar) {
      rowStar.classList.toggle('on', on);
      rowStar.innerHTML = starIcon + ' ' + (on ? 'Favorilerde' : 'Favorilere ekle');
    }
    if (topStar) {
      topStar.setAttribute('aria-pressed', on);
      topStar.style.opacity = on ? '1' : '';
      topStar.style.color = on ? 'var(--gold)' : '';
      const svg = topStar.querySelector('svg');
      if (svg) svg.style.fill = on ? 'currentColor' : '';
    }
  };

  if (rowStar) {
    rowStar.addEventListener('click', () => syncStars(toggleFav(row.ticker).has(row.ticker)));
  }
  if (topStar) {
    topStar.addEventListener('click', () => syncStars(toggleFav(row.ticker).has(row.ticker)));
  }

  openShell('Şirket profili');
}

export async function openCompanyByTicker(ticker) {
  try {
    const { BY_TICKER } = await import('../data/rows.js?v=20261214-bootfix1');
    const row = BY_TICKER[ticker];
    if (row) openCompanyDrawer(row);
  } catch (error) {
    console.warn('Şirket profili verisi yüklenemedi:', error);
  }
}
