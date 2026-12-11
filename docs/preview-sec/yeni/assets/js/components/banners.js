import { getClient, ready } from '../core/auth.js';
import { esc } from '../core/format.js';

function safeUrl(value) {
  try { const u = new URL(value, location.href); return ['http:','https:'].includes(u.protocol) ? u.href : ''; }
  catch { return ''; }
}
function targetFor(placement) {
  if (['site_top','site_bottom','side_left','side_right'].includes(placement)) return document.body;
  if (placement === 'home_top') return document.querySelector('main.shell .page-head')?.parentElement;
  if (placement === 'home_sidebar') return document.querySelector('.rail');
  if (placement === 'community') return document.querySelector('.community-side');
  if (placement === 'glossary') return document.querySelector('#termGrid')?.parentElement;
  return null;
}
function insertBanner(banner) {
  const host = targetFor(banner.placement);
  if (!host) return;
  const image = safeUrl(banner.image_url);
  if (!image) return;
  const link = safeUrl(banner.target_url);
  const card = document.createElement('aside');
  card.className = 'public-banner public-banner-' + banner.placement;
  card.setAttribute('aria-label', 'Sponsorlu içerik');
  const media = document.createElement(link ? 'a' : 'div');
  if (link) { media.href = link; media.target = '_blank'; media.rel = 'noopener sponsored'; }
  media.className = 'public-banner-media';
  const img = document.createElement('img');
  img.src = image; img.alt = esc(banner.title || 'Reklam'); img.loading = 'lazy';
  media.append(img); card.append(media);
  const label = document.createElement('span');
  label.className = 'public-banner-label'; label.textContent = 'Sponsorlu';
  card.append(label);
  if (['site_top','site_bottom','side_left','side_right'].includes(banner.placement)) {
    const close = document.createElement('button');
    close.type = 'button'; close.className = 'public-banner-close'; close.setAttribute('aria-label','Reklamı kapat'); close.textContent = '×';
    close.addEventListener('click', () => {
      card.remove();
      if (!document.querySelector('.public-banner-side_left')) document.body.classList.remove('has-side-banner-left');
      if (!document.querySelector('.public-banner-side_right')) document.body.classList.remove('has-side-banner-right');
    });
    card.append(close);
    if (banner.placement === 'side_left') document.body.classList.add('has-side-banner-left');
    if (banner.placement === 'side_right') document.body.classList.add('has-side-banner-right');
    // Aynı kenarda birden fazla reklamın üst üste binmesini önle.
    if (['side_left','side_right'].includes(banner.placement) && host.querySelector('.public-banner-' + banner.placement)) return;
    host.append(card);
  } else if (banner.placement === 'home_top' || banner.placement === 'glossary') host.insertBefore(card, host.children[1] || null);
  else host.prepend(card);
}

async function insertAnnouncements(client) {
  const { data, error } = await client.from('site_announcements').select('id,title,body,audience,published_at').eq('is_published', true).order('published_at', { ascending: false }).limit(3);
  if (error || !data?.length) return;
  const host = document.querySelector('main.shell .page-head');
  if (!host) return;
  const wrap = document.createElement('section');
  wrap.className = 'public-announcements';
  wrap.setAttribute('aria-label', 'Duyurular');
  for (const item of data) {
    const card = document.createElement('article'); card.className = 'public-announcement';
    const heading = document.createElement('strong'); heading.textContent = item.title;
    const body = document.createElement('p'); body.textContent = item.body;
    card.append(heading, body); wrap.append(card);
  }
  host.insertAdjacentElement('afterend', wrap);
}

export async function initPublicBanners() {
  // Supabase istemcisi initAuth() içindeki CDN yüklemesi tamamlanınca hazır olur.
  await ready;
  const client = getClient();
  if (!client) return;
  await insertAnnouncements(client);
  const { data, error } = await client
    .from('site_banners')
    .select('id,title,image_url,target_url,placement')
    .eq('is_active', true);
  if (error) {
    console.warn('Banner kayıtları alınamadı:', error.message);
    return;
  }
  if (!data?.length) return;
  for (const banner of data) insertBanner(banner);
}
