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

async function loadNews(force = false) {
  if (!ticker) return;
  const button = $('refreshNewsButton');
  button.disabled = true;
  button.textContent = 'Yükleniyor…';
  setStatus(force ? 'Haber akışı yenileniyor…' : 'Şirket haberleri aranıyor…');
  try {
    await ready;
    const client = getClient();
    if (!client) throw new Error('Haber servisine ulaşılamadı. Lütfen biraz sonra tekrar deneyin.');
    const { data, error } = await client.functions.invoke('company-news', {
      body: { ticker, companyName, country, force }
    });
    if (error) throw error;
    if (!data?.success) throw new Error(data?.error || 'Haber servisi yanıt vermedi.');
    renderNews(data.articles || []);
    const count = (data.articles || []).length;
    setStatus(count ? count + ' haber bulundu · Kaynak: GDELT' + (data.stale ? ' · eski önbellek (kaynak sınırlı)' : data.cached ? ' · önbellek' : ' · güncel arama') : (data.message || 'Eşleşen haber bulunamadı.'));
  } catch (error) {
    console.error('Şirket haberleri yüklenemedi:', error);
    setStatus(error?.message || 'Haberler şu anda yüklenemiyor.', true);
    if (!$('companyNewsList').children.length) {
      $('companyNewsList').innerHTML = '<div class="company-empty">Haber servisine şu anda ulaşılamıyor. Lütfen daha sonra yeniden deneyin.</div>';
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