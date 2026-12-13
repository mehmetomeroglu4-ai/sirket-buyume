import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter, Rate } from 'k6/metrics';

const statusCodes = new Counter('supabase_http_status');
const anonymousDataLeak = new Rate('anonymous_private_data_leak');
const base = (__ENV.SUPABASE_URL || 'https://hqiiirazqmqvromdahre.supabase.co').replace(/\/$/, '');
const key = __ENV.SUPABASE_ANON_KEY;
const headers = {
  apikey: key,
  Authorization: `Bearer ${key}`,
  Accept: 'application/json',
};

// These tables contain user-specific/private data. An anonymous request is
// secure when it is denied (401/403) OR receives an empty array under RLS.
const privateTables = [
  'favorites',
  'community_follows',
  'community_reports',
  'community_notifications',
];

// A 401/403 is an expected access-control outcome for these private tables.
// Do not let k6 count those expected denials as failed HTTP requests.
const expectedPrivateResponse = http.expectedStatuses(200, 401, 403);

export const options = {
  stages: [
    { duration: '20s', target: 25 },
    { duration: '20s', target: 50 },
    { duration: '25s', target: 100 },
    { duration: '25s', target: 150 },
    { duration: '25s', target: 200 },
    { duration: '60s', target: 250 },
    { duration: '20s', target: 0 },
  ],
  thresholds: {
    'http_req_failed{endpoint:auth_health}': ['rate<0.02'],
    'http_req_duration{endpoint:auth_health}': ['p(95)<3000'],
    'http_req_failed{endpoint:anonymous_private}': ['rate<0.01'],
    anonymous_private_data_leak: ['rate==0'],
  },
  summaryTrendStats: ['avg', 'min', 'med', 'p(90)', 'p(95)', 'p(99)', 'max'],
};

export default function () {
  const health = http.get(base + '/auth/v1/health', {
    headers,
    tags: { endpoint: 'auth_health' },
    timeout: '10s',
  });
  statusCodes.add(1, { status: String(health.status), endpoint: 'auth_health' });
  check(health, { 'Auth health returns 2xx': r => r.status >= 200 && r.status < 300 });
  if (health.status < 200 || health.status >= 300) {
    console.error(`AUTH_HEALTH_DIAGNOSTIC status=${health.status} error=${health.error || 'none'} body=${String(health.body || '').slice(0, 180)}`);
  }

  const table = privateTables[(__VU + __ITER - 1) % privateTables.length];
  const response = http.get(`${base}/rest/v1/${table}?select=*&limit=1`, {
    headers,
    tags: { endpoint: 'anonymous_private', table },
    timeout: '10s',
    responseCallback: expectedPrivateResponse,
  });
  statusCodes.add(1, { status: String(response.status), endpoint: 'anonymous_private', table });

  let denied = response.status === 401 || response.status === 403;
  let empty = false;
  if (response.status === 200) {
    try {
      const body = JSON.parse(response.body);
      empty = Array.isArray(body) && body.length === 0;
    } catch (_) {
      empty = false;
    }
  }

  const secure = denied || empty;
  anonymousDataLeak.add(!secure);
  check(response, {
    'Private table denies anonymous read or returns no rows': () => secure,
    'Unexpected server response is absent': r => r.status === 200 || r.status === 401 || r.status === 403,
  });

  if (!secure) {
    console.error(`ANON_PRIVATE_DIAGNOSTIC table=${table} status=${response.status} body=${String(response.body || '').slice(0, 180)}`);
  }
  sleep(5);
}
