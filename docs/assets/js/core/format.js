export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export const esc = s =>
  String(s == null ? '' : s).replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[c]));

const nf = (v, d = 1) =>
  Number(v).toLocaleString('tr-TR', {
    maximumFractionDigits: d,
    minimumFractionDigits: 0
  });

export function money(v) {
  if (v == null || Number.isNaN(v)) return '—';
  const neg = v < 0;
  const a = Math.abs(v);
  let s;
  if (a >= 1e12) s = nf(a / 1e12, 2) + ' T';
  else if (a >= 1e9) s = nf(a / 1e9, 1) + ' Mr';
  else if (a >= 1e6) s = nf(a / 1e6, 1) + ' Mn';
  else s = nf(a, 0);
  return (neg ? '−' : '') + '$' + s;
}

export function pct(v, plus = true) {
  if (v == null || Number.isNaN(v)) return '—';
  if (Math.abs(v) >= 999) return 'n.m.';
  const s =
    Number(v).toLocaleString('tr-TR', {
      maximumFractionDigits: 1,
      minimumFractionDigits: 1
    }) + '%';
  return plus && v > 0 ? '+' + s : s;
}

export function ratio(v) {
  return v == null || Number.isNaN(v)
    ? '—'
    : Number(v).toLocaleString('tr-TR', {
        maximumFractionDigits: 1,
        minimumFractionDigits: 1
      }) + '%';
}

export function dir(v) {
  if (v == null || Number.isNaN(v) || Math.abs(v) >= 999) return 'flat';
  return v > 0 ? 'up' : v < 0 ? 'down' : 'flat';
}

export function chgHTML(v) {
  if (v == null) return '<span class="chg flat">—</span>';
  if (Math.abs(v) >= 999) {
    return '<span class="chg flat" title="Küçük taban nedeniyle yüzde anlamlı değil">n.m.</span>';
  }
  const d = dir(v);
  const arrow = d === 'up' ? '▲' : d === 'down' ? '▼' : '';
  return `<span class="chg ${d}">${arrow} ${pct(v)}</span>`;
}

export function fcfMargin(r) {
  return r.fcf && r.rev && r.rev.rev ? (r.fcf.fcf / r.rev.rev) * 100 : null;
}

const HUES = [214, 152, 28, 280, 190, 350, 250, 120, 45, 300];

export function hue(t) {
  let h = 0;
  for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) >>> 0;
  return HUES[h % HUES.length];
}

export function tile(t) {
  return `<span class="tile" style="--h:${hue(t)}">${esc(t.slice(0, 2).toUpperCase())}</span>`;
}

export function fmtDate(d) {
  if (!d) return '—';
  const date = new Date(d);
  return Number.isNaN(date.getTime())
    ? d
    : date.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function fmtDateTime(d) {
  if (!d) return '—';
  const date = new Date(d);
  if (Number.isNaN(date.getTime())) return d;
  return (
    date.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' }) +
    ', ' +
    date.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })
  );
}
