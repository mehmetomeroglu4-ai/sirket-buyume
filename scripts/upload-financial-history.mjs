#!/usr/bin/env node
/**
 * Uploads docs/preview-sec/data.json and history/*.json to a PRIVATE Supabase bucket.
 * Run from the repository root. Never commit or share the service-role key.
 *
 * SUPABASE_URL="https://YOUR_PROJECT.supabase.co" \
 * SUPABASE_SERVICE_ROLE_KEY="YOUR_SERVICE_ROLE_KEY" \
 * node scripts/upload-financial-history.mjs
 */
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const base = path.resolve('docs/preview-sec');
const url = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
const key = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const bucket = 'financial-history-private';
if (!url.startsWith('https://') || !key) {
  console.error('SUPABASE_URL ve SUPABASE_SERVICE_ROLE_KEY ortam değişkenleri gerekli.');
  process.exit(1);
}
const jobs = [{ local: path.join(base, 'data.json'), remote: 'data.json' }];
for (const name of await readdir(path.join(base, 'history'))) {
  if (name.endsWith('.json')) jobs.push({ local: path.join(base, 'history', name), remote: 'history/' + name });
}
let next = 0, done = 0, failed = [];
async function upload(job) {
  const body = await readFile(job.local);
  const endpoint = url + '/storage/v1/object/' + bucket + '/' + job.remote.split('/').map(encodeURIComponent).join('/');
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json', 'x-upsert': 'true' },
        body
      });
      if (res.ok) { done++; if (done % 100 === 0 || done === jobs.length) console.log(done + '/' + jobs.length); return; }
      const msg = await res.text();
      if (res.status < 500 && res.status !== 429) throw new Error(res.status + ' ' + msg);
      if (attempt === 4) throw new Error(res.status + ' ' + msg);
    } catch (e) {
      if (attempt === 4) throw e;
      await new Promise(r => setTimeout(r, attempt * 1200));
    }
  }
}
async function worker() {
  while (true) {
    const i = next++;
    if (i >= jobs.length) return;
    try { await upload(jobs[i]); }
    catch (e) { failed.push({ file: jobs[i].remote, error: String(e) }); console.error('FAILED', jobs[i].remote, String(e)); }
  }
}
console.log('Yüklenecek dosya:', jobs.length, 'Toplam katalog + geçmiş.');
await Promise.all(Array.from({ length: 8 }, worker));
console.log('Başarılı:', done, 'Hatalı:', failed.length);
if (failed.length) process.exit(2);
console.log('Yükleme tamamlandı. Özel bucket içeriği doğrulanabilir.');
