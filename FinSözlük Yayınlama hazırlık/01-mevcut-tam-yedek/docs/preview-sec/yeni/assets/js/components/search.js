import { ROWS } from '../data/rows.js';
import { TERMS } from '../data/terms.js';
import { esc, money, hue } from '../core/format.js';
import { openCompanyDrawer } from './drawer.js';

const instances = [];

export function closeAllSuggestions() {
  instances.forEach(inst => inst.close());
}

function suggestData(q) {
  const ql = q.trim().toLocaleLowerCase('tr');
  let comps = ROWS;
  if (ql) {
    comps = comps.filter(
      r =>
        r.name.toLocaleLowerCase('tr').includes(ql) ||
        r.ticker.toLowerCase().includes(ql)
    );
  }
  comps = comps
    .slice()
    .sort((a, b) => (b.ttm || 0) - (a.ttm || 0))
    .slice(0, 4);

  const terms = TERMS.filter(t => {
    if (!ql) return ['fcf', 'netkar'].includes(t.id);
    return (t.name + ' ' + t.abbr + ' ' + t.cat)
      .toLocaleLowerCase('tr')
      .includes(ql);
  }).slice(0, 3);

  return { comps, terms, ql };
}

/**
 * Bir arama alanına şirket + sözlük önerileri bağlar.
 */
export function attachSuggest({
  input,
  panel,
  base = '',
  onPickCompany,
  onPickTerm
}) {
  if (!input || !panel) return null;

  let idx = -1;
  let open = false;

  const render = () => {
    const { comps, terms } = suggestData(input.value);
    idx = -1;
    let html = '';

    if (comps.length) {
      html += '<div class="sg">Şirketler</div>';
      html += comps
        .map(
          r => `<button class="sitem" role="option" data-kind="company" data-id="${esc(r.ticker)}">
            <span class="stile" style="--h:${hue(r.ticker)}">${esc(r.ticker.slice(0, 2).toUpperCase())}</span>
            <span class="sinfo"><b>${esc(r.name)}</b><em>${esc(r.ticker)} · ${esc(r.country)} · ${money(r.ttm)}</em></span>
            <svg class="sgo" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>
          </button>`
        )
        .join('');
    }

    if (terms.length) {
      html += '<div class="sg">Sözlük</div>';
      html += terms
        .map(
          t => `<button class="sitem" role="option" data-kind="term" data-id="${t.id}">
            <span class="sterm">${esc(t.abbr)}</span>
            <span class="sinfo"><b>${esc(t.name)}</b><em>${esc(t.cat)} · terim</em></span>
            <span class="stag">Sözlük</span>
          </button>`
        )
        .join('');
    }

    if (!comps.length && !terms.length) {
      html = `<div class="sempty"><b>“${esc(input.value)}” için sonuç yok.</b><br>Şirket adı, ticker veya terim deneyin.</div>`;
    }

    html += `<div class="sfoot"><a class="sfoot-link" href="${base}sozluk/index.html">Tüm sözlüğü gör · ${TERMS.length} terim
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" style="width:10px;height:10px"><path d="M5 12h14M13 6l6 6-6 6"/></svg>
    </a></div>`;

    panel.innerHTML = html;
    panel.classList.add('open');
    input.setAttribute('aria-expanded', 'true');
    open = true;
  };

  const close = () => {
    panel.classList.remove('open');
    input.setAttribute('aria-expanded', 'false');
    idx = -1;
    open = false;
  };

  const pick = el => {
    close();
    if (!el) return;
    const kind = el.dataset.kind;
    if (kind === 'company') {
      const row = ROWS.find(r => r.ticker === el.dataset.id);
      if (row) {
        if (onPickCompany) onPickCompany(row);
        else openCompanyDrawer(row);
      }
    } else if (kind === 'term') {
      const id = el.dataset.id;
      if (onPickTerm) onPickTerm(id);
      else location.href = `${base}sozluk/terim.html?id=${encodeURIComponent(id)}`;
    }
  };

  input.addEventListener('focus', render);
  input.addEventListener('input', render);
  input.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      close();
      input.blur();
      return;
    }
    const items = [...panel.querySelectorAll('.sitem')];
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!open) render();
      const list = [...panel.querySelectorAll('.sitem')];
      if (!list.length) return;
      e.preventDefault();
      idx =
        e.key === 'ArrowDown'
          ? (idx + 1) % list.length
          : (idx - 1 + list.length) % list.length;
      list.forEach((el, i) => el.classList.toggle('active', i === idx));
      list[idx].scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter' && idx >= 0 && items[idx]) {
      e.preventDefault();
      pick(items[idx]);
    }
  });

  panel.addEventListener('mousedown', e => e.preventDefault());
  panel.addEventListener('click', e => {
    const it = e.target.closest('.sitem');
    if (it) pick(it);
  });

  const inst = { close, input, panel };
  instances.push(inst);
  return inst;
}
