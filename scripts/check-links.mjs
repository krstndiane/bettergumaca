// Tests external links in data/*.json and writes reports/link-report.json.
// Needs internet access. It does NOT edit data files: a volunteer reads the report,
// confirms by hand, then updates link_status/notes with an editorial-trail entry.
// Usage: node scripts/check-links.mjs [--only documents]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : null;
const files = ['offices', 'services', 'documents', 'ordinances'].filter((f) => !only || f === only);
const jobs = [];
for (const f of files) {
  for (const r of JSON.parse(fs.readFileSync(path.join(ROOT, 'data', f + '.json'), 'utf8'))) {
    for (const k of ['official_page', 'url', 'charter_url']) if (r[k]) jobs.push({ file: f, id: r.id, field: k, url: r[k] });
  }
}
const UA = 'BetterGumacaLinkCheck/1.0 (community civic project; polite, low rate)';
async function check(job) {
  const started = Date.now();
  for (const method of ['HEAD', 'GET']) {
    try {
      const res = await fetch(job.url, { method, redirect: 'follow', headers: { 'user-agent': UA }, signal: AbortSignal.timeout(20000) });
      if (res.ok || method === 'GET') return { ...job, http: res.status, final_url: res.url, redirected: res.url !== job.url, ms: Date.now() - started, ok: res.ok };
    } catch (e) {
      if (method === 'GET') return { ...job, http: null, ok: false, error: String(e.cause?.code || e.message) };
    }
  }
}
const out = [];
const queue = [...jobs];
await Promise.all(Array.from({ length: 4 }, async () => { while (queue.length) { const j = queue.shift(); out.push(await check(j)); process.stdout.write('.'); } }));
fs.mkdirSync(path.join(ROOT, 'reports'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'reports/link-report.json'), JSON.stringify({ checked: new Date().toISOString(), results: out }, null, 2));
const bad = out.filter((r) => !r.ok);
console.log(`\n${out.length} links checked, ${bad.length} not OK. See reports/link-report.json`);
bad.forEach((b) => console.log(`  ${b.id} ${b.field}: ${b.http ?? b.error} ${b.url}`));
console.log('Note: Facebook and some sites block automated checks. Open those by hand before marking them broken.');
