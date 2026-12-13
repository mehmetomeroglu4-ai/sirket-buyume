import http from 'k6/http';
import { check, sleep } from 'k6';
import { Trend, Rate } from 'k6/metrics';

const pageLatency = new Trend('preview_page_latency');
const pageFailures = new Rate('preview_page_failures');
const base = __ENV.BASE_URL || 'https://mehmetomeroglu4-ai.github.io/sirket-buyume/preview-sec/yeni';
const paths = ['/', '/sirket/aapl/', '/sirket/msft/', '/sirketler/'];

export const options = {
  stages: [
    { duration: '30s', target: 10 },
    { duration: '30s', target: 25 },
    { duration: '30s', target: 50 },
    { duration: '30s', target: 100 },
    { duration: '30s', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<1500'],
    preview_page_failures: ['rate<0.01'],
    preview_page_latency: ['p(95)<1500'],
  },
  noConnectionReuse: false,
};

export default function () {
  const path = paths[(__VU + __ITER) % paths.length];
  const response = http.get(base + path, { tags: { page: path } });
  pageLatency.add(response.timings.duration);
  const ok = check(response, {
    'HTTP 200': (r) => r.status === 200,
    'HTML response': (r) => (r.headers['Content-Type'] || '').includes('text/html'),
  });
  pageFailures.add(!ok);
  sleep(1);
}
