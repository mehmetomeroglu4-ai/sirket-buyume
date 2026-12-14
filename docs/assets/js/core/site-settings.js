import { getClient, ready } from './auth.js?v=20261214-authready2';

export const SITE_SETTING_DEFAULTS = Object.freeze({
  site_name: 'FinSözlük',
  site_tagline: 'Finans dünyasının bilgi ve paylaşım platformu',
  contact_email: 'mehmetomeroglu4@gmail.com',
  maintenance_mode: false,
  maintenance_message: 'Sitemiz kısa süreli bakım çalışması nedeniyle geçici olarak hizmet veremiyor.',
  community_posting_enabled: true,
  community_comments_enabled: true,
  member_registration_enabled: true,
  google_login_enabled: true,
  announcements_enabled: true,
  banner_ads_enabled: true,
  public_glossary_enabled: true,
  member_only_community: true,
  default_theme: 'light',
  default_language: 'tr'
});

let cached = null;
let pending = null;

export async function getSiteSettings({ refresh = false } = {}) {
  if (cached && !refresh) return cached;
  if (pending && !refresh) return pending;
  pending = (async () => {
    await ready;
    const values = { ...SITE_SETTING_DEFAULTS };
    const client = getClient();
    if (!client) { cached = values; return values; }
    const { data, error } = await client.rpc('get_public_site_settings');
    if (error) {
      console.warn('Site ayarları alınamadı; varsayılanlar kullanılacak:', error.message);
      cached = values;
      return values;
    }
    for (const row of data || []) {
      if (!(row.key in values)) continue;
      if (row.key === 'member_only_community') { values.member_only_community = true; continue; }
      const fallback = values[row.key];
      if (typeof fallback === 'boolean') values[row.key] = row.value === true || row.value === 'true';
      else values[row.key] = row.value ?? fallback;
    }
    cached = values;
    return values;
  })();
  try { return await pending; }
  finally { pending = null; }
}

export function clearSiteSettingsCache() {
  cached = null;
}
