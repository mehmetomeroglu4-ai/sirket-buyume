import { ROWS, STATS, UPDATED } from '../data/rows.js?v=20261214-bootfix1';
import {
  $,
  $$,
  esc,
  money,
  pct,
  ratio,
  dir,
  chgHTML,
  fcfMargin,
  tile,
  fmtDateTime
} from '../core/format.js';
import { getFavs, toggleFav } from '../core/store.js?v=20261213-favs1';
import { openCompanyDrawer } from '../components/drawer.js';
import { attachSuggest } from '../components/search.js';
import { showToast } from '../components/toast.js';

function isFinancialCompany(r) {
  if (Number.isFinite(r.sic)) return r.sic >= 6000 && r.sic <= 6799;
  return /Bancorp|Bancshares|\bBanc\b|\bBank|Insurance|Assurance|Mortgage|Savings|Lending|Financial/i.test(r.name || '');
}

function fcfValue(r) {
  return isFinancialCompany(r) || !r.fcf || r.fcf.stale ? null : r.fcf.fcf;
}

function revenueValue(r) {
  return r.rev && !r.rev.stale ? r.rev.rev : null;
}

function safeFcfMargin(r) {
  return r.fcf && !r.fcf.stale && r.rev && !r.rev.stale && r.rev.rev
    ? (r.fcf.fcf / r.rev.rev) * 100
    : null;
}

function growthHTML(value, trend) {
  if (value != null) return chgHTML(value);
  if (trend === 'lp') return '<span class="chg up">Zarardan kâra</span>';
  if (trend === 'pl') return '<span class="chg down">Kârdan zarara</span>';
  return chgHTML(null);
}

const TABS = {
  overview: {
    rows: () => ROWS,
    sort: { key: 'ttm', dir: -1 },
    cols: [
      { id: 'ttm', label: 'Net kâr (12A)', type: 'money', value: r => r.ttm, sortable: true },
      { id: 'rev', label: 'Gelir (12A)', type: 'money', value: revenueValue, sortable: true, cls: 'col-rev' },
      { id: 'fcf', label: 'FCF (12A)', type: 'money', value: fcfValue, sortable: true, cls: 'col-fcf' },
      { id: 'pct', label: 'Değişim', type: 'chg', value: r => r.pct, trend: r => r.trend, sortable: true },
      { id: 'trend', label: 'Trend', type: 'spark', cls: 'col-trend' }
    ]
  },
  quarterly: {
    rows: () => ROWS.filter(r => r.q && r.q.last && r.q.last.val != null),
    sort: { key: 'last', dir: -1 },
    cols: [
      { id: 'last', label: 'Son çeyrek', type: 'money', value: r => r.q.last.val, sortable: true },
      { id: 'lastPct', label: 'Çeyreklik değişim', type: 'chg', value: r => r.q.last.pct, trend: r => r.q.last.trend, sortable: true },
      { id: 'rev', label: 'Gelir (12A)', type: 'money', value: revenueValue, sortable: true, cls: 'col-rev' },
      { id: 'fcf', label: 'FCF (12A)', type: 'money', value: fcfValue, sortable: true, cls: 'col-fcf' },
      { id: 'trend', label: 'Trend', type: 'spark', cls: 'col-trend' }
    ]
  },
  fcf: {
    rows: () => ROWS.filter(r => !isFinancialCompany(r) && r.fcf && !r.fcf.stale && r.fcf.fcf != null),
    sort: { key: 'fcfv', dir: -1 },
    cols: [
      { id: 'fcfv', label: 'FCF (12A)', type: 'money', value: r => r.fcf.fcf, sortable: true },
      { id: 'margin', label: 'FCF marjı', type: 'ratio', value: safeFcfMargin, sortable: true },
      { id: 'ocf', label: 'Nakit akışı', type: 'money', value: r => r.fcf.ocf, sortable: true, cls: 'col-rev' },
      { id: 'capex', label: 'Capex', type: 'money', value: r => r.fcf.capex, sortable: true, cls: 'col-fcf' },
      { id: 'fcfChange', label: 'Yıllık değişim', type: 'chg', value: r => r.fcf.pct, trend: r => r.fcf.trend, sortable: true },
      { id: 'trend', label: 'Trend', type: 'spark', cls: 'col-trend' }
    ]
  }
};

const PER = 10;

