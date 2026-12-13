import { TERMS, TERM_BY_ID, RELATED } from '../data/terms.js';
import { ROWS } from '../data/rows.js';
import { esc, money, ratio, tile } from '../core/format.js';
import { openCompanyDrawer } from '../components/drawer.js';

function topCompanies(t) {
  if (!t.metric) return [];
  let rows = ROWS.map(r => ({ r, v: t.metric(r) }))
    .filter(x => x.v != null && Number.isFinite(x.v) && x.v > 0)
    .sort((a, b) => b.v - a.v)
    .slice(0, 3);
  if (t.fmt === 'pct') rows = rows.filter(x => x.v < 200);
  return rows;
}

function notFound() {
  const root = document.getElementById('termRoot');
  if (!root) return;
  root.innerHTML = `<div class="term-kicker">Sözlük</div>
    <h1 class="term-page-title">Terim bulunamadı</h1>
    <p class="term-lede">Aradığın terim kaldırılmış veya bağlantı hatalı olabilir.</p>
    <a class="btn primary" href="index.html">Tüm terimlere dön</a>`;
}

export function initTermPage() {
  const root = document.getElementById('termRoot');
  if (!root) return;

  const params = new URLSearchParams(location.search);
  const id = params.get('id') || 'fcf';
  const t = TERM_BY_ID[id];
  if (!t) return notFound();

  const base = document.body.dataset.base || '';
  const idx = TERMS.findIndex(x => x.id === t.id);
  const prev = TERMS[idx - 1] || null;
  const next = TERMS[idx + 1] || null;
  const companies = topCompanies(t);
  const fmt = t.fmt === 'pct' ? ratio : money;

  document.title = `${t.name} (${t.abbr}) — finsozluk Sözlük`;
  const desc = document.querySelector('meta[name="description"]');
  if (desc) desc.setAttribute('content', `${t.name}: ${t.desc}`);

  const crumb = document.getElementById('termCrumb');
  if (crumb) {
    crumb.innerHTML = `<a href="${base}index.html">Veri terminali</a> <span>/</span>
      <a href="${base}sozluk/index.html">Sözlük</a> <span>/</span>
      <b>${esc(t.name)}</b>`;
  }

  root.innerHTML = `
    <div class="term-hero">
      <span class="term-badge">${esc(t.abbr)}</span>
      <div>
        <div class="term-kicker">Sözlük · ${esc(t.cat)}${t.note ? ' · ' + esc(t.note) : ''}</div>
        <h1 class="term-page-title">${esc(t.name)}</h1>
        <div class="term-meta">${esc(t.abbr)} · ${esc(t.cat)}</div>
      </div>
    </div>

    <p class="term-lede">${esc(t.desc)}</p>

    <div class="formula-box">
      <span class="fb-label">Formül</span>
      <code>${esc(t.formula)}</code>
    </div>

    <div class="term-note">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>
      <p>Tanımlar eğitim amaçlıdır. Oranlar şirketlerin SEC EDGAR bildirimlerindeki son 12 aylık verilerinden hesaplanır; yatırım tavsiyesi değildir.</p>
    </div>

    ${
      companies.length
        ? `<h2 class="term-section-title">Bu metrikte öne çıkanlar</h2>
           <div class="company-list">
             ${companies
               .map(
                 ({ r, v }) => `<button class="company-row" data-ticker="${esc(r.ticker)}">
                   ${tile(r.ticker)}
                   <span class="cr-meta"><b>${esc(r.name)}</b><em>${esc(r.ticker)} · ${esc(
                   r.country
                 )}</em></span>
                   <span class="cr-val">${fmt(v)}</span>
                   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>
                 </button>`
               )
               .join('')}
           </div>`
        : `<h2 class="term-section-title">Bu terim nerede kullanılır?</h2>
           <p class="term-copy">${esc(t.name)} bir dönem tanımıdır; tek başına bir şirket değeri üretmez. Tablolarda dönem etiketi ve karşılaştırma zemini olarak kullanılır.</p>`
    }

    <h2 class="term-section-title">Tabloda gör</h2>
    <div class="term-links">
      <a class="term-chip" href="${base}index.html?tab=overview">Genel bakış tablosu</a>
      <a class="term-chip" href="${base}index.html?tab=quarterly">Çeyreklik veriler</a>
      ${t.metric ? `<a class="term-chip" href="${base}index.html?tab=fcf">FCF tablosu</a>` : ''}
      <a class="term-chip" href="${base}index.html?q=${encodeURIComponent(t.name)}">Bu terimle ara</a>
    </div>

    <nav class="term-pager" aria-label="Terimler arası gezinme">
      ${
        prev
          ? `<a class="tp-prev" href="${base}sozluk/terim.html?id=${prev.id}"><span>Önceki terim</span><b>${esc(
              prev.name
            )}</b></a>`
          : '<span></span>'
      }
      ${
        next
          ? `<a class="tp-next" href="${base}sozluk/terim.html?id=${next.id}"><span>Sonraki terim</span><b>${esc(
              next.name
            )}</b></a>`
          : '<span></span>'
      }
    </nav>`;

  const companiesHost = document.getElementById('termCompanies');
  if (companiesHost) {
    companiesHost.innerHTML = companies.length
      ? companies
          .map(
            ({ r, v }) => `<button class="mini-company" data-ticker="${esc(r.ticker)}">
              ${tile(r.ticker)}
              <span><b>${esc(r.name)}</b><em>${esc(r.ticker)}</em></span>
              <strong>${fmt(v)}</strong>
            </button>`
          )
          .join('')
      : `<p class="side-note">${
          t.metric
            ? 'Bu metrik için yeterli veri bulunan şirket yok.'
            : 'Dönem tanımı olduğu için şirket sıralaması üretilmez.'
        }</p>`;
  }

  const relatedHost = document.getElementById('termRelated');
  if (relatedHost) {
    relatedHost.innerHTML = (RELATED[t.id] || [])
      .map(
        rid =>
          `<a class="related-chip" href="${base}sozluk/terim.html?id=${rid}">${esc(
            TERM_BY_ID[rid].name
          )}<span>${esc(TERM_BY_ID[rid].abbr)}</span></a>`
      )
      .join('');
  }

  const tableHost = document.getElementById('termTableLinks');
  if (tableHost) {
    tableHost.innerHTML = `<a class="side-link" href="${base}index.html?filter=profit">Kâr eden şirketler</a>
      <a class="side-link" href="${base}index.html?filter=fcf">FCF pozitif şirketler</a>
      <a class="side-link" href="${base}index.html?tab=quarterly">Çeyreklik tablo</a>`;
  }

  root.querySelectorAll('[data-ticker]').forEach(btn => {
    btn.addEventListener('click', () => {
      const row = ROWS.find(r => r.ticker === btn.dataset.ticker);
      if (row) openCompanyDrawer(row);
    });
  });

  companiesHost?.querySelectorAll('[data-ticker]').forEach(btn => {
    btn.addEventListener('click', () => {
      const row = ROWS.find(r => r.ticker === btn.dataset.ticker);
      if (row) openCompanyDrawer(row);
    });
  });
}
