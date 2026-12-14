import { initAuth, ready, getClient, onUser, signOut as sharedSignOut } from '../core/auth.js?v=20261214-authready1';
import { getSiteSettings } from '../core/site-settings.js?v=20261214-bootfix1';
import { mountChrome } from '../components/chrome.js?v=20261214-bootfix1';
import { mountToast } from '../components/toast.js';
import { mountDrawer } from '../components/drawer.js?v=20261214-bootfix1';
import { initI18n } from '../core/i18n.js?v=20261214-mobilelang1';

'use strict';
const $=s=>document.querySelector(s), colors=['#2563eb','#dc6b25','#169b62','#9b59b6'];
const BUCKET='financial-history-private';
let sb=null;
let authUser=null, loadInProgress=false, authEpoch=0;
let authMode='login';
const chartTooltip=document.createElement('div');chartTooltip.id='chartTooltip';chartTooltip.setAttribute('role','status');document.body.appendChild(chartTooltip);
let activeChartPoint=null;
function moveChartTip(x,y){const pad=14,left=Math.max(8,Math.min(x+pad,innerWidth-318)),top=Math.max(8,Math.min(y+pad,innerHeight-110));chartTooltip.style.transform='translate3d('+left+'px,'+top+'px,0)'}
function showChartTip(point,x,y){if(!point)return;if(activeChartPoint!==point){activeChartPoint=point;chartTooltip.textContent=point.dataset.tip;chartTooltip.style.display='block'}moveChartTip(x,y)}
function hideChartTip(){activeChartPoint=null;chartTooltip.style.display='none'}
const chartEl=$('#chart');
chartEl.addEventListener('pointermove',e=>{const p=e.target.closest('circle[data-tip]');if(p)showChartTip(p,e.clientX,e.clientY);else if(activeChartPoint)hideChartTip()});
chartEl.addEventListener('focusin',e=>{const p=e.target.closest('circle[data-tip]');if(p){const r=p.getBoundingClientRect();showChartTip(p,r.left+r.width/2,r.top+r.height/2)}});
chartEl.addEventListener('focusout',e=>{if(e.target.closest('circle[data-tip]'))hideChartTip()});
const words={tr:{authTitle:'Üye girişi gerekli',authInfo:'Finansal Geçmiş alanına erişmek için giriş yapın veya hesap oluşturun.',email:'E-posta',password:'Şifre',login:'Giriş yap',register:'Hesap oluştur',logout:'Çıkış yap',verify:'E-posta adresinizi doğrulayın. Gelen kutunuzu kontrol edin; doğrulama tamamlanmadan erişim verilmeyecek.',working:'İşleniyor…',loginError:'Giriş başarısız. E-posta ve şifrenizi kontrol edin.',fillBoth:'E-posta ve şifre girin.',passwordLength:'Şifre en az 8 karakter olmalı.',registering:'Hesap oluşturuluyor…',registered:'Hesap oluşturuldu.',checkEmail:'Doğrulama bağlantısı e-posta adresinize gönderildi.',registerError:'Kayıt oluşturulamadı. Bilgilerinizi kontrol edin.',sub:'SEC EDGAR yıllık finansal verileri',back:'← ABD Şirket Listesine dön',company:'Şirket ara ve ekle',add:'Karşılaştırmaya ekle',period:'Dönem',metric:'Finansal gösterge',indexed:'İlk yıl = 100',loading:'Şirket listesi yükleniyor…',loaded:'Şirket listesi yüklendi.',missing:'Bu şirket için geçmiş veri bulunamadı.',limit:'En fazla 4 şirket karşılaştırabilirsiniz.',chart:'Finansal performans',table:'Yıllık karşılaştırma',year:'Mali yıl',source:'Kaynak: SEC EDGAR CompanyFacts. Mali yıl bitiş tarihleri esas alınır. SEC\'te bulunmayan değerler tahmin edilmez.',remove:'Kaldır',empty:'Karşılaştırmak için şirket ekleyin.',error:'Veriler yüklenemedi.',crumb:'Veri terminali',memberOnly:'Üyelere özel',live:'SEC EDGAR',companyPlaceholder:'Şirket adı veya sembol',years10:'10 yıl',years15:'15 yıl',years20:'20 yıl',indexedAria:'İlk yıl = 100',language:'Dil',genericLoginError:'Giriş hatası:',logoutError:'Çıkış doğrulanamadı. Güvenlik için sayfa kilitli tutuldu; lütfen sayfayı yenileyip tekrar giriş yapın.',invalidLogin:'E-posta veya şifre hatalı.',rateLimit:'Çok fazla deneme yapıldı. Biraz bekleyip tekrar deneyin.'},en:{authTitle:'Member sign-in required',authInfo:'Sign in or create an account to access Financial History.',email:'Email',password:'Password',login:'Sign in',register:'Create account',logout:'Sign out',verify:'Please verify your email address. Check your inbox; access remains blocked until verification.',working:'Please wait…',loginError:'Sign-in failed. Check your email and password.',fillBoth:'Enter an email address and password.',passwordLength:'Password must be at least 8 characters.',registering:'Creating account…',registered:'Account created.',checkEmail:'A verification link has been sent to your email.',registerError:'Could not create account. Please check your details.',sub:'Annual financial data from SEC EDGAR',back:'← Back to US company list',company:'Search and add a company',add:'Add to comparison',period:'Period',metric:'Financial metric',indexed:'First year = 100',loading:'Loading company list…',loaded:'Company list loaded.',missing:'No historical data is available for this company.',limit:'You can compare up to 4 companies.',chart:'Financial performance',table:'Annual comparison',year:'Fiscal year',source:'Source: SEC EDGAR CompanyFacts. Fiscal year-end dates are used. Missing SEC values are not estimated.',remove:'Remove',empty:'Add companies to compare.',error:'Unable to load data.',crumb:'Data terminal',memberOnly:'Members only',live:'SEC EDGAR',companyPlaceholder:'Company name or ticker',years10:'10 years',years15:'15 years',years20:'20 years',indexedAria:'First year = 100',language:'Language',genericLoginError:'Sign-in error:',logoutError:'Sign-out could not be verified. The page remains locked for security. Refresh and sign in again.',invalidLogin:'Incorrect email or password.',rateLimit:'Too many attempts. Please wait and try again.'}};
let lang=(()=>{try{const v=localStorage.getItem('finsozluk_lang');return v==='en'||v==='tr'?v:'tr'}catch(e){return 'tr'}})(),rows=[],selected=[],historyCache={};
function t(k){return words[lang][k]||k}
function applyLang(){document.documentElement.lang=lang;document.title=lang==='en'?'Financial History | finsozluk':'Finansal Geçmiş | finsozluk';$('#lang').value=lang;$('#lang').setAttribute('aria-label',t('language'));$('.crumb').innerHTML=t('crumb')+' <span>/</span> '+t('memberOnly');$('.live').textContent=t('live');$('#company').placeholder=t('companyPlaceholder');$('#years').options[0].textContent=t('years10');$('#years').options[1].textContent=t('years15');$('#years').options[2].textContent=t('years20');$('#indexed').setAttribute('aria-label',t('indexedAria'));const metricNames=lang==='en'?['Revenue','Gross profit','Operating income','Net income','Operating cash flow','Free cash flow','Total assets','Total liabilities','Equity','Cash','Total debt','Gross margin','Operating margin','Net margin']:['Ciro','Brüt kâr','Faaliyet kârı','Net kâr','Faaliyet nakit akışı','Serbest nakit akışı','Toplam varlıklar','Toplam yükümlülükler','Özkaynak','Nakit','Toplam borç','Brüt kâr marjı','Faaliyet marjı','Net kâr marjı'];$('#metric').querySelectorAll('option').forEach((o,i)=>{if(metricNames[i])o.textContent=metricNames[i]});window.dispatchEvent(new CustomEvent('fsz:language',{detail:{lang}}));$('#authTitle').textContent=t('authTitle');$('#authInfo').textContent=t('authInfo');$('#emailLabel').textContent=t('email');$('#passwordLabel').textContent=t('password');$('#loginButton').textContent=t('login');$('#registerButton').textContent=t('register');$('#logout').textContent=t('logout');$('#sub').textContent=t('sub');$('#back').textContent=t('back');$('#companyLabel').textContent=t('company');$('#add').textContent=t('add');$('#periodLabel').textContent=t('period');$('#metricLabel').textContent=t('metric');$('#indexedLabel').textContent=t('indexed');$('#chartTitle').textContent=t('chart');$('#tableTitle').textContent=t('table');$('#source').textContent=t('source');render()}
function label(r){return r.name+' ('+r.ticker+')'}
function setupCompanyPicker(){
  const input=$('#company'), host=input.parentElement;
  input.removeAttribute('list');
  host.style.position='relative';
  const panel=document.createElement('div');
  panel.id='companyPicker';
  panel.hidden=true;
  panel.style.cssText='position:absolute;left:0;right:0;top:calc(100% + 6px);z-index:80;max-height:340px;overflow:auto;background:var(--surface,#fff);border:1px solid var(--line);border-radius:12px;box-shadow:0 12px 30px #0002;padding:6px';
  host.append(panel);
  let matches=[],shown=0;
  const appendMore=()=>{
    const batch=matches.slice(shown,shown+60);
    batch.forEach(r=>{
      const option=document.createElement('button');
      option.type='button';
      option.textContent=label(r);
      option.style.cssText='display:block;width:100%;padding:9px 10px;text-align:left;border:0;border-radius:7px;background:transparent;color:var(--ink);font:inherit;cursor:pointer';
      option.addEventListener('click',()=>{input.value=label(r);panel.hidden=true;});
      panel.append(option);
    });
    shown+=batch.length;
  };
  const refresh=()=>{
    const q=input.value.trim().toLocaleLowerCase(lang==='tr'?'tr-TR':'en-US');
    matches=q?rows.filter(r=>label(r).toLocaleLowerCase(lang==='tr'?'tr-TR':'en-US').includes(q)||r.ticker.toLocaleLowerCase().includes(q)):rows;
    shown=0;panel.replaceChildren();
    const note=document.createElement('div');
    note.textContent=matches.length+' şirket bulundu · aramak için yazmaya devam edin';
    note.style.cssText='padding:7px 10px;color:var(--muted);font-size:11px;border-bottom:1px solid var(--line)';
    panel.append(note);appendMore();panel.hidden=false;
    if(!matches.length){const empty=document.createElement('div');empty.textContent='Eşleşen şirket bulunamadı.';empty.style.padding='12px';panel.append(empty);}
  };
  input.addEventListener('focus',refresh);
  input.addEventListener('input',refresh);
  panel.addEventListener('scroll',()=>{if(panel.scrollTop+panel.clientHeight>=panel.scrollHeight-24&&shown<matches.length)appendMore();});
  document.addEventListener('pointerdown',e=>{if(!host.contains(e.target))panel.hidden=true;});
}
async function init(){if(loadInProgress||!authUser)return;loadInProgress=true;const epoch=authEpoch;$('#status').textContent=t('loading');try{
  if(!sb)throw new Error('SUPABASE_CLIENT_UNAVAILABLE');
  let catalog;
  try{
    const response=await fetch(new URL('data.json',location.href),{cache:'default'});
    if(!response.ok)throw new Error('PUBLIC_CATALOG_HTTP_'+response.status);
    catalog=await response.json();
  }catch(publicError){
    console.warn('Public SEC catalog unavailable; trying private catalog:',publicError);
    const {data,error}=await sb.storage.from(BUCKET).download('data.json');
    if(error)throw error;if(!data)throw new Error('EMPTY_CATALOG_DOWNLOAD');
    catalog=JSON.parse(await data.text());
  }
  if(epoch!==authEpoch||!authUser)return;
  if(!Array.isArray(catalog.rows))throw new Error('INVALID_CATALOG_FORMAT');
  rows=catalog.rows.filter(r=>r.historyAvailable&&r.historyKey);
  $('#companies').innerHTML='';
  if(!rows.length)throw new Error('NO_HISTORY_COMPANIES_IN_CATALOG');
  setupCompanyPicker();
  $('#status').textContent=t('loaded');
}catch(e){if(epoch===authEpoch&&authUser){console.error('SEC history catalog load failed:',e);const detail=e?.statusCode||e?.status||e?.name||e?.message||'unknown';$('#status').textContent=t('error')+' ('+String(detail).slice(0,90)+')'}}finally{loadInProgress=false}}
async function addCompany(){const q=$('#company').value.trim().toLowerCase();const r=rows.find(x=>label(x).toLowerCase()===q||x.ticker.toLowerCase()===q||x.name.toLowerCase()===q||(q==='google'&&x.ticker==='GOOGL')||(q==='alphabet'&&x.ticker==='GOOGL'));if(!r){$('#status').textContent=t('missing');return}if(selected.some(x=>x.historyKey===r.historyKey))return;if(selected.length>=4){$('#status').textContent=t('limit');return}try{if(!historyCache[r.historyKey]){const {data,error}=await sb.storage.from(BUCKET).download('history/'+r.historyKey+'.json');if(error)throw error;historyCache[r.historyKey]=JSON.parse(await data.text())}if(!(historyCache[r.historyKey].periods||[]).length)throw Error('empty');selected.push(r);$('#company').value='';render()}catch(e){console.error('SEC company history load failed:',e);$('#status').textContent=t('missing')}}
function fmt(v,metric){if(v==null||!Number.isFinite(v))return '—';if($('#indexed').checked)return Number(v).toLocaleString(lang==='tr'?'tr-TR':'en-US',{maximumFractionDigits:1})+(lang==='tr'?' endeks':' index');if(metric.endsWith('margin'))return (v*100).toLocaleString(lang==='tr'?'tr-TR':'en-US',{maximumFractionDigits:1})+'%';let a=Math.abs(v),s=v<0?'-':'';let unit=a>=1e12?'T':a>=1e9?'B':a>=1e6?'M':'';return s+'$'+(unit?(a/(unit==='T'?1e12:unit==='B'?1e9:1e6)).toLocaleString(lang==='tr'?'tr-TR':'en-US',{maximumFractionDigits:2})+' '+unit:a.toLocaleString(lang==='tr'?'tr-TR':'en-US',{maximumFractionDigits:0}))}
function series(){const metric=$('#metric').value,cut=(new Date().getFullYear()-Number($('#years').value));return selected.map((r,i)=>{const p=(historyCache[r.historyKey].periods||[]).filter(x=>x.fiscal_year>=cut&&x[metric]!=null).sort((a,b)=>a.fiscal_year-b.fiscal_year);let base=p[0]?.[metric];return {r,i,p:p.map(x=>({year:x.fiscal_year,value:$('#indexed').checked?(base!=null&&base!==0?x[metric]/base*100:null):x[metric]}))}})}
function render(){const metric=$('#metric').value;const data=series(),allYears=[...new Set(data.flatMap(s=>s.p.map(p=>p.year)))].sort((a,b)=>a-b);$('#selected').innerHTML=selected.map(r=>'<span class="chip">'+label(r)+' <button data-remove="'+r.historyKey+'" aria-label="'+t('remove')+'">×</button></span>').join('');$('#selected').querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{selected=selected.filter(r=>r.historyKey!==b.dataset.remove);render()});$('#status').textContent=selected.length?t('loaded'):t('empty');$('#legend').innerHTML=data.map(s=>'<span><i class="dot" style="background:'+colors[s.i]+'"></i>'+label(s.r)+'</span>').join('');
const vals=data.flatMap(s=>s.p.map(p=>p.value)).filter(Number.isFinite);if(!vals.length){$('#chart').innerHTML='<p class="muted">'+t('empty')+'</p>';$('#thead').innerHTML='';$('#tbody').innerHTML='';return}
const min=Math.min(0,...vals),max=Math.max(...vals),w=900,h=320,left=65,right=20,top=20,bottom=45,span=max-min||1,x=i=>left+i*(w-left-right)/Math.max(1,allYears.length-1),y=v=>top+(max-v)*(h-top-bottom)/span;
let svg='<svg viewBox="0 0 '+w+' '+h+'" role="img" aria-label="'+t('chart')+'">';for(let k=0;k<5;k++){let v=min+(max-min)*k/4,yy=y(v);svg+='<line x1="'+left+'" x2="'+(w-right)+'" y1="'+yy+'" y2="'+yy+'" stroke="currentColor" opacity=".14"/><text x="'+(left-8)+'" y="'+(yy+4)+'" text-anchor="end" font-size="11" fill="currentColor">'+(Math.abs(v)>=1e9?(v/1e9).toFixed(1)+'B':Math.round(v))+'</text>'}allYears.forEach((yr,i)=>{svg+='<text x="'+x(i)+'" y="'+(h-15)+'" text-anchor="middle" font-size="11" fill="currentColor">'+yr+'</text>'});const currentMetric=$('#metric').value;const metricLabel=$('#metric').selectedOptions[0]?.textContent||currentMetric;const esc=v=>String(v).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));data.forEach(s=>{let pts=s.p.map(p=>[x(allYears.indexOf(p.year)),y(p.value),p]);if(pts.length>1)svg+='<polyline fill="none" stroke="'+colors[s.i]+'" stroke-width="3" points="'+pts.map(p=>p.slice(0,2).join(',')).join(' ')+'"/>';pts.forEach(([px,py,p])=>{const shown=$('#indexed').checked?p.value.toLocaleString(lang==='tr'?'tr-TR':'en-US',{maximumFractionDigits:1})+(lang==='tr'?' (endeks)':' (index)'):fmt(p.value,metric);const tip=esc(label(s.r)+' · '+p.year+' · '+metricLabel+' · '+shown);svg+='<circle cx="'+px+'" cy="'+py+'" r="11" fill="'+colors[s.i]+'" stroke="var(--card)" stroke-width="2" tabindex="0" data-tip="'+tip+'" style="cursor:help"></circle>'})});svg+='</svg>';$('#chart').innerHTML=svg;
const head=[t('year'),...selected.map(label)];$('#thead').innerHTML='<tr>'+head.map(v=>'<th>'+v+'</th>').join('')+'</tr>';$('#tbody').innerHTML=allYears.slice().reverse().map(yr=>'<tr><td>'+yr+'</td>'+data.map(s=>{const p=s.p.find(x=>x.year===yr);return '<td>'+fmt(p?.value,metric)+'</td>'}).join('')+'</tr>').join('')}

