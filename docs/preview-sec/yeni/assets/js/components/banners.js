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
function createBannerCard(banner, placement = banner.placement) {
  const image = safeUrl(banner.image_url);
  if (!image) return null;
  const link = safeUrl(banner.target_url);
  const card = document.createElement('aside');
  card.className = 'public-banner public-banner-' + placement;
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
  return card;
}
function insertHomeTopCarousel(banners) {
  const host = targetFor('home_top');
  if (!host || !banners.length) return;
  const valid = banners.filter(b => safeUrl(b.image_url));
  if (!valid.length) return;
  const wrap = document.createElement('section');
  wrap.className = 'public-banner-carousel';
  wrap.setAttribute('aria-label','Ana sayfa reklamları');
  const viewport = document.createElement('div');
  viewport.className = 'public-banner-carousel-viewport';
  const track = document.createElement('div');
  track.className = 'public-banner-carousel-track';
  valid.forEach((banner,i) => {
    const slide = document.createElement('div');
    slide.className = 'public-banner-carousel-slide';
    slide.append(createBannerCard(banner,'home_top'));
    track.append(slide);
  });
  viewport.append(track);
  wrap.append(viewport);
  if (valid.length > 1) {
    const prev = document.createElement('button');
    prev.type='button'; prev.className='public-banner-carousel-arrow prev';
    prev.setAttribute('aria-label','Önceki reklam'); prev.textContent='‹';
    const next = document.createElement('button');
    next.type='button'; next.className='public-banner-carousel-arrow next';
    next.setAttribute('aria-label','Sonraki reklam'); next.textContent='›';
    const dots = document.createElement('div'); dots.className='public-banner-carousel-dots';
    let index=0;
    const go = (n) => {
      index=(n+valid.length)%valid.length;
      track.style.transform='translateX(-'+(index*100)+'%)';
      [...dots.children].forEach((d,i)=>{d.classList.toggle('active',i===index);d.setAttribute('aria-current',i===index?'true':'false');});
    };
    valid.forEach((_,i)=>{
      const dot=document.createElement('button');dot.type='button';dot.className='public-banner-carousel-dot';
      dot.setAttribute('aria-label',(i+1)+'. reklama git');dot.addEventListener('click',()=>go(i));dots.append(dot);
    });
    prev.addEventListener('click',()=>go(index-1)); next.addEventListener('click',()=>go(index+1));
    wrap.append(prev,next,dots);
    let timer=setInterval(()=>go(index+1),5000);
    wrap.addEventListener('mouseenter',()=>clearInterval(timer));
    wrap.addEventListener('mouseleave',()=>{clearInterval(timer);timer=setInterval(()=>go(index+1),5000);});
    wrap.addEventListener('focusin',()=>clearInterval(timer));
    wrap.addEventListener('focusout',()=>{clearInterval(timer);timer=setInterval(()=>go(index+1),5000);});
    go(0);
  }
  host.insertBefore(wrap,host.children[1]||null);
}
function insertBanner(banner) {
  if (banner.placement === 'home_top') return;
  const host = targetFor(banner.placement);
  if (!host) return;
  const card = createBannerCard(banner);
  if (!card) return;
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
    if (['side_left','side_right'].includes(banner.placement) && host.querySelector('.public-banner-' + banner.placement)) return;
    host.append(card);
  } else if (banner.placement === 'glossary') host.insertBefore(card, host.children[1] || null);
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
  insertHomeTopCarousel(data.filter(b => b.placement === 'home_top'));
  for (const banner of data) insertBanner(banner);
}
