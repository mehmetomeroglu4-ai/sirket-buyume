import { ready, getClient } from '../core/auth.js?v=20261214-authready2';
import { BY_TICKER } from '../data/rows.js?v=20261214-bootfix1';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const ticker = String(params.get('ticker') || '').trim().toUpperCase();
const row = BY_TICKER[ticker] || null;
const companyName = String(row?.name || params.get('name') || ticker || 'Şirket').trim();
const country = String(row?.country || params.get('country') || '—').trim();
const cik = String(row?.cik || params.get('cik') || '').replace(/\D/g, '');
const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money = (value) => value == null || !Number.isFinite(Number(value))
  ? '—'
  : new Intl.NumberFormat('en-US', { style:'currency', currency:'USD', notation:'compact', maximumFractionDigits:2 }).format(Number(value));
const pct = (value) => value == null || !Number.isFinite(Number(value))
  ? '—'
  : (Number(value) > 0 ? '+' : '') + Number(value).toFixed(2) + '%';
const dateLabel = (value) => {
  if (!value) return 'Tarih belirtilmemiş';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Tarih belirtilmemiş' : new Intl.DateTimeFormat('tr-TR',{dateStyle:'medium',timeStyle:'short'}).format(date);
};

function normalizeGdeltDate(value) {
  const raw = String(value || '');
  if (raw.length >= 15 && raw[8] === 'T') {
    return raw.slice(0,4) + '-' + raw.slice(4,6) + '-' + raw.slice(6,8) +
      'T' + raw.slice(9,11) + ':' + raw.slice(11,13) + ':' + raw.slice(13,15) + 'Z';
  }
  return raw;
}

function setStatus(message, error = false) {
  const node = $('companyNewsStatus');
  node.textContent = message;
  node.classList.toggle('error', error);
}

function renderProfile() {
  document.title = companyName + ' (' + ticker + ') Haberleri ve Şirket Profili | FinSözlük';
  $('companyName').textContent = companyName + (ticker ? ' (' + ticker + ')' : '');
  $('companySubtitle').textContent = [ticker, country, row?.cik ? 'SEC CIK ' + row.cik : ''].filter(Boolean).join(' · ');
  $('companyNetIncome').textContent = money(row?.ttm);
  $('companyNetIncomeDate').textContent = row?.end ? 'Dönem sonu: ' + row.end : 'SEC EDGAR verisi';
  $('companyRevenue').textContent = money(row?.rev?.rev);
  $('companyFcf').textContent = money(row?.fcf?.fcf);
  $('companyChange').textContent = pct(row?.pct);
  const secUrl = cik
    ? 'https://www.sec.gov/edgar/browse/?CIK=' + encodeURIComponent(String(Number(cik)))
    : 'https://www.sec.gov/edgar/search/#/q=' + encodeURIComponent(ticker || companyName);
  $('secCompanyLink').href = secUrl;
  $('secFilingsLink').href = secUrl;
  if (!ticker) {
    setStatus('Şirket sembolü bulunamadı. Şirket listesinden tekrar seçim yapın.', true);
    $('refreshNewsButton').disabled = true;
  }
}

function renderNews(items) {
  const host = $('companyNewsList');
  if (!Array.isArray(items) || !items.length) {
    host.innerHTML = '<div class="company-empty">Son 30 gün içinde bu şirketle eşleşen haber bulunamadı. Daha sonra yeniden deneyebilirsiniz.</div>';
    return;
  }
  host.innerHTML = items.map((item) => {
    const domain = item.source_domain || (() => { try { return new URL(item.article_url).hostname; } catch { return 'Haber kaynağı'; } })();
    const published = dateLabel(item.published_at);
    return '<article class="company-news-item">' +
      '<a href="' + esc(item.article_url) + '" target="_blank" rel="noopener noreferrer">' + esc(item.article_title) + '</a>' +
      '<div class="company-news-meta"><span class="company-source-tag">' + esc(domain) + '</span><span>' + esc(published) + '</span>' +
      (item.language ? '<span>' + esc(item.language) + '</span>' : '') +
      (item.source_country ? '<span>' + esc(item.source_country) + '</span>' : '') +
      '</div></article>';
  }).join('');
}

function readLocalNewsCache() {
  try {
    const item = JSON.parse(localStorage.getItem('fsz_company_news_' + ticker) || 'null');
    if (item && Array.isArray(item.articles) && item.fetchedAt) return item;
  } catch {}
  return null;
}

