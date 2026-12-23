import { initAuth, ready, getUser } from './core/auth.js?v=20261214-authready2';
import { mountChrome } from './components/chrome.js?v=20261223-fixedincome1';
import { mountToast } from './components/toast.js';
import { mountDrawer } from './components/drawer.js?v=20261214-dailyterm2';
import { mountDailyTerm } from './components/daily-term.js?v=20261214-dailyterm2';
import { getSiteSettings } from './core/site-settings.js?v=20261214-bannerfix1';
import { initI18n } from './core/i18n.js?v=20261214-mobilelang1';
import { mountCookieConsent } from './components/cookie-consent.js?v=20261214-consent1';

const page = document.body.dataset.page;

initAuth();
mountChrome();
const i18n = initI18n();
mountCookieConsent();
mountToast();
mountDrawer();

// Public content must not wait for Supabase/CDN authentication to finish.
if (page === 'companies') {
  mountDailyTerm();
  import('./components/home-company-news.js?v=20261223-homecarousel3')
    .then(({ mountHomeCompanyNews }) => mountHomeCompanyNews())
    .catch(error => console.warn('Ana sayfa haber vitrini başlatılamadı:', error));
}

const pageLoaders = {
  companies: async () => (await import('./pages/companies.js?v=20261223-companynews1')).initCompaniesPage(),
  company: async () => (await import('./pages/company-detail.js?v=20261223-companynews4')).initCompanyDetailPage(),
  markets: async () => (await import('./pages/markets.js')).initMarketsPage(),
  glossary: async () => (await import('./pages/glossary.js?v=20261214-authunify3')).initGlossaryPage(),
  term: async () => (await import('./pages/term.js')).initTermPage(),
  community: async () => (await import('./pages/community.js?v=20261223-portfoliofeed1')).initCommunityPage(),
  post: async () => (await import('./pages/post.js?v=20261223-pubdate1')).initPostPage(),
  profile: async () => (await import('./pages/profile.js?v=20261223-pricecheck1')).initProfilePage(),
  moderation: async () => (await import('./pages/moderation.js?v=20261214-authunify2')).initModerationPage(),
  admin: async () => (await import('./pages/admin.js?v=20261214-authready2')).initAdminPage()
};

async function mountPage() {
  try {
    if (pageLoaders[page]) await pageLoaders[page]();
    if (page === 'companies') {
      const community = await import('./pages/community.js?v=20261223-pubdate1');
      community.initCommunityPreview();
    }
  } catch (error) {
    console.error('Sayfa modülü başlatılamadı:', error);
    const profileRoot = document.getElementById('profileRoot');
    if (profileRoot) {
      profileRoot.innerHTML = '<div class="feed-empty"><b>Profil sayfası başlatılamadı.</b><p>Sayfa dosyası veya bağlantı yüklenirken hata oluştu. Lütfen yeniden deneyin.</p><button class="btn primary" type="button" onclick="location.reload()">Sayfayı yenile</button></div>';
    }
    const status = document.getElementById('status');
    if (status) status.textContent = 'Sayfa verileri yüklenemedi. Lütfen sayfayı yenileyin.';
  }
}

async function startServices() {
  try {
    await ready;
    // Banner başlatmayı genel site ayarları/maintenance kontrolünden ayır.
    // Böylece ayarlar servisi gecikse bile reklam alanları yüklenebilir.
    const { initPublicBanners } = await import('./components/banners.js?v=20261214-bannerfix2');
    await initPublicBanners();
    const settings = await getSiteSettings();
    try {
      if (!localStorage.getItem('finsozluk_lang') && settings.default_language === 'en') i18n.setLanguage('en');
    } catch {}
    const user = getUser();
    const privileged = ['admin', 'super_admin'].includes(user?.app_metadata?.role);
    if (settings.maintenance_mode && !privileged) {
      document.body.innerHTML = `<main style="min-height:100vh;display:grid;place-items:center;padding:24px;background:var(--bg,#f5f7fb);color:var(--text,#182230)"><section style="max-width:620px;text-align:center;background:var(--panel,#fff);padding:40px;border:1px solid var(--line,#e5e7eb);border-radius:20px"><h1 style="margin:0 0 12px">${String(settings.site_name || 'FinSözlük').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}</h1><p style="font-size:18px;line-height:1.7">${String(settings.maintenance_message || '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}</p></section></main>`;
      return;
    }
  } catch (error) {
    // Public pages remain usable even if optional settings or banners fail.
    console.warn('İsteğe bağlı site servisleri başlatılamadı:', error);
  }
}

mountPage();
startServices();
