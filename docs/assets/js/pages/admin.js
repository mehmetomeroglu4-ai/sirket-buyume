import { getClient, getUser, ready, onUser, openAuthModal } from '../core/auth.js?v=20261214-authready1';
import { esc } from '../core/format.js';

const isAdmin = u => ['admin','super_admin'].includes(u?.app_metadata?.role);
const fmt = v => v ? new Date(v).toLocaleString('tr-TR') : '—';

async function optimizeBannerFile(file) {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / bitmap.width, 900 / bitmap.height);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d');
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close?.();
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/webp', 0.82));
    if (!blob || blob.size >= file.size) return file;
    const baseName = file.name.replace(/\.[^.]+$/, '');
    return new File([blob], baseName + '.webp', { type: 'image/webp', lastModified: Date.now() });
  } catch {
    return file;
  }
}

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
    else if(active==='members') members(host);
    else if(active==='glossary') glossary(host);
    else if(active==='announcements') announcements(host);
    else if(active==='settings') settings(host);
    else if(active==='logs') logs(host);
  };
  function overview(host){
    host.innerHTML=`<div class="admin-section-head"><div><h2>Genel bakış</h2><p>Yönetim alanlarının özeti</p></div><span class="admin-pill">Yönetici</span></div>
    <div class="admin-stat-grid"><article class="panel admin-stat"><span>Reklam banner’ları</span><b id="adminBannerCount">—</b><small>Tanımlı kayıt</small></article><article class="panel admin-stat"><span>Aktif reklamlar</span><b id="adminActiveBannerCount">—</b><small>Yayında</small></article><article class="panel admin-stat"><span>Topluluk bildirimleri</span><b id="adminReportCount">—</b><small>İnceleme kuyruğu</small></article></div>
    <div class="panel admin-welcome"><h3>Kontrol merkezi hazır</h3><p>Sol menüden reklam alanlarını, topluluk bildirimlerini ve site ayarlarını yönetin. Üye rolleri ve erişim engelleme işlemleri Supabase tarafında yetki kontrolleriyle korunur.</p></div>`;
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
      <div class="admin-banner-info"><b>${esc(b.title)}</b><span>${esc(b.placement)} · ${b.is_active?'Aktif':'Pasif'} · ${b.is_sponsored?'Sponsorlu':'Sponsorlu değil'}</span><small>${fmt(b.starts_at)} – ${fmt(b.ends_at)}</small></div>
      <div class="admin-banner-actions"><button class="btn ghost" data-edit="${b.id}">Düzenle</button><button class="btn ghost" data-toggle="${b.id}">${b.is_active?'Durdur':'Yayınla'}</button><button class="btn ghost danger" data-delete="${b.id}">Sil</button></div>
    </article>`).join(''):'<div class="feed-empty">Henüz banner eklenmemiş.</div>';
    list.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>bannerForm(banners.find(x=>x.id===Number(b.dataset.edit))));
    list.querySelectorAll('[data-toggle]').forEach(b=>b.onclick=()=>updateBanner(Number(b.dataset.toggle),{is_active:!banners.find(x=>x.id===Number(b.dataset.toggle)).is_active}));
    list.querySelectorAll('[data-delete]').forEach(b=>b.onclick=()=>deleteBanner(Number(b.dataset.delete)));
  }
  function bannerForm(b={}){
    const html=`<h3>${b.id?'Banner düzenle':'Yeni banner'}</h3><form id="adminBannerForm" class="fsz-form">
      <label>Başlık<input name="title" required maxlength="120" value="${esc(b.title||'')}"></label>
      <label>Banner görseli <input name="banner_file" type="file" accept="image/png,image/jpeg,image/webp"><small>PNG, JPG veya WebP · En fazla 5 MB. Yükleme sırasında uygun görseller WebP olarak küçültülür.</small></label>
      <div class="admin-upload-preview" id="bannerUploadPreview">${b.image_url?'<img src="'+esc(b.image_url)+'" alt="Mevcut banner önizlemesi">':'<span>Henüz görsel seçilmedi</span>'}</div>
      <input name="image_url" type="hidden" value="${esc(b.image_url||'')}">
      <label>Hedef bağlantı<input name="target_url" type="url" placeholder="https://…" value="${esc(b.target_url||'')}"></label>
      <label class="admin-required-field"><strong>Yayın türü <span aria-hidden="true">*</span></strong><select name="is_sponsored" required aria-required="true">${b.id?'':'<option value="" selected disabled>Yayın türü seçin…</option>'}<option value="false" ${b.id&&b.is_sponsored===false?'selected':''}>Sponsorlu değil</option><option value="true" ${b.id&&b.is_sponsored===true?'selected':''}>Sponsorlu</option></select><small><b>Zorunlu:</b> Banner’ı kaydetmeden önce yayın türünü seçin. Yalnızca “Sponsorlu” seçilen banner’larda ziyaretçilere sponsorlu etiketi gösterilir.</small></label>
      <label>Konum<select name="placement"><option value="site_top" ${b.placement==='site_top'?'selected':''}>Tüm site – üst yatay</option><option value="site_bottom" ${b.placement==='site_bottom'?'selected':''}>Tüm site – alt yatay</option><option value="side_left" ${b.placement==='side_left'?'selected':''}>Tüm site – sol dikey</option><option value="side_right" ${b.placement==='side_right'?'selected':''}>Tüm site – sağ dikey</option><option value="home_top" ${b.placement==='home_top'?'selected':''}>Ana sayfa üst</option><option value="home_sidebar" ${b.placement==='home_sidebar'?'selected':''}>Ana sayfa yan panel</option><option value="mobile_infeed" ${b.placement==='mobile_infeed'?'selected':''}>Mobil – orta alan (yalnızca mobil)</option><option value="community" ${b.placement==='community'?'selected':''}>Topluluk</option><option value="glossary" ${b.placement==='glossary'?'selected':''}>Sözlük</option></select><small>Mobil – orta alan seçeneği yalnızca 900 px ve altındaki ekranlarda, sayfa içeriğinin ortasında gösterilir. Bu alana yüklenen bannerlar masaüstünde görünmez. Sol/sağ dikey bannerlar yalnızca masaüstünde yanlarda gösterilir; mobil alana otomatik kopyalanmaz.</small></label>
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
        const optimizedFile = await optimizeBannerFile(file);
        const ext=optimizedFile.type==='image/jpeg'?'jpg':optimizedFile.type==='image/png'?'png':'webp';
        const path='banners/'+crypto.randomUUID()+'.'+ext;
        const {error:uploadError}=await getClient().storage.from('site-banners').upload(path,optimizedFile,{contentType:optimizedFile.type,cacheControl:'31536000',upsert:false});
        if(uploadError){msg.textContent='Görsel yüklenemedi: '+uploadError.message;btn.disabled=false;return;}
        imageUrl=getClient().storage.from('site-banners').getPublicUrl(path).data.publicUrl;
      }
      if(!imageUrl){msg.textContent='Lütfen bir banner görseli seçin.';btn.disabled=false;return;}
      const payload={title:v.title.trim(),image_url:imageUrl,target_url:v.target_url.trim()||null,placement:v.placement,is_sponsored:v.is_sponsored==='true',is_active:f.elements.is_active.checked,starts_at:v.starts_at?new Date(v.starts_at).toISOString():null,ends_at:v.ends_at?new Date(v.ends_at).toISOString():null};
      const q=b.id?getClient().from('site_banners').update(payload).eq('id',b.id):getClient().from('site_banners').insert(payload);
      const {error}=await q;btn.disabled=false;if(error){msg.textContent='Kaydedilemedi: '+error.message;return;}await audit(b.id?'banner_updated':'banner_created','banner',b.id||'new',{placement:payload.placement});modal.remove();loadBanners();loadBannerCounts();
    };
  }
  async function updateBanner(id,patch){const {error}=await getClient().from('site_banners').update(patch).eq('id',id);if(error)alert('İşlem başarısız: '+error.message);else await audit(patch.is_active?'banner_published':'banner_paused','banner',id);loadBanners();loadBannerCounts();}
  async function deleteBanner(id){if(!confirm('Bu banner silinsin mi?'))return;const {error}=await getClient().from('site_banners').delete().eq('id',id);if(error)alert('Silinemedi: '+error.message);else await audit('banner_deleted','banner',id);loadBanners();loadBannerCounts();}
  function community(host){host.innerHTML=`<div class="admin-section-head"><div><h2>Topluluk ve moderasyon</h2><p>Bildirim kuyruğu ve moderasyon araçları</p></div><a class="btn primary" href="../topluluk/moderasyon.html">Bildirimleri incele</a></div><div class="panel admin-welcome"><h3>Moderasyon merkezi</h3><p>Gönderi ve yorum bildirimleri, mevcut moderasyon ekranında incelenir. Moderatör erişimi ayrı roldür; bu yönetim paneli yalnızca admin ve super_admin rollerine açıktır.</p></div>`;}
  function settings(host){
    const defaults={
      site_name:'FinSözlük',
      site_tagline:'Finans dünyasının bilgi ve paylaşım platformu',
      contact_email:'mehmetomeroglu4@gmail.com',
      maintenance_mode:false,
      maintenance_message:'Sitemiz kısa süreli bakım çalışması nedeniyle geçici olarak hizmet veremiyor.',
      community_posting_enabled:true,
      community_comments_enabled:true,
      member_registration_enabled:true,
      google_login_enabled:true,
      announcements_enabled:true,
      banner_ads_enabled:true,
      public_glossary_enabled:true,
      member_only_community:true,
      default_theme:'light',
      default_language:'tr'
    };
    const groups=[
      {title:'Genel site bilgileri',desc:'Sitede kullanılacak temel kimlik ve iletişim bilgileri.',fields:[
        ['site_name','Site adı','text'],['site_tagline','Site açıklaması','text'],['contact_email','İletişim e-postası','email']
      ]},
      {title:'Üyelik ve giriş',desc:'Üyelik ve oturum açma tercihleri.',fields:[
        ['member_registration_enabled','Yeni üye kaydına izin ver','toggle'],['google_login_enabled','Google ile girişe izin ver','toggle']
      ]},
      {title:'Topluluk',desc:'Topluluk gönderi ve yorum özelliklerini yönetin.',fields:[
        ['member_only_community','Topluluk yalnızca üyelere açık olsun','toggle'],['community_posting_enabled','Yeni gönderi oluşturmayı aç','toggle'],['community_comments_enabled','Yorum yapmayı aç','toggle']
      ]},
      {title:'İçerik ve reklam',desc:'Sitede yayınlanan içerik alanlarını yönetin.',fields:[
        ['public_glossary_enabled','Sözlük alanını ziyaretçilere göster','toggle'],['announcements_enabled','Duyuruları göster','toggle'],['banner_ads_enabled','Reklam banner alanlarını göster','toggle']
      ]},
      {title:'Görünüm ve dil',desc:'Varsayılan site tercihleri.',fields:[
        ['default_theme','Varsayılan tema','select',[['light','Açık'],['dark','Koyu']]],['default_language','Varsayılan dil','select',[['tr','Türkçe'],['en','English']]]
      ]},
      {title:'Bakım modu',desc:'Bakım modunu açtığınızda ziyaretçilere gösterilecek bilgilendirme metni.',fields:[
        ['maintenance_mode','Bakım modunu etkinleştir','toggle'],['maintenance_message','Bakım modu mesajı','textarea']
      ]}
    ];
    const fieldHtml=([key,label,type,options])=>{
      const id='setting_'+key;
      if(type==='toggle' && key==='member_only_community')return '<label class="admin-setting-option"><span><b>'+esc(label)+'</b><small>Güvenlik politikası nedeniyle daima açık; ziyaretçiler topluluk içeriklerini göremez.</small></span><input id="'+id+'" type="checkbox" checked disabled></label>';
      if(type==='toggle')return '<label class="admin-setting-option"><span><b>'+esc(label)+'</b><small>'+esc(key.replaceAll('_',' '))+'</small></span><input id="'+id+'" type="checkbox"></label>';
      if(type==='select')return '<label class="admin-setting-field"><span>'+esc(label)+'</span><select id="'+id+'">'+options.map(([v,t])=>'<option value="'+v+'">'+t+'</option>').join('')+'</select></label>';
      if(type==='textarea')return '<label class="admin-setting-field"><span>'+esc(label)+'</span><textarea id="'+id+'" rows="3" maxlength="500"></textarea></label>';
      return '<label class="admin-setting-field"><span>'+esc(label)+'</span><input id="'+id+'" type="'+type+'" maxlength="180"></label>';
    };
    host.innerHTML='<div class="admin-section-head"><div><h2>Site ayarları</h2><p>FinSözlük genel yapılandırmasını tek merkezden yönetin.</p></div><span class="admin-pill">Gelişmiş ayarlar</span></div>'+
      '<div class="admin-settings-grid">'+groups.map(g=>'<section class="panel admin-settings-group"><h3>'+esc(g.title)+'</h3><p>'+esc(g.desc)+'</p>'+g.fields.map(fieldHtml).join('')+'</section>').join('')+'</div>'+
      '<div class="admin-settings-actions"><button class="btn primary" id="saveSettings">Tüm ayarları kaydet</button><button class="btn ghost" id="resetSettings">Varsayılanları yükle</button><span id="settingsMsg" class="fsz-muted" role="status"></span></div>';
    const keys=Object.keys(defaults);
    const load=async()=>{
      const msg=host.querySelector('#settingsMsg');msg.textContent='Ayarlar yükleniyor…';
      const {data,error}=await getClient().from('site_settings').select('key,value').in('key',keys);
      if(error){msg.textContent='Ayarlar okunamadı: '+error.message;return;}
      const values={...defaults};(data||[]).forEach(x=>{if(keys.includes(x.key))values[x.key]=x.value;});
      keys.forEach(key=>{const el=host.querySelector('#setting_'+key);if(!el)return;if(key==='member_only_community'){el.checked=true;return;}if(el.type==='checkbox')el.checked=values[key]===true||values[key]==='true';else el.value=values[key]??'';});
      msg.textContent='Ayarlar yüklendi.';
    };
    host.querySelector('#saveSettings').onclick=async()=>{
      const msg=host.querySelector('#settingsMsg'),btn=host.querySelector('#saveSettings');btn.disabled=true;msg.textContent='Kaydediliyor…';
      const values=keys.map(key=>{const el=host.querySelector('#setting_'+key);return {key,value:key==='member_only_community'?true:(el.type==='checkbox'?el.checked:el.value.trim())};});
      const {error}=await getClient().from('site_settings').upsert(values,{onConflict:'key'});
      btn.disabled=false;msg.textContent=error?'Kaydedilemedi: '+error.message:'Ayarlar başarıyla kaydedildi.';
      if(!error)await audit('site_settings_updated','settings','global',{keys});
    };
    host.querySelector('#resetSettings').onclick=()=>{if(!confirm('Tüm alanlar varsayılan değerlere döndürülsün mü?'))return;keys.forEach(key=>{const el=host.querySelector('#setting_'+key);if(el.type==='checkbox')el.checked=key==='member_only_community'?true:defaults[key];else el.value=defaults[key];});host.querySelector('#settingsMsg').textContent='Varsayılan değerler yüklendi. Kalıcı olması için Kaydet’e basın.';};
    load();
  }
  async function logs(host){
    host.innerHTML='<div class="admin-section-head"><div><h2>İşlem kayıtları</h2><p>Yönetim işlemlerinin güvenlik kaydı</p></div></div><div id="adminLogs" class="panel admin-welcome">Kayıtlar yükleniyor…</div>';
    const {data,error}=await getClient().from('admin_audit_logs').select('id,actor_id,action,entity_type,entity_id,created_at').order('created_at',{ascending:false}).limit(100);
    const el=host.querySelector('#adminLogs');if(error){el.textContent='İşlem kayıtları alınamadı. SQL kurulumunu kontrol edin.';return;}
    el.innerHTML=data?.length?'<div class="admin-log-list">'+data.map(x=>'<div><b>'+esc(x.action)+'</b><span>'+esc(x.entity_type||'—')+' · '+esc(String(x.entity_id||''))+'</span><small>'+fmt(x.created_at)+'</small></div>').join('')+'</div>':'Henüz kayıt yok.';
  }

  async function members(host){
    host.innerHTML=`<div class="admin-section-head"><div><h2>Üyeler ve roller</h2><p>Üye hesaplarını, yetkileri ve erişim durumunu yönetin.</p></div><button class="btn ghost" id="reloadMembers">Yenile</button></div><div class="panel admin-welcome"><input id="memberSearch" placeholder="E-posta veya kullanıcı ara"><div id="memberList">Üyeler yükleniyor…</div></div>`;
    const load=async()=>{const box=host.querySelector('#memberList');box.textContent='Yükleniyor…';const {data,error}=await getClient().rpc('admin_list_members');if(error){box.textContent='Üye listesi alınamadı: '+error.message;return;}const q=(host.querySelector('#memberSearch').value||'').toLocaleLowerCase('tr');const rows=(data||[]).filter(x=>(x.email||'').toLocaleLowerCase('tr').includes(q)||(x.display_name||'').toLocaleLowerCase('tr').includes(q));const superAdmin=getUser()?.app_metadata?.role==='super_admin';box.innerHTML=rows.length?'<div class="admin-member-list">'+rows.map(x=>{const selfAccount=x.id===getUser()?.id;const protectedAccount=!superAdmin&&['admin','super_admin'].includes(x.role);const controlsDisabled=selfAccount||protectedAccount;const roleOptions=superAdmin?['member','moderator','admin','super_admin']:['member','moderator'];return `<div class="admin-member-row"><div><b>${esc(x.display_name||x.email||x.id)}</b><small>${esc(x.email||'')} · ${esc(x.created_at?new Date(x.created_at).toLocaleDateString('tr-TR'):'')} · ${esc(x.role||'member')}</small></div><select data-role-user="${esc(x.id)}" ${controlsDisabled?'disabled title="Kendi hesabınızın rolünü değiştiremezsiniz veya bu hesap için Süper Admin yetkisi gerekir."':''}>${roleOptions.map(role=>`<option value="${role}" ${x.role===role?'selected':''}>${({member:'Üye',moderator:'Moderatör',admin:'Admin',super_admin:'Süper admin'})[role]}</option>`).join('')}${!roleOptions.includes(x.role)?`<option value="${esc(x.role)}" selected>${esc(x.role)}</option>`:''}</select><button class="btn ghost" data-ban-user="${esc(x.id)}" data-banned="${x.is_banned?'1':'0'}" ${controlsDisabled?'disabled title="Kendi hesabınızı engelleyemezsiniz veya bu hesap için Süper Admin yetkisi gerekir."':''}>${x.is_banned?'Engeli kaldır':'Erişimi engelle'}</button></div>`}).join('')+'</div>':'<p>Üye bulunamadı.</p>';box.querySelectorAll('[data-role-user]').forEach(sel=>sel.onchange=async()=>{if(!confirm('Bu üyenin rolü değiştirilsin mi?')){await load();return;}const {error}=await getClient().rpc('admin_set_member_role',{p_user_id:sel.dataset.roleUser,p_role:sel.value});if(error){alert('Rol güncellenemedi: '+error.message);await load();}else await audit('member_role_updated','user',sel.dataset.roleUser,{role:sel.value});});box.querySelectorAll('[data-ban-user]').forEach(btn=>btn.onclick=async()=>{const ban=btn.dataset.banned!=='1';if(!confirm(ban?'Bu üyenin erişimi engellensin mi?':'Üyenin erişim engeli kaldırılsın mı?'))return;const {error}=await getClient().rpc('admin_set_member_ban',{p_user_id:btn.dataset.banUser,p_banned:ban});if(error)alert('İşlem başarısız: '+error.message);else await audit(ban?'member_banned':'member_unbanned','user',btn.dataset.banUser);await load();});};
    host.querySelector('#reloadMembers').onclick=load;host.querySelector('#memberSearch').oninput=load;await load();
  }
  async function community(host){
    host.innerHTML=`<div class="admin-section-head"><div><h2>Topluluk moderasyonu</h2><p>Üye bildirimlerini bu ekrandan inceleyip sonuçlandırın.</p></div><button class="btn ghost" id="refreshReports">Yenile</button></div><div id="adminReports" class="admin-report-list">Bildirimler yükleniyor…</div>`;
    const load=async()=>{const box=host.querySelector('#adminReports');const {data,error}=await getClient().from('community_reports').select('id,reporter_id,target_type,target_id,reason,details,status,created_at').order('created_at',{ascending:false}).limit(150);if(error){box.textContent='Bildirimler alınamadı: '+error.message;return;}box.innerHTML=data?.length?data.map(r=>`<article class="panel admin-report-row"><div><b>${r.target_type==='topic'?'Gönderi':'Yorum'} #${r.target_id} · ${esc(r.reason)}</b><small>${esc(r.details||'Açıklama yok')} · ${new Date(r.created_at).toLocaleString('tr-TR')}</small></div><select data-report-status="${r.id}"><option value="pending" ${r.status==='pending'?'selected':''}>Bekliyor</option><option value="reviewed" ${r.status==='reviewed'?'selected':''}>İncelendi</option><option value="actioned" ${r.status==='actioned'?'selected':''}>İşlem yapıldı</option><option value="dismissed" ${r.status==='dismissed'?'selected':''}>Reddedildi</option></select></article>`).join(''):'<div class="feed-empty">Bildirim yok.</div>';box.querySelectorAll('[data-report-status]').forEach(sel=>sel.onchange=async()=>{const {error}=await getClient().from('community_reports').update({status:sel.value,reviewed_at:new Date().toISOString()}).eq('id',Number(sel.dataset.reportStatus));if(error)alert('Durum güncellenemedi: '+error.message);else await audit('report_status_updated','community_report',sel.dataset.reportStatus,{status:sel.value});});};
    host.querySelector('#refreshReports').onclick=load;await load();
  }
  async function glossary(host){
    host.innerHTML=`<div class="admin-section-head"><div><h2>Sözlük içerikleri</h2><p>Admin ve super_admin yetkilileri terim ekleyebilir, düzenleyebilir ve silebilir. Mevcut statik terimler korunur.</p></div><button class="btn primary" id="newTerm">+ Terim ekle</button></div><div id="adminTerms" class="admin-term-list">İçerikler yükleniyor…</div>`;
    const load=async()=>{const box=host.querySelector('#adminTerms');const {data,error}=await getClient().from('site_glossary_terms').select('*').order('updated_at',{ascending:false});if(error){box.textContent='Sözlük tablosu henüz hazır değil: '+error.message;return;}box.innerHTML=data?.length?data.map(t=>`<article class="panel admin-term-row"><div><b>${esc(t.name)}</b><small>${esc(t.category)} · ${t.is_published?'Yayında':'Taslak'}</small></div><button class="btn ghost" data-term-edit="${t.id}">Düzenle</button><button class="btn ghost danger" data-term-delete="${t.id}">Sil</button></article>`).join(''):'<div class="feed-empty">Henüz yönetim panelinden eklenmiş terim yok.</div>';box.querySelectorAll('[data-term-edit]').forEach(b=>b.onclick=()=>termForm(data.find(t=>t.id===Number(b.dataset.termEdit))));box.querySelectorAll('[data-term-delete]').forEach(b=>b.onclick=async()=>{if(!confirm('Terim silinsin mi?'))return;const {error}=await getClient().from('site_glossary_terms').delete().eq('id',Number(b.dataset.termDelete));if(error)alert(error.message);else{await audit('glossary_term_deleted','glossary_term',b.dataset.termDelete);load();}});};
    const termForm=(t={})=>{const modal=document.createElement('div');modal.className='fsz-modal';modal.innerHTML=`<div class="fsz-modal-card"><button class="fsz-modal-x">×</button><h3>${t.id?'Terimi düzenle':'Yeni terim'}</h3><form class="fsz-form"><label>Terim adı<input name="name" required maxlength="120" value="${esc(t.name||'')}"></label><label>Kısaltma<input name="abbreviation" maxlength="30" value="${esc(t.abbreviation||'')}"></label><label>Kategori<input name="category" required maxlength="60" value="${esc(t.category||'')}"></label><label>Açıklama<textarea name="description" required maxlength="2000">${esc(t.description||'')}</textarea></label><label>Formül<input name="formula" maxlength="500" value="${esc(t.formula||'')}"></label><label class="admin-check"><input type="checkbox" name="is_published" ${t.is_published?'checked':''}> Yayında</label><button class="btn primary">Kaydet</button><p id="termMsg"></p></form></div>`;document.body.append(modal);modal.querySelector('.fsz-modal-x').onclick=()=>modal.remove();modal.querySelector('form').onsubmit=async e=>{e.preventDefault();const f=e.target,v=Object.fromEntries(new FormData(f));const payload={name:v.name.trim(),abbreviation:v.abbreviation.trim(),category:v.category.trim(),description:v.description.trim(),formula:v.formula.trim(),is_published:f.elements.is_published.checked};const q=t.id?getClient().from('site_glossary_terms').update(payload).eq('id',t.id):getClient().from('site_glossary_terms').insert(payload);const {error}=await q;if(error){modal.querySelector('#termMsg').textContent=error.message;return;}await audit(t.id?'glossary_term_updated':'glossary_term_created','glossary_term',t.id||'new');modal.remove();load();};};
    host.querySelector('#newTerm').onclick=()=>termForm();await load();
  }
  async function announcements(host){
    host.innerHTML=`<div class="admin-section-head"><div><h2>Duyurular</h2><p>Üyelere ve ziyaretçilere gösterilecek duyuruları yönetin.</p></div><button class="btn primary" id="newAnnouncement">+ Duyuru oluştur</button></div><div id="announcementList">Duyurular yükleniyor…</div>`;
    const load=async()=>{const box=host.querySelector('#announcementList');const {data,error}=await getClient().from('site_announcements').select('*').order('created_at',{ascending:false});if(error){box.textContent='Duyurular yüklenemedi: '+error.message;return;}box.innerHTML=data?.length?data.map(a=>`<article class="panel admin-term-row"><div><b>${esc(a.title)}</b><small>${a.is_published?'Yayında':'Taslak'} · ${esc(a.audience)}</small></div><button class="btn ghost" data-ann-edit="${a.id}">Düzenle</button><button class="btn ghost danger" data-ann-delete="${a.id}">Sil</button></article>`).join(''):'<div class="feed-empty">Henüz duyuru yok.</div>';box.querySelectorAll('[data-ann-edit]').forEach(b=>b.onclick=()=>form(data.find(a=>a.id===Number(b.dataset.annEdit))));box.querySelectorAll('[data-ann-delete]').forEach(b=>b.onclick=async()=>{if(!confirm('Duyuru silinsin mi?'))return;const {error}=await getClient().from('site_announcements').delete().eq('id',Number(b.dataset.annDelete));if(error)alert(error.message);else{await audit('announcement_deleted','announcement',b.dataset.annDelete);load();}});};
    const form=(a={})=>{const modal=document.createElement('div');modal.className='fsz-modal';modal.innerHTML=`<div class="fsz-modal-card"><button class="fsz-modal-x">×</button><h3>${a.id?'Duyuruyu düzenle':'Yeni duyuru'}</h3><form class="fsz-form"><label>Başlık<input name="title" required maxlength="140" value="${esc(a.title||'')}"></label><label>İçerik<textarea name="body" required maxlength="5000">${esc(a.body||'')}</textarea></label><label>Kitle<select name="audience"><option value="everyone" ${a.audience==='everyone'?'selected':''}>Herkes</option><option value="members" ${a.audience==='members'?'selected':''}>Üyeler</option></select></label><label class="admin-check"><input type="checkbox" name="is_published" ${a.is_published?'checked':''}> Yayında</label><button class="btn primary">Kaydet</button><p id="annMsg"></p></form></div>`;document.body.append(modal);modal.querySelector('.fsz-modal-x').onclick=()=>modal.remove();modal.querySelector('form').onsubmit=async e=>{e.preventDefault();const f=e.target,v=Object.fromEntries(new FormData(f));const payload={title:v.title.trim(),body:v.body.trim(),audience:v.audience,is_published:f.elements.is_published.checked,published_at:f.elements.is_published.checked?new Date().toISOString():null};const q=a.id?getClient().from('site_announcements').update(payload).eq('id',a.id):getClient().from('site_announcements').insert(payload);const {error}=await q;if(error){modal.querySelector('#annMsg').textContent=error.message;return;}await audit(a.id?'announcement_updated':'announcement_created','announcement',a.id||'new');modal.remove();load();};};
    host.querySelector('#newAnnouncement').onclick=()=>form();await load();
  }

  async function audit(action,entityType,entityId,metadata={}){try{const u=getUser();await getClient().from('admin_audit_logs').insert({actor_id:u?.id,action,entity_type:entityType,entity_id:String(entityId),metadata});}catch(e){console.warn('Audit kaydı yazılamadı',e);}}
  function placeholder(host,title,desc){host.innerHTML='<div class="admin-section-head"><div><h2>'+esc(title)+'</h2><p>'+esc(desc)+'</p></div></div><div class="panel admin-welcome"><h3>Modül planlandı</h3><p>Bu alanın tam işlevsel olması için güvenli sunucu tarafı yönetim API’si ve ilgili veritabanı tabloları eklenecek. Tarayıcıdan doğrudan yönetici yetkisi verilmez.</p></div>';}
  const load=()=>{const u=getUser();if(!u){deny('Devam etmek için yönetici hesabıyla giriş yapın.');const b=document.createElement('button');b.className='btn primary';b.textContent='Giriş yap';b.onclick=()=>openAuthModal('login');root.querySelector('.feed-empty')?.append(b);return;}if(!isAdmin(u)){deny('Bu panel yalnızca admin veya super_admin rolüne atanmış hesaplara açıktır.');return;}render();};
  ready.then(()=>onUser(load));
}