const state = {
  tab: 'overview',
  filter: 'all',
  q: '',
  page: 1,
  sort: { ...TABS.overview.sort },
  favs: getFavs()
};

let tableSearch;
let thead;
let tbody;
let pager;
let rangeLabel;
let emptyState;
let tableEl;

function getFiltered() {
  let arr = TABS[state.tab].rows();

  if (state.filter === 'profit') arr = arr.filter(r => r.ttm > 0);
  else if (state.filter === 'loss') arr = arr.filter(r => r.ttm < 0);
  else if (state.filter === 'fcf') arr = arr.filter(r => !isFinancialCompany(r) && r.fcf && r.fcf.fcf > 0);
  else if (state.filter === 'favs') arr = arr.filter(r => state.favs.has(r.ticker));

  if (state.q) {
    const q = state.q.toLocaleLowerCase('tr');
    arr = arr.filter(
      r =>
        r.name.toLocaleLowerCase('tr').includes(q) ||
        r.ticker.toLocaleLowerCase('tr').includes(q)
    );
  }

  const col = TABS[state.tab].cols.find(c => c.id === state.sort.key);
  if (col && col.value) {
    const get = col.value;
    arr = arr.slice().sort((a, b) => {
      const av = get(a);
      const bv = get(b);
      const an = av == null;
      const bn = bv == null;
      if (an && bn) return 0;
      if (an) return 1;
      if (bn) return -1;
      return (av - bv) * state.sort.dir;
    });
  }

  return arr;
}

function sparkline(r) {
  const qs = r.q ? r.q.quarters.map(x => x.val).filter(v => v != null) : [];
  if (qs.length < 2) return '<span class="chg flat">—</span>';

  const w = 76;
  const h = 24;
  const pad = 2;
  const min = Math.min(...qs);
  const max = Math.max(...qs);
  const span = max - min || 1;
  const pts = qs.map((v, i) => [
    pad + (i * (w - 2 * pad)) / (qs.length - 1),
    h - pad - ((v - min) / span) * (h - 2 * pad)
  ]);
  const line = pts
    .map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1))
    .join(' ');
  const area = line + ` L${w - pad} ${h - pad} L${pad} ${h - pad} Z`;
  const last = pts[pts.length - 1];

  let v = r.pct;
  if (state.tab === 'quarterly') v = r.q && r.q.last ? r.q.last.pct : null;
  if (state.tab === 'fcf') v = !isFinancialCompany(r) && r.fcf ? r.fcf.pct : null;
  const up = dir(v) !== 'down';

  return `<svg class="spark ${up ? '' : 'down'}" viewBox="0 0 ${w} ${h}" aria-hidden="true">
    <path d="${area}" fill="currentColor" opacity=".09"/>
    <path d="${line}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="${last[0].toFixed(1)}" cy="${last[1].toFixed(1)}" r="2" fill="currentColor"/>
  </svg>`;
}

