/**
 * Canlı veri: ../data.json (SEC EDGAR derlemesi) → uygulama satırları.
 * Eski kompakt biçim (FIN_DATA) yalnızca yedek olarak desteklenir.
 */
const DATA_URL = new URL('../../../../data.json', import.meta.url);

const r1 = v => (v == null ? null : Math.round(v * 10) / 10);

function fromLive(j) {
  return {
    updated: j.updated,
    priorYear: j.priorYear,
    stats: j.stats || {},
    rows: (j.rows || []).map(r => ({
      n: r.name,
      t: r.ticker,
      c: r.country,
      k: r.cik,
      sic: r.sic ?? null,
      sicDescription: r.sicDescription ?? null,
      v: r.ttm,
      p: r1(r.pct),
      tr: r.trend || null,
      e: r.ttmEnd,
      s: !!r.stale,
      r: r.rank,
      hk: r.historyAvailable ? r.historyKey : null,
      q: r.q
        ? {
            l: r.q.last ? [r.q.last.q, r.q.last.val, r1(r.q.last.pct), r.q.last.trend || null] : null,
            a: (r.q.quarters || []).map(x => [x.q, x.val, r1(x.pct), x.trend || null])
          }
        : null,
      rv: r.rev
        ? { v: r.rev.rev, p: r1(r.rev.pct), om: r.rev.om, nm: r.rev.nm, e: r.rev.end, stale: !!r.rev.stale }
        : null,
      fc: r.fcf
        ? { v: r.fcf.fcf, p: r1(r.fcf.pct), tr: r.fcf.trend || null, o: r.fcf.ocf, c: r.fcf.capex, e: r.fcf.end, stale: !!r.fcf.stale }
        : null
    }))
  };
}

async function load() {
  try {
    const res = await fetch(DATA_URL, { cache: 'no-cache' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return fromLive(await res.json());
  } catch (e) {
    console.error('Veri yüklenemedi', e);
    return window.FIN_DATA || { rows: [], stats: {} };
  }
}

const DATA = await load();

export const STATS = DATA.stats || {};

export const ROWS = (DATA.rows || []).map(r => ({
  name: r.n || '—',
  ticker: r.t || '—',
  country: r.c || '—',
  cik: r.k || '',
  sic: r.sic == null ? null : Number(r.sic),
  sicDescription: r.sicDescription || '',
  historyKey: r.hk || null,
  ttm: r.v,
  pct: r.p,
  trend: r.tr || null,
  end: r.e,
  stale: !!r.s,
  rank: r.r,
  q: r.q
    ? {
        last: r.q.l ? { q: r.q.l[0], val: r.q.l[1], pct: r.q.l[2], trend: r.q.l[3] || null } : null,
        quarters: (r.q.a || []).map(x => ({ q: x[0], val: x[1], pct: x[2], trend: x[3] || null }))
      }
    : null,
  rev: r.rv
    ? { rev: r.rv.v, pct: r.rv.p, om: r.rv.om, nm: r.rv.nm, end: r.rv.e, stale: !!r.rv.stale }
    : null,
  fcf: r.fc
    ? { fcf: r.fc.v, pct: r.fc.p, trend: r.fc.tr || null, ocf: r.fc.o, capex: r.fc.c, end: r.fc.e, stale: !!r.fc.stale }
    : null
}));

export const BY_TICKER = Object.fromEntries(ROWS.map(r => [r.ticker, r]));

export const UPDATED = DATA.updated ? new Date(DATA.updated) : null;