function writeLocalNewsCache(articles) {
  try {
    localStorage.setItem('fsz_company_news_' + ticker, JSON.stringify({
      fetchedAt: Date.now(),
      articles: (articles || []).slice(0, 25)
    }));
  } catch {}
}

async function fetchGdelt(query) {
  const url = new URL('https://api.gdeltproject.org/api/v2/doc/doc');
  url.searchParams.set('query', query);
  url.searchParams.set('mode', 'ArtList');
  url.searchParams.set('format', 'json');
  url.searchParams.set('maxrecords', '25');
  url.searchParams.set('timespan', '30d');
  url.searchParams.set('sort', 'DateDesc');
  const response = await fetch(url, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(18000) });
  if (!response.ok) throw new Error('GDELT HTTP ' + response.status);
  const payload = await response.json();
  if (!Array.isArray(payload.articles)) throw new Error('Haber kaynağı beklenmeyen yanıt verdi.');
  return payload.articles.map(item => ({
    article_title: item.title || '',
    article_url: item.url || '',
    source_domain: item.domain || '',
    published_at: normalizeGdeltDate(item.seendate),
    language: item.language || '',
    source_country: item.sourcecountry || '',
    image_url: item.socialimage || null,
    source_name: 'GDELT'
  })).filter(item => item.article_title && (String(item.article_url).startsWith('https://') || String(item.article_url).startsWith('http://')));
}

async function loadNews(force = false) {
  if (!ticker) return;
  const button = $('refreshNewsButton');
  button.disabled = true;
  button.textContent = 'Yükleniyor…';
  const localCache = readLocalNewsCache();
  const age = localCache ? Date.now() - localCache.fetchedAt : Infinity;
  if (localCache && age < 10 * 60 * 1000 && (!force || age < 5 * 60 * 1000)) {
    renderNews(localCache.articles);
    setStatus(localCache.articles.length + ' haber bulundu · GDELT · ' + (force ? 'son kontrol çok yeni' : 'yerel önbellek'));
    button.disabled = false;
    button.textContent = 'Haberleri yenile';
    return;
  }
  setStatus(force ? 'Haber akışı yenileniyor…' : 'Şirket haberleri aranıyor…');
  try {
    const cleanName = companyName.replaceAll('"', ' ').trim();
    let articles = await fetchGdelt('"' + cleanName + '"');
    if (!articles.length && ticker.length >= 3) articles = await fetchGdelt(ticker);
    renderNews(articles);
    writeLocalNewsCache(articles);
    setStatus(articles.length ? articles.length + ' haber bulundu · Kaynak: GDELT · son 30 gün' : 'Son 30 günde eşleşen haber bulunamadı.');
  } catch (directError) {
    console.warn('Tarayıcıdan haber kaynağına erişilemedi; sunucu önbelleği deneniyor.', directError);
    try {
      await ready;
      const client = getClient();
      if (!client) throw directError;
      const { data, error } = await client.functions.invoke('company-news', {
        body: { ticker, companyName, country, force: false }
      });
      if (error) throw error;
      if (!data?.success) throw new Error(data?.error || 'Haber servisi yanıt vermedi.');
      const articles = data.articles || [];
      renderNews(articles);
      if (articles.length) writeLocalNewsCache(articles);
      setStatus(articles.length
        ? articles.length + ' haber bulundu · GDELT · ' + (data.stale ? 'önbellek (kaynak sınırlı)' : 'sunucu önbelleği')
        : (data.message || 'Eşleşen haber bulunamadı.'));
    } catch (fallbackError) {
      console.error('Şirket haberleri yüklenemedi:', fallbackError);
      if (localCache?.articles?.length) {
        renderNews(localCache.articles);
        setStatus('Haber kaynağına geçici olarak erişilemiyor; son kayıtlı haberler gösteriliyor.', true);
      } else {
        setStatus(fallbackError?.message || 'Haberler şu anda yüklenemiyor.', true);
        $('companyNewsList').innerHTML = '<div class="company-empty">Haber kaynağına şu anda ulaşılamıyor. Lütfen daha sonra yeniden deneyin.</div>';
      }
    }
  } finally {
    button.disabled = false;
    button.textContent = 'Haberleri yenile';
  }
}

export function initCompanyDetailPage() {
  renderProfile();
  $('refreshNewsButton').addEventListener('click', () => loadNews(true));
  loadNews(false);
}