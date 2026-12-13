const THEME_KEY = 'finsozluk_theme';
const FAV_KEY = 'finsozluk_favs';

function read(key, fallback) {
  try {
    return localStorage.getItem(key) || fallback;
  } catch (e) {
    return fallback;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch (e) {
    /* gizli mod / depolama kapalı */
  }
}

/* ---------- tema ---------- */

export function getTheme() {
  return document.documentElement.dataset.theme || 'light';
}

export function setTheme(theme) {
  const next = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.dataset.theme = next;
  write(THEME_KEY, next);
  window.dispatchEvent(new CustomEvent('fsz:theme', { detail: next }));
  return next;
}

export function toggleTheme() {
  return setTheme(getTheme() === 'dark' ? 'light' : 'dark');
}

/* ---------- favoriler ---------- */

let favs = new Set();
try {
  favs = new Set(JSON.parse(read(FAV_KEY, '[]')));
} catch (e) {
  favs = new Set();
}

export function getFavs() {
  return new Set(favs);
}

export function isFav(ticker) {
  return favs.has(ticker);
}

export function favCount() {
  return favs.size;
}

export function toggleFav(ticker) {
  if (favs.has(ticker)) favs.delete(ticker);
  else favs.add(ticker);
  write(FAV_KEY, JSON.stringify([...favs]));
  const snapshot = new Set(favs);
  window.dispatchEvent(new CustomEvent('fsz:favs', { detail: snapshot }));
  return snapshot;
}

/* Hesaptan gelen favorileri yerel listeye ekler (olay tetikler, sunucuya geri yazmaz). */
export function mergeFavs(tickers) {
  let changed = false;
  tickers.forEach(t => { if (!favs.has(t)) { favs.add(t); changed = true; } });
  if (!changed) return;
  write(FAV_KEY, JSON.stringify([...favs]));
  window.dispatchEvent(new CustomEvent('fsz:favs', { detail: new Set(favs) }));
}
