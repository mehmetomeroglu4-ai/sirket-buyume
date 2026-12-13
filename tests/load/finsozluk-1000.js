import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter, Rate } from 'k6/metrics';

const statusCodes = new Counter('supabase_http_status');
const rlsLeaks = new Rate('anonymous_rls_leak');
const base = (__ENV.SUPABASE_URL || 'https://hqiiirazqmqvromdahre.supabase.co').replace(/\/$/, '');
const key = __ENV.SUPABASE_ANON_KEY || 'sb_publishable_XqaKBaUFDSk3kxHG3pT6Yw_QzXu6_4M';
const headers = { apikey: key, Authorization: `Bearer ${key}`, Accept: 'application/json' };
const privateTables = ['topics', 'comments', 'favorites', 'likes', 'community_profiles', 'community_follows', 'community_reports', 'community_notifications'];

export const options = {
  stages: [
    { duration: '20s', target: 50 },
    { duration: '20s', target: 100 },
    { duration: '30s', target: 250 },
    { duration: '40s', target: 250 },
    { duration: '30s', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<1500'],
    anonymous_rls_leak: ['rate==0'],
  },
  summaryTrendStats: ['avg', 'min', 'med', 'p(90)', 'p(95)', 'p(99)', 'max'],
};

export default function () {
  const health = http.get(base + '/auth/v1/health', { headers, tags: { endpoint: 'auth_health' }, timeout: '10s' });
  statusCodes.add(1, { status: String(health.status), endpoint: 'auth_health' });
  check(health, { 'Auth health returns 2xx': r => r.status >= 200 && r.status < 300 });
  if (health.status < 200 || health.status >= 300) {
    console.error(`AUTH_HEALTH_DIAGNOSTIC status=${health.status} body=${String(health.body || '').slice(0, 180)}`);
  }

  const table = privateTables[(__VU + __ITER - 1) % privateTables.length];
  const response = http.get(`${base}/rest/v1/${table}?select=*&limit=1`, {
    headers,
    tags: { endpoint: 'anonymous_rls', table },
    timeout: '10s',
  });
  statusCodes.add(1, { status: String(response.status), endpoint: 'anonymous_rls', table });
  let empty = false;
  try { empty = response.status === 200 && Array.isArray(JSON.parse(response.body)) && JSON.parse(response.body).length === 0; } catch (_) {}
  rlsLeaks.add(!empty);
  check(response, {
    'RLS endpoint returns 2xx': r => r.status >= 200 && r.status < 300,
    'Anonymous user cannot read member data': () => empty,
  });
  if (!empty) {
    console.error(`ANON_RLS_DIAGNOSTIC table=${table} status=${response.status} body=${String(response.body || '').slice(0, 180)}`);
  }
  sleep(5);
}
