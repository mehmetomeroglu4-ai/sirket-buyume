import { getClient, getUser, ready, onUser, openAuthModal } from '../core/auth.js';
import { esc } from '../core/format.js';

const isAdmin = u => ['admin','super_admin'].includes(u?.app_metadata?.role);
const fmt = v => v ? new Date(v).toLocaleString('tr-TR') : '—';

export function initAdminPage() {
  const root = document.getElementById('adminRoot');
  if (!root) return;
  let active = 'overview';
  let banners = [];
  const deny = message => { root.innerHTML = '<div class="feed-empty"><b>Yönetim paneline erişilemiyor.</b><p>'+esc(message)+'</p></div>'; };
  const nav = () => `
    <div class="admin-layout">
      <aside class="panel admin-nav">
        <div class="admin-nav-label">YÖNETİM</div>
        ${[['overview','Genel bakış','▦'],['banners','Reklam alanları','▣'],['members','Üyeler ve roller','♙'],['community','Topluluk ve moderasyon','◉'],['glossary','Sözlük içerikleri','▤'],['announcements','Duyurular','◈'],['settings','Site ayarları','⚙'],['logs','İşlem kayıtları','≡']].map(([id,label,icon])=>`<button class="admin-nav-item ${active===id?'active':''}" data-admin-tab="${id}"><span>${icon}</span>${label}</button>`).join('')}
        <a class="admin-nav-item" href="../index.html"><span>↗</span>Siteye dön</a>
      </aside>
      <section class="admin-content" id="adminContent"></section>
    </div>`;
  const render = () => {
    root.innerHTML = nav();
    root.querySelectorAll('[data-admin-tab]').forEach(b=>b.addEventListener('click',()=>{active=b.dataset.adminTab;render();}));
    const host = root.querySelector('#adminContent');
    if(active==='overview') overview(host);
    else if(active==='banners') bannerManager(host);
    else if(active==='community') community(host);
    else if(active==='members') placeholder(host,'Üyeler ve roller','Üye listesi, hesap durumu, rol atama ve hesap kısıtlama işlemleri. Güvenli kullanıcı yönetimi için sunucu taraflı yönetici fonksiyonu gerekir.');
    else if(active==='glossary') placeholder(host,'Sözlük içerikleri','Terim ekleme, düzenleme, yayından kaldırma ve kategori yönetimi bu modüle bağlanacak.');
    else if(active==='announcements') placeholder(host,'Duyurular','Site içi duyuru oluşturma, zamanlama ve yayından kaldırma.');
    else if(active==='settings') settings(host);
    else if(active==='logs') logs(host);
  };
  function overview(host){
    host.innerHTML=`<div class="admin-section-head"><div><h2>Genel bakış</h2><p>Yönetim alanlarının özeti</p></div><span class="admin-pill">Yönetici</span></div>
    <div class="admin-stat-grid"><article class="panel admin-stat"><span>Reklam banner’ları</span><b id="adminBannerCount">—</b><small>Tanımlı kayıt</small></article><article class="panel admin-stat"><span>Aktif reklamlar</span><b id="adminActiveBannerCount">—</b><small>Yayında</small></article><article class="panel admin-stat"><span>Topluluk bildirimleri</span><b id="adminReportCount">—</b><small>İnceleme kuyruğu</small></article></div>
    <div class="panel admin-welcome"><h3>Kontrol merkezi hazır</h3><p>Sol menüden reklam alanlarını, topluluk bildirimlerini ve site ayarlarını yönetin. Üye yetkileri ve içerik yönetimi için sunucu taraflı güvenli işlemler ayrıca etkinleştirilecek.</p></div>`;
    loadBannerCounts(); loadReportCount();
  }
  async function loadBannerCounts(){
    const {data,error}=await getClient().from('site_banners').select('id,is_active');
    if(error)return;
    const el=document.getElementById('adminBannerCount'), ac=document.getElementById('adminActiveBannerCount');
    if(el)el.textContent=data.length;if(ac)ac.textContent=data.filter(x=>x.is_active).length;
  }
  async function loadReportCount(){
    const {count,error}=await getClient().from('community_reports').select('*',{count:'exact',head:true}).eq('status','pending');
    const el=document.getElementById('adminReportCount');if(el&&!error)el.textContent=count||0;
  }
  function bannerManager(host){
    host.innerHTML=`<div class="admin-section-head"><div><h2>Reklam banner alanları</h2><p>Görsel, hedef bağlantı, konum ve yayın tarihlerini yönetin.</p></div><button class="btn primary" id="addBanner">+ Banner ekle</button></div><div id="bannerList" class="admin-banner-list"><div class="feed-empty">Banner’lar yükleniyor…</div></div>`;
    host.querySelector('#addBanner').onclick=()=>bannerForm();
    loadBanners();
  }
  async function loadBanners(){
    const {data,error}=await getClient().from('site_banners').select('*').order('created_at',{ascending:false});
    const list=document.getElementById('bannerList');if(!list)return;
    if(error){list.innerHTML='<div class="feed-empty">Banner tablosu bulunamadı. Önce yönetim veritabanı kurulumunu çalıştırın.</div>';return;}
    banners=data||[];
    list.innerHTML=banners.length?banners.map(b=>`<article class="panel admin-banner-row" data-banner="${b.id}">
      <div class="admin-banner-preview">${b.image_url?'<img src="'+esc(b.image_url)+'" alt="">':'<span>Görsel yok</span>'}</div>
      <div class="admin-banner-info"><b>${esc(b.title)}</b><span>${esc(b.placement)} · ${b.is_active?'Aktif':'Pasif'}</span><small>${fmt(b.starts_at)} – ${fmt(b.ends_at)}</small></div>
      <div class="admin-banner-actions"><button class="btn ghost" data-edit="${b.id}">Düzenle</button><button class="btn ghost" data-toggle="${b.id}">${b.is_active?'Durdur':'Yayınla'}</button><button class="btn ghost danger" data-delete="${b.id}">Sil</button></div>
    </article>`).join(''):'<div class="feed-empty">Henüz banner eklenmemiş.</div>';
    list.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>bannerForm(banners.find(x=>x.id===Number(b.dataset.edit))));
    list.querySelectorAll('[data-toggle]').forEach(b=>b.onclick=()=>updateBanner(Number(b.dataset.toggle),{is_active:!banners.find(x=>x.id===Number(b.dataset.toggle)).is_active}));
    list.querySelectorAll('[data-delete]').forEach(b=>b.onclick=()=>deleteBanner(Number(b.dataset.delete)));
  }
  function bannerForm(b={}){
    const html=`<h3>${b.id?'Banner düzenle':'Yeni banner'}</h3><form id="adminBannerForm" class="fsz-form">
      <label>Başlık<input name="title" required maxlength="120" value="${esc(b.title||'')}"></label>
      <label>Banner görseli <input name="banner_file" type="file" accept="image/png,image/jpeg,image/webp"><small>PNG, JPG veya WebP · En fazla 5 MB. Yeni görsel seçmezsen mevcut görsel korunur.</small></label>
      <div class="admin-upload-preview" id="bannerUploadPreview">${b.image_url?'<img src="'+esc(b.image_url)+'" alt="Mevcut banner önizlemesi">':'<span>Henüz görsel seçilmedi</span>'}</div>
      <input name="image_url" type="hidden" value="${esc(b.image_url||'')}">
      <label>Hedef bağlantı<input name="target_url" type="url" placeholder="https://…" value="${esc(b.target_url||'')}"></label>
      <label>Konum<select name="placement"><option value="home_top" ${b.placement==='home_top'?'selected':''}>Ana sayfa üst</option><option value="home_sidebar" ${b.placement==='home_sidebar'?'selected':''}>Ana sayfa yan panel</option><option value="community" ${b.placement==='community'?'selected':''}>Topluluk</option><option value="glossary" ${b.placement==='glossary'?'selected':''}>Sözlük</option></select></label>
      <div class="admin-form-grid"><label>Başlangıç<input name="starts_at" type="datetime-local" value="${b.starts_at?new Date(b.starts_at).toISOString().slice(0,16):''}"></label><label>Bitiş<input name="ends_at" type="datetime-local" value="${b.ends_at?new Date(b.ends_at).toISOString().slice(0,16):''}"></label></div>
      <label class="admin-check"><input name="is_active" type="checkbox" ${b.is_active?'checked':''}> Yayında olsun</label>
      <button class="btn primary" type="submit">Kaydet</button><p id="bannerFormMsg" class="fsz-muted"></p></form>`;
    const modal=document.createElement('div');modal.className='fsz-modal';modal.innerHTML='<div class="fsz-modal-card" role="dialog" aria-modal="true">'+html+'<button class="fsz-modal-x" type="button">×</button></div>';document.body.append(modal);
    modal.querySelector('.fsz-modal-x').onclick=()=>modal.remove();modal.addEventListener('click',e=>{if(e.target===modal)modal.remove();});
    const fileInput=modal.querySelector('[name="banner_file"]'), preview=modal.querySelector('#bannerUploadPreview');
    fileInput.addEventListener('change',()=>{const file=fileInput.files?.[0];if(!file)return;if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>5*1024*1024){fileInput.value='';preview.innerHTML='<span>Dosya PNG, JPG veya WebP olmalı ve 5 MB’ı aşmamalı.</span>';return;}const img=document.createElement('img');img.alt='Banner önizlemesi';img.src=URL.createObjectURL(file);preview.replaceChildren(img);});
    modal.querySelector('form').onsubmit=async e=>{e.preventDefault();const f=e.target,v=Object.fromEntries(new FormData(f));const msg=modal.querySelector('#bannerFormMsg'),btn=f.querySelector('[type=submit]');btn.disabled=true;msg.textContent='Kaydediliyor…';
      let imageUrl=v.image_url.trim();
      const file=fileInput.files?.[0];
      if(file){
        if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>5*1024*1024){msg.textContent='Geçersiz dosya. PNG, JPG veya WebP ve en fazla 5 MB yükleyin.';btn.disabled=false;return;}
        const ext=file.type==='image/jpeg'?'jpg':file.type==='image/png'?'png':'webp';
        const path='banners/'+crypto.randomUUID()+'.'+ext;
        const {error:uploadError}=await getClient().storage.from('site-banners').upload(path,file,{contentType:file.type,upsert:false});
        if(uploadError){msg.textContent='Görsel yüklenemedi: '+uploadError.message;btn.disabled=false;return;}
        imageUrl=getClient().storage.from('site-banners').getPublicUrl(path).data.publicUrl;
      }
      if(!imageUrl){msg.textContent='Lütfen bir banner görseli seçin.';btn.disabled=false;return;}
      const payload={title:v.title.trim(),image_url:imageUrl,target_url:v.target_url.trim()||null,placement:v.placement,is_active:f.elements.is_active.checked,starts_at:v.starts_at?new Date(v.starts_at).toISOString():null,ends_at:v.ends_at?new Date(v.ends_at).toISOString():null};
      const q=b.id?getClient().from('site_banners').update(payload).eq('id',b.id):getClient().from('site_banners').insert(payload);
      const {error}=await q;btn.disabled=false;if(error){msg.textContent='Kaydedilemedi: '+error.message;return;}await audit(b.id?'banner_updated':'banner_created','banner',b.id||'new',{placement:payload.placement});modal.remove();loadBanners();loadBannerCounts();
    };
  }
  async function updateBanner(id,patch){const {error}=await getClient().from('site_banners').update(patch).eq('id',id);if(error)alert('İşlem başarısız: '+error.message);else await audit(patch.is_active?'banner_published':'banner_paused','banner',id);loadBanners();loadBannerCounts();}
  async function deleteBanner(id){if(!confirm('Bu banner silinsin mi?'))return;const {error}=await getClient().from('site_banners').delete().eq('id',id);if(error)alert('Silinemedi: '+error.message);else await audit('banner_deleted','banner',id);loadBanners();loadBannerCounts();}
  function community(host){host.innerHTML=`<div class="admin-section-head"><div><h2>Topluluk ve moderasyon</h2><p>Bildirim kuyruğu ve moderasyon araçları</p></div><a class="btn primary" href="../topluluk/moderasyon.html">Bildirimleri incele</a></div><div class="panel admin-welcome"><h3>Moderasyon merkezi</h3><p>Gönderi ve yorum bildirimleri, mevcut moderasyon ekranında incelenir. Moderatör erişimi ayrı roldür; bu yönetim paneli yalnızca admin ve super_admin rollerine açıktır.</p></div>`;}
  function settings(host){
    host.innerHTML=`<div class="admin-section-head"><div><h2>Site ayarları</h2><p>Bakım modu ve genel görünürlük ayarları</p></div></div><div class="panel admin-settings"><label><span><b>Bakım modu</b><small>Etkinleştirildiğinde ziyaretçilere bakım bildirimi gösterilecek şekilde hazırlanır.</small></span><input id="maintenanceToggle" type="checkbox"></label><label><span><b>Topluluk yeni gönderi kabulü</b><small>Topluluk gönderi oluşturma alanını kontrol eder.</small></span><input id="communityToggle" type="checkbox" checked></label><button class="btn primary" id="saveSettings">Ayarları kaydet</button><p id="settingsMsg" class="fsz-muted"></p></div>`;
    getClient().from('site_settings').select('key,value').in('key',['maintenance_mode','community_posting_enabled']).then(({data,error})=>{if(error)return;(data||[]).forEach(x=>{const el=document.getElementById(x.key==='maintenance_mode'?'maintenanceToggle':'communityToggle');if(el)el.checked=x.value===true||x.value==='true';});});
    host.querySelector('#saveSettings').onclick=async()=>{const values=[{key:'maintenance_mode',value:host.querySelector('#maintenanceToggle').checked},{key:'community_posting_enabled',value:host.querySelector('#communityToggle').checked}];const msg=host.querySelector('#settingsMsg');const {error}=await getClient().from('site_settings').upsert(values,{onConflict:'key'});msg.textContent=error?'Kaydedilemedi: '+error.message:'Ayarlar kaydedildi.';if(!error)await audit('site_settings_updated','settings','global');};
  }
  async function logs(host){
    host.innerHTML='<div class="admin-section-head"><div><h2>İşlem kayıtları</h2><p>Yönetim işlemlerinin güvenlik kaydı</p></div></div><div id="adminLogs" class="panel admin-welcome">Kayıtlar yükleniyor…</div>';
    const {data,error}=await getClient().from('admin_audit_logs').select('id,actor_id,action,entity_type,entity_id,created_at').order('created_at',{ascending:false}).limit(100);
    const el=host.querySelector('#adminLogs');if(error){el.textContent='İşlem kayıtları alınamadı. SQL kurulumunu kontrol edin.';return;}
    el.innerHTML=data?.length?'<div class="admin-log-list">'+data.map(x=>'<div><b>'+esc(x.action)+'</b><span>'+esc(x.entity_type||'—')+' · '+esc(String(x.entity_id||''))+'</span><small>'+fmt(x.created_at)+'</small></div>').join('')+'</div>':'Henüz kayıt yok.';
  }
  function placeholder(host,title,desc){host.innerHTML='<div class="admin-section-head"><div><h2>'+esc(title)+'</h2><p>'+esc(desc)+'</p></div></div><div class="panel admin-welcome"><h3>Modül planlandı</h3><p>Bu alanın tam işlevsel olması için güvenli sunucu tarafı yönetim API’si ve ilgili veritabanı tabloları eklenecek. Tarayıcıdan doğrudan yönetici yetkisi verilmez.</p></div>';}
  const load=()=>{const u=getUser();if(!u){deny('Devam etmek için yönetici hesabıyla giriş yapın.');const b=document.createElement('button');b.className='btn primary';b.textContent='Giriş yap';b.onclick=()=>openAuthModal('login');root.querySelector('.feed-empty')?.append(b);return;}if(!isAdmin(u)){deny('Bu panel yalnızca admin veya super_admin rolüne atanmış hesaplara açıktır.');return;}render();};
  ready.then(()=>onUser(load));
}