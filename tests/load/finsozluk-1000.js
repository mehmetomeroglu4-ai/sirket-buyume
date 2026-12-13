import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter } from 'k6/metrics';

const statusCodes = new Counter('http_status_codes');
const base = (__ENV.BASE_URL || 'https://mehmetomeroglu4-ai.github.io/sirket-buyume').replace(/\/$/, '');
const pages = [
  '/index.html',
  '/sirketler/index.html',
  '/sozluk/index.html',
  '/piyasalar/index.html',
  '/topluluk/index.html',
  '/admin/index.html',
];

export const options = {
  stages: [
    { duration: '20s', target: 100 },
    { duration: '20s', target: 250 },
    { duration: '20s', target: 500 },
    { duration: '30s', target: 1000 },
    { duration: '30s', target: 1000 },
    { duration: '30s', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.02'],
    http_req_duration: ['p(95)<3000'],
  },
  summaryTrendStats: ['avg', 'min', 'med', 'p(90)', 'p(95)', 'p(99)', 'max'],
};

export default function () {
  const path = pages[(__VU - 1 + __ITER) % pages.length];
  const response = http.get(base + path, {
    tags: { page: path },
    timeout: '15s',
    redirects: 5,
  });
  statusCodes.add(1, { status: String(response.status), page: path });
  if (response.status < 200 || response.status >= 400) {
    console.error(`HTTP_DIAGNOSTIC status=${response.status} vu=${__VU} iteration=${__ITER} page=${path} body=${String(response.body || '').slice(0, 220).replace(/\\s+/g, ' ')}`);
  }
  check(response, {
    'HTTP status is successful': (r) => r.status >= 200 && r.status < 400,
    'response has content': (r) => r.body && r.body.length > 0,
  });
  sleep(5);
}