function renderTable() {
  const note = document.getElementById('fcfNote');
  if (note) note.hidden = state.tab !== 'fcf';
  const arr = getFiltered();
  const totalRows = arr.length;
  const pages = Math.max(1, Math.ceil(totalRows / PER));
  if (state.page > pages) state.page = pages;

  const start = (state.page - 1) * PER;
  const view = arr.slice(start, start + PER);
  const cols = TABS[state.tab].cols;

  thead.innerHTML = `<tr>
    <th class="th-star" aria-label="Favori"></th>
    <th class="th-name">Şirket</th>
    ${cols
      .map(c => {
        const sorted = state.sort.key === c.id;
        const arrow = sorted ? (state.sort.dir === 1 ? '▲' : '▼') : '↕';
        const aria = sorted
          ? ` aria-sort="${state.sort.dir === 1 ? 'ascending' : 'descending'}"`
          : '';
        return `<th class="${c.cls || ''}${c.sortable ? ' sortable' : ''}${
          sorted ? ' sorted' : ''
        }"${c.sortable ? ` data-sort="${c.id}"` : ''}${aria}>${c.label}${
          c.sortable ? `<span class="sort">${arrow}</span>` : ''
        }</th>`;
      })
      .join('')}
  </tr>`;

  if (!totalRows) {
    tbody.innerHTML = '';
    tableEl.style.display = 'none';
    pager.innerHTML = '';
    rangeLabel.textContent = '0 şirket';
    emptyState.style.display = 'block';
    return;
  }

  tableEl.style.display = '';
  emptyState.style.display = 'none';

  tbody.innerHTML = view
    .map(r => {
      const fav = state.favs.has(r.ticker);
      const cells = cols
        .map(c => {
          if (c.type === 'money') return `<td class="${c.cls || ''} value">${money(c.value(r))}</td>`;
          if (c.type === 'chg') return `<td class="${c.cls || ''}">${c.trend ? growthHTML(c.value(r), c.trend(r)) : chgHTML(c.value(r))}</td>`;
          if (c.type === 'ratio') return `<td class="${c.cls || ''} value">${ratio(c.value(r))}</td>`;
          if (c.type === 'spark') return `<td class="${c.cls || ''}">${sparkline(r)}</td>`;
          return `<td class="${c.cls || ''}"></td>`;
        })
        .join('');

      return `<tr data-ticker="${esc(r.ticker)}" tabindex="0" aria-label="${esc(r.name)} detayları">
        <td class="td-star"><button class="star-btn ${fav ? 'on' : ''}" data-star="${esc(
        r.ticker
      )}" aria-label="${esc(r.name)} favorilere ekle" aria-pressed="${fav}">
          <svg viewBox="0 0 24 24"><path d="M12 3.5l2.6 5.3 5.9.9-4.2 4.1 1 5.8-5.3-2.8-5.3 2.8 1-5.8L3.5 9.7l5.9-.9z"/></svg>
        </button></td>
        <td class="company"><div class="company-cell">${tile(
          r.ticker
        )}<div class="company-meta"><a class="nm" data-company-page href="${document.body.dataset.base || ''}company.html?ticker=${encodeURIComponent(r.ticker)}&name=${encodeURIComponent(r.name)}&country=${encodeURIComponent(r.country)}&cik=${encodeURIComponent(r.cik || '')}" style="color:inherit;text-decoration:none">${esc(r.name)}</a><div class="sub">${esc(
        r.ticker
      )} · ${esc(r.country)} · <span style="color:var(--brand)">Haberler ↗</span></div></div></div></td>
        ${cells}
      </tr>`;
    })
    .join('');

  const end = Math.min(start + PER, totalRows);
  rangeLabel.textContent = `${(start + 1).toLocaleString('tr-TR')}–${end.toLocaleString(
    'tr-TR'
  )} / ${totalRows.toLocaleString('tr-TR')} şirket`;

  const set = new Set([1, pages, state.page, state.page - 1, state.page + 1]);
  if (state.page <= 3) [2, 3, 4].forEach(p => set.add(p));
  if (state.page >= pages - 2) [pages - 1, pages - 2, pages - 3].forEach(p => set.add(p));
  const list = [...set].filter(p => p >= 1 && p <= pages).sort((a, b) => a - b);

  let html = `<button data-page="prev" ${state.page === 1 ? 'disabled' : ''} aria-label="Önceki sayfa">‹</button>`;
  let prev = 0;
  for (const p of list) {
    if (prev && p - prev > 1) html += '<span class="dots">…</span>';
    html += `<button data-page="${p}" class="${p === state.page ? 'on' : ''}"${
      p === state.page ? ' aria-current="page"' : ''
    }>${p}</button>`;
    prev = p;
  }
  html += `<button data-page="next" ${state.page === pages ? 'disabled' : ''} aria-label="Sonraki sayfa">›</button>`;
  pager.innerHTML = html;
}

function syncChips() {
  $$('#filterChips .chip').forEach(c =>
    c.classList.toggle('on', c.dataset.filter === state.filter)
  );
  $$('.segmented button').forEach(b => {
    const on = b.dataset.tab === state.tab;
    b.classList.toggle('on', on);
    b.setAttribute('aria-selected', on ? 'true' : 'false');
  });
}

function setSearch(value, from) {
  state.q = value;
  state.page = 1;
  if (from !== 'table' && tableSearch) tableSearch.value = value;
  renderTable();
}

