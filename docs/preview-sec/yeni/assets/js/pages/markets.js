import { ROWS, STATS, UPDATED } from '../data/rows.js';
import { $$, esc, money, pct, ratio, fcfMargin, tile, fmtDateTime } from '../core/format.js';
import { openCompanyDrawer } from '../components/drawer.js';

function setText(id, value) {
  const el = document.getElementById(id);
  if (el) el.textContent = value;
}

function renderList(hostId, rows, valueFn, formatter, emptyText) {
  const host = document.getElementById(hostId);
  if (!host) return;

  if (!rows.length) {
    host.innerHTML = `<p class="side-note">${emptyText}</p>`;
    return;
  }

  host.innerHTML = rows
    .map(
      r => {
        const raw = valueFn(r);
        const cls = typeof raw === 'number' ? (raw < 0 ? ' neg' : ' pos') : '';
        return `<button class="mkt-row" data-ticker="${esc(r.ticker)}">
        ${tile(r.ticker)}
        <span class="mkt-meta">
          <b>${esc(r.name)}</b>
          <em>${esc(r.ticker)} · ${esc(r.country)}</em>
        </span>
        <span class="mkt-value${cls}">${formatter(raw)}</span>
      </button>`;
      }
    )
    .join('');

  $$(`#${hostId} [data-ticker]`).forEach(btn => {
    btn.addEventListener('click', () => {
      const row = ROWS.find(r => r.ticker === btn.dataset.ticker);
      if (row) openCompanyDrawer(row);
    });
  });
}

export function initMarketsPage() {
  const ttms = ROWS.map(r => r.ttm).filter(v => v != null);
  const total = ttms.reduce((a, b) => a + b, 0);

  const pcts = ROWS.map(r => r.pct)
    .filter(v => v != null && Math.abs(v) < 999)
    .sort((a, b) => a - b);
  const median = pcts.length ? pcts[Math.floor(pcts.length / 2)] : null;

  const fcfRows = ROWS.filter(r => r.fcf && r.fcf.fcf != null);
  const fcfPos = fcfRows.filter(r => r.fcf.fcf > 0);
  const fcfTotal = fcfRows.reduce((a, r) => a + (r.fcf.fcf || 0), 0);

  const profit = ROWS.filter(r => r.ttm > 0);
  const loss = ROWS.filter(r => r.ttm < 0);
  const share = profit.length + loss.length ? (profit.length / (profit.length + loss.length)) * 100 : 0;

  setText('mkCompanies', ROWS.length.toLocaleString('tr-TR'));
  setText('mkScanned', (STATS.total || 0).toLocaleString('tr-TR'));
  setText('mkTotal', money(total));
  setText('mkMedian', pct(median));
  setText('mkFcfTotal', money(fcfTotal));
  setText('mkFcfRatio', `${fcfRows.length ? Math.round((fcfPos.length / fcfRows.length) * 100) : 0}%`);
  setText('mkFcfSub', `${fcfPos.length.toLocaleString('tr-TR')} / ${fcfRows.length.toLocaleString('tr-TR')} şirket`);
  setText('mkProfit', profit.length.toLocaleString('tr-TR'));
  setText('mkLoss', loss.length.toLocaleString('tr-TR'));
  setText('mkBreadth', `${share.toLocaleString('tr-TR', { maximumFractionDigits: 1 })}%`);
  setText('mkUpdated', UPDATED ? fmtDateTime(UPDATED) : '—');

  const breadthBar = document.getElementById('mkBreadthBar');
  if (breadthBar) breadthBar.style.width = `${share.toFixed(1)}%`;

  const topProfit = ROWS.filter(r => r.ttm != null).sort((a, b) => b.ttm - a.ttm).slice(0, 5);
  renderList('mkTopProfit', topProfit, r => r.ttm, money, 'Net kâr verisi bulunamadı.');

  const growth = ROWS.filter(
    r =>
      r.rev &&
      r.rev.pct != null &&
      r.rev.pct > 0 &&
      r.rev.pct < 999 &&
      r.rev.rev > 1e9
  )
    .sort((a, b) => b.rev.pct - a.rev.pct)
    .slice(0, 5);
  renderList('mkGrowth', growth, r => r.rev.pct, v => pct(v), 'Gelir büyümesi verisi bulunamadı.');

  const fcfLeaders = fcfRows
    .filter(r => r.fcf.fcf > 0)
    .sort((a, b) => b.fcf.fcf - a.fcf.fcf)
    .slice(0, 5);
  renderList('mkFcf', fcfLeaders, r => r.fcf.fcf, money, 'FCF verisi bulunamadı.');

  const losses = loss.sort((a, b) => a.ttm - b.ttm).slice(0, 5);
  renderList('mkLosses', losses, r => r.ttm, money, 'Zarar eden şirket bulunamadı.');

  const marginLeaders = ROWS.filter(
    r => r.rev && r.rev.nm != null && r.rev.nm > 0 && r.rev.nm < 200 && r.rev.rev > 1e9
  )
    .sort((a, b) => b.rev.nm - a.rev.nm)
    .slice(0, 5);
  renderList('mkMargins', marginLeaders, r => r.rev.nm, ratio, 'Marj verisi bulunamadı.');

  const fcfMarginLeaders = fcfRows
    .filter(r => r.rev && r.rev.rev > 0 && r.fcf.fcf > 0)
    .map(r => ({ ...r, m: fcfMargin(r) }))
    .filter(r => r.m != null && r.m > 0 && r.m < 200)
    .sort((a, b) => b.m - a.m)
    .slice(0, 5);
  renderList('mkFcfMargins', fcfMarginLeaders, r => r.m, ratio, 'FCF marjı verisi bulunamadı.');
}