function lockFinancialHistory(){
  authEpoch++;
  authUser=null;
  rows=[];
  selected=[];
  historyCache={};
  loadInProgress=false;
  $('#companies').innerHTML='';
  $('#company').value='';
  $('#selected').innerHTML='';
  $('#legend').innerHTML='';
  $('#chart').innerHTML='';
  $('#thead').innerHTML='';
  $('#tbody').innerHTML='';
  $('#status').textContent='';
  hideChartTip();
  $('#authPanel').hidden=false;
  $('#appContent').hidden=true;
  $('#logout').hidden=true;
  $('#memberLabel').textContent='';
}

function showAuth(user){
  if(!user || !user.email_confirmed_at){
    if(authUser || !$('#authPanel').hidden || !$('#appContent').hidden) lockFinancialHistory();
    if(user && !user.email_confirmed_at) $('#authMessage').textContent=t('verify');
    return;
  }

  // Supabase, sign-in işlemi sırasında hem onAuthStateChange hem de
  // signInWithPassword sonucu üzerinden aynı kullanıcıyı bildirebilir.
  // Aynı oturum tekrar bildirildiğinde authEpoch artırılmaz; aksi halde
  // devam eden özel katalog indirmesi geçersizleşip yeniden başlatılamaz.
  const sameUser = authUser?.id === user.id;
  authUser=user;
  $('#authPanel').hidden=true;
  $('#appContent').hidden=false;
  $('#logout').hidden=false;
  $('#memberLabel').textContent=authUser.email||'Member';
  if(!sameUser) {
    authEpoch++;
    loadInProgress=false;
    init();
  }
}

