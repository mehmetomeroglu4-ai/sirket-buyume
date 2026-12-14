const KEY = 'finsozluk_cookie_consent_v1';
const VERSION = 1;
const DEFAULTS = Object.freeze({ necessary: true, analytics: false, advertising: false });

const COPY = {
  tr: {
    eyebrow: 'GİZLİLİK TERCİHLERİ',
    title: 'Çerez tercihlerinizi belirleyin',
    intro: 'FinSözlük, sitenin güvenli ve düzgün çalışması için zorunlu depolama teknolojilerini kullanır. İsteğe bağlı analitik ve reklam teknolojileri yalnızca izninizle etkinleştirilir.',
    necessary: 'Zorunlu',
    necessaryDesc: 'Oturum, güvenlik ve temel site işlevleri. Her zaman açık.',
    analytics: 'Analitik',
    analyticsDesc: 'Ziyaretleri ve site kullanımını ölçerek hizmeti geliştirmemize yardımcı olur.',
    advertising: 'Reklam',
    advertisingDesc: 'Reklam gösterimi, ölçümü ve varsa kişiselleştirme için kullanılır.',
    accept: 'Tümünü kabul et',
    reject: 'Yalnızca zorunlular',
    customize: 'Tercihleri düzenle',
    save: 'Seçimlerimi kaydet',
    back: 'Geri',
    close: 'Kapat',
    more: 'Çerez politikası',
    manage: 'Çerez tercihleri',
    note: 'Seçiminizi daha sonra sayfanın altındaki “Çerez tercihleri” bağlantısından değiştirebilirsiniz.'
  },
  en: {
    eyebrow: 'PRIVACY PREFERENCES',
    title: 'Choose your cookie preferences',
    intro: 'FinSözlük uses essential storage technologies to keep the site secure and working. Optional analytics and advertising technologies are enabled only with your permission.',
    necessary: 'Strictly necessary',
    necessaryDesc: 'Session, security and core site features. Always active.',
    analytics: 'Analytics',
    analyticsDesc: 'Helps us understand visits and improve the service.',
    advertising: 'Advertising',
    advertisingDesc: 'Used for ad delivery, measurement and, where applicable, personalization.',
    accept: 'Accept all',
    reject: 'Essential only',
    customize: 'Customize preferences',
    save: 'Save my choices',
    back: 'Back',
    close: 'Close',
    more: 'Cookie policy',
    manage: 'Cookie preferences',
    note: 'You can change your choice later using the “Cookie preferences” link at the bottom of the page.'
  }
};

function language() {
  const stored = (() => { try { return localStorage.getItem('finsozluk_lang'); } catch { return null; } })();
  return (stored || document.documentElement.lang || 'tr').toLowerCase().startsWith('en') ? 'en' : 'tr';
}

function readConsent() {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (!value || value.version !== VERSION || !value.categories || typeof value.categories.necessary !== 'boolean') return null;
    return { necessary: true, analytics: value.categories.analytics === true, advertising: value.categories.advertising === true };
  } catch { return null; }
}

function saveConsent(categories, method) {
  const record = {
    version: VERSION,
    categories: { necessary: true, analytics: categories.analytics === true, advertising: categories.advertising === true },
    method,
    savedAt: new Date().toISOString()
  };
  try { localStorage.setItem(KEY, JSON.stringify(record)); } catch {}
  window.dispatchEvent(new CustomEvent('finsozluk:consentchange', { detail: record }));
  return record.categories;
}

export function getCookieConsent() {
  return readConsent() || { ...DEFAULTS };
}

export function hasCookieConsent(category) {
  if (category === 'necessary') return true;
  return readConsent()?.[category] === true;
}

