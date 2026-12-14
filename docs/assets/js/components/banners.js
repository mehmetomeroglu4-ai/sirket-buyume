import { getClient, ready } from '../core/auth.js?v=20261214-authready2';
import { esc } from '../core/format.js';

function safeUrl(value) {
  try { const u = new URL(value, location.href); return ['http:','https:'].includes(u.protocol) ? u.href : ''; }
  catch { return ''; }
}
function targetFor(placement) {
  if (placement === 'mobile_infeed') return document.querySelector('.table-panel') || document.querySelector('main.shell .page-head')?.parentElement || document.querySelector('main.shell');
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
  card.setAttribute('aria-label', banner.is_sponsored ? 'Sponsorlu içerik' : (banner.title || 'Banner'));
  const media = document.createElement(link ? 'a' : 'div');
  if (link) { media.href = link; media.target = '_blank'; media.rel = banner.is_sponsored ? 'noopener sponsored' : 'noopener'; }
  media.className = 'public-banner-media';
  const img = document.createElement('img');
  img.src = image; img.alt = esc(banner.title || 'Reklam'); img.decoding = 'async';
  img.loading = placement === 'home_top' ? 'eager' : 'lazy';
  if (placement === 'home_top') img.fetchPriority = 'high';
  media.append(img); card.append(media);
  if (banner.is_sponsored) {
    const label = document.createElement('span');
    label.className = 'public-banner-label'; label.textContent = 'Sponsorlu';
    card.append(label);
  }
  return card;
}
function insertPlacementCarousel(placement, banners) {
  const host = targetFor(placement);
  const valid = banners.filter(b => safeUrl(b.image_url));
  if (!host || !valid.length) return;
  const global = ['site_top','site_bottom','side_left','side_right'].includes(placement);
  const wrap = document.createElement('section');
  wrap.className = 'public-banner-carousel public-banner-slot public-banner-slot-' + placement;
  wrap.setAttribute('aria-label', 'Reklam alanı: ' + placement);
  const viewport = document.createElement('div');
  viewport.className = 'public-banner-carousel-viewport';
  const track = document.createElement('div');
  track.className = 'public-banner-carousel-track';
  valid.forEach((banner, slideIndex) => {
    const slide = document.createElement('div');
    slide.className = 'public-banner-carousel-slide';
    const card = createBannerCard(banner, placement);
    if (card && placement === 'home_top' && slideIndex > 0) {
      const image = card.querySelector('img');
      if (image) { image.loading = 'lazy'; image.fetchPriority = 'low'; }
    }
    if (card) slide.append(card);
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
    const go = n => {
      index=(n+valid.length)%valid.length;
      track.style.transform='translateX(-'+(index*100)+'%)';
      [...dots.children].forEach((d,i)=>{d.classList.toggle('active',i===index);d.setAttribute('aria-current',i===index?'true':'false');});
    };
    valid.forEach((_,i)=>{
      const dot=document.createElement('button');dot.type='button';dot.className='public-banner-carousel-dot';
      dot.setAttribute('aria-label',(i+1)+'. reklama git');dot.addEventListener('click',()=>go(i));dots.append(dot);
    });
    prev.addEventListener('click',()=>go(index-1));
    next.addEventListener('click',()=>go(index+1));
    wrap.append(prev,next,dots);
    let timer=setInterval(()=>go(index+1),5000);
    const pause=()=>{if(timer){clearInterval(timer);timer=null;}};
    const resume=()=>{if(!timer)timer=setInterval(()=>go(index+1),5000);};
    wrap.addEventListener('mouseenter',pause);
    wrap.addEventListener('mouseleave',resume);
    wrap.addEventListener('focusin',pause);
    wrap.addEventListener('focusout',e=>{if(!wrap.contains(e.relatedTarget))resume();});
    document.addEventListener('visibilitychange',()=>document.hidden?pause():resume());
    go(0);
  }
  if (global) {
    const close=document.createElement('button');
    close.type='button';close.className='public-banner-close';
    close.setAttribute('aria-label','Reklam alanını kapat');close.textContent='×';
    close.addEventListener('click',()=>{
      wrap.remove();
      if(placement==='side_left')document.body.classList.remove('has-side-banner-left');
      if(placement==='side_right')document.body.classList.remove('has-side-banner-right');
    });
    wrap.append(close);
    if(placement==='side_left')document.body.classList.add('has-side-banner-left');
    if(placement==='side_right')document.body.classList.add('has-side-banner-right');
  }
  if (placement === 'mobile_infeed') {
    const toolbar = document.querySelector('.table-panel .table-toolbar');
    const pageHead = document.querySelector('main.shell .page-head');
    if (toolbar) toolbar.insertAdjacentElement('afterend', wrap);
    else if (pageHead) pageHead.insertAdjacentElement('afterend', wrap);
    else host.prepend(wrap);
  } else if (placement === 'home_top') {
    // Ana sayfa üst bannerını doğrudan başlık bloğunun arkasına yerleştir.
    // Boş rezerv alanına bağımlı kalma; eski HTML/cache sürümlerinde de görünür olsun.
    const pageHead = document.querySelector('main.shell .page-head');
    if (pageHead) pageHead.insertAdjacentElement('afterend', wrap);
    else host.prepend(wrap);
    document.getElementById('homeBannerReserve')?.remove();
  } else if (placement === 'glossary') host.insertBefore(wrap,host.children[1]||null);
  else if (global) host.append(wrap);
  else host.prepend(wrap);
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
  // Bannerları site ayarları RPC'sine bağımlı bırakma: RPC gecikse bile reklamlar yüklenir.
  // Yönetim ayarı kapalıysa yalnızca açıkça false döndüğü durumda gizle.
  let settings = null;
  try {
    settings = await Promise.race([
      import('../core/site-settings.js?v=20261214-bannerfix2').then(m => m.getSiteSettings()),
      new Promise(resolve => setTimeout(() => resolve(null), 1800))
    ]);
  } catch (error) { console.warn('Banner ayarı okunamadı; banner yüklemesi sürdürülecek.', error); }
  if (settings?.announcements_enabled) await insertAnnouncements(client);
  if (settings?.banner_ads_enabled === false) { document.getElementById('homeBannerReserve')?.remove(); return; }
  const { data, error } = await client
    .from('site_banners')
    .select('id,title,image_url,target_url,placement,is_sponsored')
    .eq('is_active', true);
  if (error) {
    document.getElementById('homeBannerReserve')?.remove();
    console.warn('Banner kayıtları alınamadı:', error.message);
    return;
  }
  if (!data?.length) { document.getElementById('homeBannerReserve')?.remove(); console.info('Aktif banner kaydı bulunamadı.'); return; }
  console.info('FinSözlük banner kayıtları yüklendi:', data.map(b => ({ id: b.id, placement: b.placement })));
  if (!data.some(b => b.placement === 'home_top')) document.getElementById('homeBannerReserve')?.remove();
  const placements = [...new Set(data.map(b => b.placement))];
  for (const placement of placements) {
    if (placement === 'mobile_infeed') continue;
    // Kenar bannerlarını dar ekranlarda DOM'a hiç ekleme.
    if (['side_left','side_right'].includes(placement) && window.matchMedia('(max-width: 1199px)').matches) continue;
    insertPlacementCarousel(placement, data.filter(b => b.placement === placement));
  }
  // Mobil orta alan yalnızca yönetim panelinde bu konum için yüklenen
  // banner kayıtlarını gösterir. Masaüstü sol/sağ bannerlar mobilde tekrarlanmaz.
  const mobileBanners = data.filter(b => b.placement === 'mobile_infeed');
  if (mobileBanners.length) insertPlacementCarousel('mobile_infeed', mobileBanners);
}
