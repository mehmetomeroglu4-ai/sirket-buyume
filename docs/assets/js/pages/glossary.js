import { TERMS } from '../data/terms.js';
import { esc } from '../core/format.js';
import { getUser, ready } from '../core/auth.js?v=20261214-authready1';
import { getSiteSettings } from '../core/site-settings.js?v=20261213-favs2';

const CATS = ['Tümü', ...new Set(TERMS.map(t => t.cat))];

function card(t, base) {
  return `<a class="gloss-card" href="${base}sozluk/terim.html?id=${encodeURIComponent(t.id)}">
    <span class="gc-top">
      <span class="gc-abbr">${esc(t.abbr)}</span>
      <span class="gc-cat">${esc(t.cat)}</span>
    </span>
    <h3>${esc(t.name)}</h3>
    <p>${esc(t.desc)}</p>
    <span class="gc-formula">${esc(t.formula)}</span>
    <span class="gc-more">Tanımı aç
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>
    </span>
  </a>`;
}

export async function initGlossaryPage() {
  await ready;
  const settings = await getSiteSettings();
  if (!settings.public_glossary_enabled && !getUser()) {
    const root = document.querySelector('main.shell');
    if (root) root.innerHTML = '<div class="feed-empty"><b>Sözlük alanı ziyaretçilere kapalı.</b><p>Terimleri görüntülemek için giriş yapın.</p></div>';
    return;
  }
  const grid = document.getElementById('termGrid');
  const cats = document.getElementById('glossCats');
  const search = document.getElementById('glossarySearch');
  const empty = document.getElementById('glossEmpty');
  const count = document.getElementById('termCount');
  if (!grid || !cats) return;

  const base = document.body.dataset.base || '';
  let activeCat = 'Tümü';
  let q = '';

  cats.innerHTML = CATS.map(
    (c, i) =>
      `<button class="chip ${i === 0 ? 'on' : ''}" data-cat="${esc(c)}">${esc(c)}${
        i === 0 ? ` <span class="count">${TERMS.length}</span>` : ''
      }</button>`
  ).join('');

  const render = () => {
    const ql = q.toLocaleLowerCase('tr');
    const list = TERMS.filter(t => {
      const catOk = activeCat === 'Tümü' || t.cat === activeCat;
      const qOk =
        !ql ||
        (t.name + ' ' + t.abbr + ' ' + t.cat + ' ' + t.desc)
          .toLocaleLowerCase('tr')
          .includes(ql);
      return catOk && qOk;
    });

    grid.innerHTML = list.map(t => card(t, base)).join('');
    grid.hidden = list.length === 0;
    if (empty) empty.hidden = list.length !== 0;
    if (count) count.textContent = `${list.length} terim`;
  };

  cats.addEventListener('click', e => {
    const btn = e.target.closest('[data-cat]');
    if (!btn) return;
    activeCat = btn.dataset.cat;
    cats.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', c === btn));
    render();
  });

  search?.addEventListener('input', e => {
    q = e.target.value;
    render();
  });

  render();
}