function bindPage(){
  getSiteSettings().then(settings=>{ $('#googleLogin').hidden=!settings.google_login_enabled; });
  $('#googleLogin').addEventListener('click',async()=>{
    const btn=$('#googleLogin');btn.disabled=true;$('#authMessage').textContent='Google hesabına yönlendiriliyorsun…';
    try{
      const {error}=await sb.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.href,queryParams:{access_type:'offline',prompt:'select_account'}}});
      if(error)throw error;
    }catch(err){$('#authMessage').textContent=t('genericLoginError')+' '+(err?.message||'');console.warn('Google OAuth failed:',err);btn.disabled=false;}
  });
  $('#forgotPassword').addEventListener('click',async()=>{
    const email=$('#secureEmail').value.trim();
    if(!email){$('#authMessage').textContent=t('fillBoth');$('#secureEmail').focus();return;}
    const btn=$('#forgotPassword');btn.disabled=true;$('#authMessage').textContent='Şifre yenileme bağlantısı gönderiliyor…';
    try{
      const {error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:new URL('reset-password.html',location.href).href});
      if(error)throw error;
      $('#authMessage').textContent='Şifre yenileme bağlantısı e-posta adresinize gönderildiyse gelen kutunuza ulaşacaktır.';
    }catch(err){$('#authMessage').textContent=t('genericLoginError')+' '+(err?.message||'');}
    finally{btn.disabled=false;}
  });
  $('#add').addEventListener('click',addCompany);
  $('#company').addEventListener('keydown',e=>{if(e.key==='Enter')addCompany()});
  $('#years').addEventListener('change',render);
  $('#metric').addEventListener('change',render);
  $('#indexed').addEventListener('change',render);
  $('#lang').addEventListener('change',e=>{lang=e.target.value;try{localStorage.setItem('finsozluk_lang',lang)}catch(e2){}const globalSelect=$('#siteLanguage');if(globalSelect)globalSelect.value=lang;applyLang()});
  $('#secureLogin').addEventListener('submit',async e=>{
    e.preventDefault();
    const btn=$('#loginButton');btn.disabled=true;$('#authMessage').textContent=t('working');
    try{
      const {data,error}=await sb.auth.signInWithPassword({email:$('#secureEmail').value.trim(),password:$('#securePassword').value});
      if(error)throw error;
      if(!(data.user?.email_confirmed_at||data.user?.confirmed_at)){await sb.auth.signOut({scope:'local'});throw Error('EMAIL_NOT_CONFIRMED');}
      showAuth(data.user);
    }catch(err){const m=String(err?.message||'');$('#authMessage').textContent=err.message==='EMAIL_NOT_CONFIRMED'?t('verify'):/invalid login credentials|invalid_credentials/i.test(m)?t('invalidLogin'):/email not confirmed/i.test(m)?t('verify'):/rate limit/i.test(m)?t('rateLimit'):t('genericLoginError')+' '+(m||t('loginError'));console.warn('Financial history sign-in failed:',err);}
    finally{btn.disabled=false;}
  });
  $('#registerButton').addEventListener('click',async()=>{
    const btn=$('#registerButton');
    if(!$('#secureEmail').value.trim()||!$('#securePassword').value){$('#authMessage').textContent=t('fillBoth');return;}
    if($('#securePassword').value.length<8){$('#authMessage').textContent=t('passwordLength');return;}
    btn.disabled=true;$('#authMessage').textContent=t('registering');
    try{
      const {data,error}=await sb.auth.signUp({email:$('#secureEmail').value.trim(),password:$('#securePassword').value,options:{emailRedirectTo:location.origin+location.pathname}});
      if(error)throw error;
      $('#authMessage').textContent=data.session?t('registered'):t('checkEmail');
    }catch(err){$('#authMessage').textContent=t('registerError');console.warn('Sign-up failed:',err);}
    finally{btn.disabled=false;}
  });
  $('#logout').addEventListener('click',async()=>{
    const btn=$('#logout');btn.disabled=true;lockFinancialHistory();
    try{await sharedSignOut();}
    catch(error){console.error('Sign out failed:',error);$('#authMessage').textContent=t('logoutError');}
    finally{btn.disabled=false;}
  });
  $('#lang').value=lang;applyLang();
}
mountChrome();
initI18n();
window.addEventListener('fsz:language',e=>{const next=e.detail?.lang;if(next&&next!==lang){lang=next;try{localStorage.setItem('finsozluk_lang',lang)}catch{}if($('#lang'))$('#lang').value=lang;applyLang();}});
mountToast();
mountDrawer();
initAuth();
await ready;
sb=getClient();
if(!sb){$('#authMessage').textContent=t('error');}
else{
  bindPage();
  // Üst menü ve bu sayfa aynı auth.js kullanıcı durumunu kullanır.
  // İkinci bir Supabase oturum dinleyicisi/getSession çağrısı açmak yerine
  // ortak oturum hazır olduktan sonra aynı kullanıcı durumuna abone ol.
  onUser(showAuth);
}