function renderStats() {
  const ttms = ROWS.map(r => r.ttm).filter(v => v != null);
  const total = ttms.reduce((a, b) => a + b, 0);
  const pcts = ROWS.map(r => r.pct)
    .filter((v, i) => v != null && Math.abs(v) < 999 && !ROWS[i].stale)
    .sort((a, b) => a - b);
  const median = pcts.length
    ? (pcts.length % 2
        ? pcts[(pcts.length - 1) / 2]
        : (pcts[pcts.length / 2 - 1] + pcts[pcts.length / 2]) / 2)
    : null;
  const fcfRows = ROWS.filter(r => !isFinancialCompany(r) && r.fcf && !r.fcf.stale && r.fcf.fcf != null);
  const fcfPos = fcfRows.filter(r => r.fcf.fcf > 0).length;

  const setText = (id, value) => {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
  };

  setText('statCompanies', ROWS.length.toLocaleString('tr-TR'));
  setText('tabOverviewCount', ROWS.length.toLocaleString('tr-TR'));
  setText('tabQuarterlyCount', ROWS.filter(r => r.q && r.q.last && r.q.last.val != null).length.toLocaleString('tr-TR'));
  setText('tabFcfCount', fcfRows.length.toLocaleString('tr-TR'));
  setText('statScanned', (STATS.total || 0).toLocaleString('tr-TR'));
  setText('statTotal', money(total));
  setText('statMedian', pct(median));
  setText('statFcf', fcfPos.toLocaleString('tr-TR'));
  setText('statFcfTotal', fcfRows.length.toLocaleString('tr-TR'));

  const bar = document.getElementById('fcfBar');
  if (bar) bar.style.width = `${fcfRows.length ? Math.round((fcfPos / fcfRows.length) * 100) : 0}%`;
}

function renderLeaders() {
  const host = document.getElementById('leaders');
  if (!host) return;

  const leaders = ROWS.filter(
    r =>
      r.rev &&
      !r.rev.stale &&
      r.rev.pct != null &&
      r.rev.pct > 0 &&
      r.rev.pct < 999 &&
      r.ttm > 25e9 &&
      r.rev.rev > 25e9
  )
    .sort((a, b) => b.rev.pct - a.rev.pct)
    .slice(0, 3);

  if (!leaders.length) {
    host.innerHTML = '<div class="community-preview-empty">Şu anda karşılaştırma ölçütlerini karşılayan gelir büyümesi verisi bulunmuyor.</div>';
    return;
  }

  const max = leaders[0].rev.pct;
  host.innerHTML = leaders
    .map(
      r => `<button class="leader" data-ticker="${esc(r.ticker)}">
      ${tile(r.ticker)}
      <div class="info">
        <div class="nm">${esc(r.name)}</div>
        <div class="sub">${esc(r.ticker)} · Gelir</div>
        <div class="track"><i style="width:${Math.max(
          8,
          Math.round((r.rev.pct / max) * 100)
        )}%"></i></div>
      </div>
      <span class="pct">${pct(r.rev.pct)}</span>
    </button>`
    )
    .join('');

  $$('#leaders [data-ticker]').forEach(btn => {
    btn.addEventListener('click', () => {
      const row = ROWS.find(r => r.ticker === btn.dataset.ticker);
      if (row) openCompanyDrawer(row);
    });
  });
}

function renderUpdated() {
  const el = document.getElementById('updatedLabel');
  if (!el) return;
  const text = UPDATED ? fmtDateTime(UPDATED) : '—';
  el.textContent = 'Son güncelleme · ' + text;
}

function exportCSV() {
  const arr = getFiltered();
  const head = ['Şirket', 'Ticker', 'Ülke', 'Net kâr (USD)', 'Değişim (%)', 'Gelir (USD)', 'FCF (USD)'];
  const lines = [head.join(';')].concat(
    arr.map(r =>
      [
        r.name,
        r.ticker,
        r.country,
        r.ttm ?? '',
        r.pct ?? '',
        revenueValue(r) ?? '',
        !isFinancialCompany(r) && !isFinancialCompany(r) && r.fcf && !r.fcf.stale ? r.fcf.fcf ?? '' : ''
      ]
        .map(x => `"${String(x).replace(/"/g, '""')}"`)
        .join(';')
    )
  );

  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'finsozluk-sirketler.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  showToast(arr.length.toLocaleString('tr-TR') + ' şirket CSV olarak indirildi.');
}

function applyQuery() {
  const params = new URLSearchParams(location.search);

  const tab = params.get('tab');
  if (tab && TABS[tab]) {
    state.tab = tab;
    state.sort = { ...TABS[tab].sort };
  }

  const filter = params.get('filter');
  if (['profit', 'loss', 'fcf', 'favs'].includes(filter)) state.filter = filter;

  const q = params.get('q');
  if (q) {
    state.q = q;
    if (tableSearch) tableSearch.value = q;
  }
}