export function mountCookieConsent() {
  if (document.getElementById('fs-cookie-root')) return;
  let consent = readConsent();
  let expanded = false;
  const t = () => COPY[language()];
  const root = document.createElement('div');
  root.id = 'fs-cookie-root';
  root.innerHTML = `
    <section class="fs-cookie-panel" role="dialog" aria-modal="true" aria-labelledby="fs-cookie-title" aria-describedby="fs-cookie-intro">
      <div class="fs-cookie-head"><span class="fs-cookie-eyebrow" data-copy="eyebrow"></span><button class="fs-cookie-x" type="button" aria-label="Close" data-action="close">×</button></div>
      <h2 id="fs-cookie-title" data-copy="title"></h2>
      <p id="fs-cookie-intro" class="fs-cookie-intro" data-copy="intro"></p>
      <div class="fs-cookie-options" hidden>
        <div class="fs-cookie-option"><div><b data-copy="necessary"></b><small data-copy="necessaryDesc"></small></div><input type="checkbox" checked disabled aria-label="Strictly necessary"></div>
        <label class="fs-cookie-option"><span><b data-copy="analytics"></b><small data-copy="analyticsDesc"></small></span><input id="fs-cookie-analytics" type="checkbox"></label>
        <label class="fs-cookie-option"><span><b data-copy="advertising"></b><small data-copy="advertisingDesc"></small></span><input id="fs-cookie-advertising" type="checkbox"></label>
      </div>
      <p class="fs-cookie-note" data-copy="note"></p>
      <div class="fs-cookie-actions">
        <button class="fs-cookie-btn fs-cookie-primary" type="button" data-action="accept" data-copy="accept"></button>
        <button class="fs-cookie-btn fs-cookie-secondary" type="button" data-action="reject" data-copy="reject"></button>
        <button class="fs-cookie-btn fs-cookie-text" type="button" data-action="customize" data-copy="customize"></button>
        <button class="fs-cookie-btn fs-cookie-primary" type="button" data-action="save" data-copy="save" hidden></button>
        <button class="fs-cookie-btn fs-cookie-text" type="button" data-action="back" data-copy="back" hidden></button>
      </div>
      <a class="fs-cookie-policy" href="cerez-politikasi.html" data-copy="more"></a>
    </section>`;
  const style = document.createElement('style');
  style.textContent = `
    #fs-cookie-root{position:fixed;inset:0;z-index:10050;display:flex;align-items:flex-end;justify-content:center;padding:18px;background:rgba(15,23,42,.42);font-family:Inter,system-ui,sans-serif}
    #fs-cookie-root[hidden]{display:none}
    .fs-cookie-panel{width:min(100%,650px);max-height:min(88vh,720px);overflow:auto;background:var(--surface,#fff);color:var(--text,var(--ink,#172033));border:1px solid var(--line,#dce2ea);border-radius:18px;box-shadow:0 22px 70px rgba(0,0,0,.24);padding:24px}
    .fs-cookie-head{display:flex;justify-content:space-between;align-items:center;gap:12px}
    .fs-cookie-eyebrow{font-size:10px;font-weight:800;letter-spacing:.12em;color:var(--brand,#2563eb)}
    .fs-cookie-x{border:0;background:transparent;color:var(--muted,#64748b);font-size:25px;line-height:1;cursor:pointer;padding:3px 7px}
    .fs-cookie-panel h2{font-size:21px;line-height:1.25;margin:10px 0 8px}
    .fs-cookie-intro{font-size:13px;line-height:1.65;color:var(--muted,#64748b);margin:0 0 16px}
    .fs-cookie-options{display:grid;gap:8px;margin:14px 0}
    .fs-cookie-options[hidden]{display:none}
    .fs-cookie-option{display:flex;align-items:center;justify-content:space-between;gap:18px;padding:12px;border:1px solid var(--line,#dce2ea);border-radius:11px}
    .fs-cookie-option span,.fs-cookie-option div{display:grid;gap:4px}
    .fs-cookie-option b{font-size:13px}
    .fs-cookie-option small{font-size:11px;line-height:1.45;color:var(--muted,#64748b)}
    .fs-cookie-option input{width:19px;height:19px;flex:0 0 auto;accent-color:var(--brand,#2563eb)}
    .fs-cookie-note{font-size:10px;line-height:1.5;color:var(--muted,#64748b);margin:12px 0}
    .fs-cookie-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}
    .fs-cookie-btn{min-height:42px;padding:10px 14px;border-radius:10px;font:700 12px Inter,system-ui,sans-serif;cursor:pointer}
    .fs-cookie-primary{border:1px solid var(--brand,#2563eb);background:var(--brand,#2563eb);color:white}
    .fs-cookie-secondary{border:1px solid var(--line,#dce2ea);background:var(--surface-2,#f5f7fa);color:var(--text,var(--ink,#172033))}
    .fs-cookie-text{border:1px solid transparent;background:transparent;color:var(--brand,#2563eb)}
    .fs-cookie-policy{display:inline-block;margin-top:12px;font-size:11px;color:var(--brand,#2563eb);text-underline-offset:3px}
    #fs-cookie-preferences{border:0;background:transparent;color:var(--muted,#64748b);font:600 11px Inter,system-ui,sans-serif;text-decoration:underline;text-underline-offset:3px;cursor:pointer;padding:8px 0;margin:0 0 12px}
    @media(max-width:560px){#fs-cookie-root{padding:0;align-items:flex-end}.fs-cookie-panel{border-radius:18px 18px 0 0;padding:20px 16px max(18px,env(safe-area-inset-bottom));max-height:90vh}.fs-cookie-panel h2{font-size:19px}.fs-cookie-actions{display:grid;grid-template-columns:1fr 1fr}.fs-cookie-primary{grid-column:1/-1}.fs-cookie-text{grid-column:1/-1}}
  `;
  document.head.appendChild(style);
  document.body.appendChild(root);

  const $ = selector => root.querySelector(selector);
  const setLanguage = () => {
    const copy = t();
    root.querySelectorAll('[data-copy]').forEach(el => {
      const key = el.dataset.copy;
      if (copy[key]) el.textContent = copy[key];
    });
    $('.fs-cookie-x').setAttribute('aria-label', copy.close);
    root.querySelector('#fs-cookie-analytics').setAttribute('aria-label', copy.analytics);
    root.querySelector('#fs-cookie-advertising').setAttribute('aria-label', copy.advertising);
    const manage = document.getElementById('fs-cookie-preferences');
    if (manage) manage.textContent = copy.manage;
  };
  const open = (showChoices = false) => {
    expanded = showChoices;
    root.hidden = false;
    $('.fs-cookie-options').hidden = !expanded;
    $('[data-action="accept"]').hidden = expanded;
    $('[data-action="reject"]').hidden = expanded;
    $('[data-action="customize"]').hidden = expanded;
    $('[data-action="save"]').hidden = !expanded;
    $('[data-action="back"]').hidden = !expanded;
    const current = readConsent();
    $('#fs-cookie-analytics').checked = current?.analytics === true;
    $('#fs-cookie-advertising').checked = current?.advertising === true;
    setLanguage();
    $('[data-action="accept"]').focus();
  };
  const close = () => { root.hidden = true; };
  const finish = (categories, method) => {
    consent = saveConsent(categories, method);
    close();
  };

  root.addEventListener('click', event => {
    const action = event.target.closest('[data-action]')?.dataset.action;
    if (!action) return;
    if (action === 'accept') finish({ analytics: true, advertising: true }, 'accept_all');
    if (action === 'reject') finish({ analytics: false, advertising: false }, 'essential_only');
    if (action === 'customize') open(true);
    if (action === 'save') finish({ analytics: $('#fs-cookie-analytics').checked, advertising: $('#fs-cookie-advertising').checked }, 'custom');
    if (action === 'back') open(false);
    if (action === 'close' && consent) close();
  });
  root.addEventListener('keydown', event => { if (event.key === 'Escape' && consent) close(); });
  const manage = document.createElement('button');
  manage.id = 'fs-cookie-preferences';
  manage.type = 'button';
  manage.addEventListener('click', () => open(true));
  const footer = document.querySelector('[data-site-footer] .foot');
  if (footer) footer.appendChild(manage);
  else document.body.appendChild(manage);
  setLanguage();
  if (!consent) open(false);
  else close();
  window.addEventListener('finsozluk:languagechange', setLanguage);
}
