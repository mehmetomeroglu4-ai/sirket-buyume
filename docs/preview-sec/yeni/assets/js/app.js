import { initAuth } from './core/auth.js';
import { mountChrome } from './components/chrome.js?v=20261212-7';
import { mountToast } from './components/toast.js';
import { mountDrawer } from './components/drawer.js';
import { initCompaniesPage } from './pages/companies.js';
import { initMarketsPage } from './pages/markets.js';
import { initGlossaryPage } from './pages/glossary.js?v=20261212-2';
import { initTermPage } from './pages/term.js';
import { initCommunityPage, initCommunityPreview } from './pages/community.js';
import { initPostPage } from './pages/post.js';
import { initProfilePage } from './pages/profile.js';
import { initModerationPage } from './pages/moderation.js';
import { initAdminPage } from './pages/admin.js?v=20261212-6';
import { initPublicBanners } from './components/banners.js?v=20261212-4';

const page = document.body.dataset.page;

initAuth();
mountChrome();
mountToast();
mountDrawer();
initPublicBanners();

const pages = {
  companies: initCompaniesPage,
  markets: initMarketsPage,
  glossary: initGlossaryPage,
  term: initTermPage,
  community: initCommunityPage,
  post: initPostPage,
  profile: initProfilePage,
  moderation: initModerationPage,
  admin: initAdminPage
};

if (pages[page]) pages[page]();
if (page === 'companies') initCommunityPreview();