export function initCompaniesPage() {
  thead = document.getElementById('theadRow');
  tbody = document.getElementById('tbody');
  pager = document.getElementById('pager');
  rangeLabel = document.getElementById('rangeLabel');
  emptyState = document.getElementById('emptyState');
  tableEl = document.querySelector('.table-scroll table');
  tableSearch = document.getElementById('tableSearch');

  if (!thead || !tbody) return;

  applyQuery();
  renderStats();
  renderLeaders();
  renderUpdated();
  syncChips();
  renderTable();

  /* tablar */
  $$('.segmented button').forEach(btn => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.tab;
      if (!TABS[tab] || tab === state.tab) return;
      state.tab = tab;
      state.sort = { ...TABS[tab].sort };
      state.page = 1;
      syncChips();
      renderTable();
    });
  });

  /* filtreler */
  $$('#filterChips .chip').forEach(chip => {
    chip.addEventListener('click', () => {
      state.filter = chip.dataset.filter;
      state.page = 1;
      syncChips();
      renderTable();
    });
  });

  /* Klavye kısayolu: / tuşu aramaya odaklanır. Metin alanlarında normal yazımı engellemez. */
  document.addEventListener('keydown', e => {
    if (e.key !== '/' || e.altKey || e.ctrlKey || e.metaKey) return;
    const target = e.target;
    if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
    if (!tableSearch) return;
    e.preventDefault();
    tableSearch.focus();
    tableSearch.select();
  });

  /* arama */
  if (tableSearch) {
    tableSearch.addEventListener('input', e => setSearch(e.target.value, 'table'));
    attachSuggest({
      input: tableSearch,
      panel: document.getElementById('tableSuggest'),
      base: document.body.dataset.base || ''
    });
  }

  /* sıralama */
  thead.addEventListener('click', e => {
    const th = e.target.closest('[data-sort]');
    if (!th) return;
    const key = th.dataset.sort;
    if (state.sort.key === key) state.sort.dir *= -1;
    else state.sort = { key, dir: -1 };
    state.page = 1;
    renderTable();
  });

  /* sayfalama */
  pager.addEventListener('click', e => {
    const btn = e.target.closest('[data-page]');
    if (!btn || btn.disabled) return;
    const val = btn.dataset.page;
    const pages = Math.max(1, Math.ceil(getFiltered().length / PER));
    if (val === 'prev') state.page = Math.max(1, state.page - 1);
    else if (val === 'next') state.page = Math.min(pages, state.page + 1);
    else state.page = Number(val);

    renderTable();
    document.querySelector('.table-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  /* satır ve favori */
  tbody.addEventListener('click', e => {
    if (e.target.closest('[data-company-page]')) return;
    const star = e.target.closest('[data-star]');
    if (star) {
      e.stopPropagation();
      toggleFav(star.dataset.star);
      return;
    }
    const tr = e.target.closest('tr[data-ticker]');
    if (!tr) return;
    const row = ROWS.find(r => r.ticker === tr.dataset.ticker);
    if (row) openCompanyDrawer(row);
  });

  tbody.addEventListener('keydown', e => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    if (e.target.closest('[data-star], [data-company-page]')) return;
    const tr = e.target.closest('tr[data-ticker]');
    if (!tr) return;
    e.preventDefault();
    const row = ROWS.find(r => r.ticker === tr.dataset.ticker);
    if (row) openCompanyDrawer(row);
  });

  /* favori değişimi (tablo veya drawer) */
  window.addEventListener('fsz:favs', e => {
    state.favs = e.detail;
    renderTable();
    countFavs();
  });

  /* üst aksiyonlar */
  document.getElementById('favBtn')?.addEventListener('click', () => {
    state.filter = 'favs';
    state.page = 1;
    syncChips();
    renderTable();
    document.querySelector('.table-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  document.getElementById('csvBtn')?.addEventListener('click', exportCSV);

  countFavs();

  /* URL: ?open=TICKER */
  const open = new URLSearchParams(location.search).get('open');
  if (open) {
    const row = ROWS.find(r => r.ticker.toUpperCase() === open.toUpperCase());
    if (row) setTimeout(() => openCompanyDrawer(row), 80);
  }
}

function countFavs() {
  const n = state.favs.size.toLocaleString('tr-TR');
  const a = document.getElementById('favCount');
  const b = document.getElementById('chipFavCount');
  if (a) a.textContent = n;
  if (b) b.textContent = n;
}
