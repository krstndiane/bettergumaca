// Data checks for Better Gumaca. Exits 1 on errors; warns about things to look at.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, 'data', f), 'utf8'));
const errors = [], warnings = [];
const err = (m) => errors.push(m);
const warn = (m) => warnings.push(m);

const STATUSES = ['verified', 'needs-review', 'outdated', 'not-found'];
const site = read('site.json');
const today = new Date();
const ids = new Set();
const BANNED = /lorem|ipsum|\bsample\b|placeholder|example\.com|\bmock\b|\bdummy\b|\bTBD\b|\bTODO\b/i;
const validDate = (value) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value + 'T00:00:00Z').toISOString().slice(0, 10) === value;
const validHttpUrl = (value) => {
  if (typeof value !== 'string') return false;
  try { return ['http:', 'https:'].includes(new URL(value).protocol); } catch { return false; }
};

function phone(n, where) {
  const d = n.replace(/\D/g, '');
  const ok = /^09\d{9}$/.test(d) || /^639\d{9}$/.test(d) || /^042\d{7}$/.test(d);
  if (!ok) warn(`${where}: phone "${n}" is not a standard 11-digit mobile (09…), +63 mobile, or (042) landline. Confirm against the source.`);
}
function common(r, where, { needHistory = true, allowHttp = false } = {}) {
  if (!r.source_url || !(allowHttp ? validHttpUrl(r.source_url) : /^https:\/\//.test(r.source_url) && validHttpUrl(r.source_url))) {
    err(`${where}: source_url must be a valid ${allowHttp ? 'http(s)' : 'https'} URL`);
  }
  if (!r.source_label) err(`${where}: missing source_label`);
  if (!r.source_org) warn(`${where}: no source_org (which organisation published this)`);
  if (!validDate(r.retrieved)) err(`${where}: retrieved must be a real date in YYYY-MM-DD format`);
  else {
    const age = Math.floor((today - new Date(r.retrieved + 'T00:00:00Z')) / 86400000);
    if (age < 0) err(`${where}: retrieved date is in the future`);
    const kind = (r.id || '').split('-')[0];
    const limit = { hotline: site.review_cadence.hotlines, office: site.review_cadence.offices, svc: site.review_cadence.services, doc: site.review_cadence.documents, ts: site.review_cadence.transparency, official: site.review_cadence.officials, project: site.review_cadence.projects }[kind] || site.stale_after_days;
    if (age > limit) warn(`${where}: last checked ${age} days ago (cadence for this type is ${limit} days)`);
  }
  if (!STATUSES.includes(r.status)) err(`${where}: status must be one of ${STATUSES.join(', ')}`);
  if (r.status === 'needs-review' && !r.note) err(`${where}: a needs-review record must explain why in note`);
  if (r.status === 'not-found' && !r.note) err(`${where}: a not-found record must say what was looked for, in note`);
  if (needHistory) {
    if (!Array.isArray(r.history) || !r.history.length) err(`${where}: history (editorial trail) must have at least one entry`);
    else r.history.forEach((h, i) => { if (!h.date || !h.by || !h.change) err(`${where}: history[${i}] needs date, by and change`); });
  }
  const text = JSON.stringify(r).replace(/https?:\/\/\S+?"/g, '"');
  if (BANNED.test(text)) warn(`${where}: contains words that look like placeholder text`);
  for (const k of ['url', 'official_page', 'charter_url', 'listed_at', 'source_url']) {
    if (r[k] && !/^https?:\/\//.test(r[k])) err(`${where}: ${k} must be http(s)`);
    if (r[k] && r[k].startsWith('http://')) warn(`${where}: ${k} uses http, not https`);
  }
}

for (const f of ['offices', 'services', 'hotlines', 'documents', 'transparency', 'ordinances', 'officials', 'projects']) {
  const rows = read(f + '.json');
  if (!Array.isArray(rows)) { err(`${f}.json must be an array`); continue; }
  for (const r of rows) {
    const where = `${f}:${r.id || '(no id)'}`;
    if (!r.id) { err(`${where}: missing id`); continue; }
    if (ids.has(r.id)) err(`${where}: duplicate id`);
    ids.add(r.id);
    common(r, where, { allowHttp: f === 'officials' || f === 'projects' });
    if (f === 'offices') {
      (r.phones || []).forEach((n) => phone(n, where));
      (r.emails || []).forEach((e) => { if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(e)) err(`${where}: "${e}" is not a valid email`); });
      if (!r.official_page) err(`${where}: official_page is required`);
      if (!r.phones.length && !r.emails.length && !r.note) warn(`${where}: no contact details and no note explaining why`);
    }
    if (f === 'hotlines') {
      if (!r.numbers?.length) err(`${where}: at least one number is required`);
      r.numbers.forEach((n) => phone(n, where));
    }
    if (f === 'services') {
      if (!r.office_id) err(`${where}: office_id is required`);
      else if (!read('offices.json').some((o) => o.id === r.office_id)) err(`${where}: office_id "${r.office_id}" does not match any office`);
      if (r.fee && !/₱|Free|None|No fee/i.test(r.fee)) warn(`${where}: fee "${r.fee}" has no currency symbol or "Free"`);
      if (r.fee && !r.processing_time) warn(`${where}: has a fee but no processing time`);
    }
    if (f === 'documents') {
      if (!r.listed_at) err(`${where}: listed_at (the page that lists it) is required`);
      if (!r.url && r.status !== 'not-found') err(`${where}: no url, so status should be not-found`);
      if (r.url === '#') err(`${where}: "#" is not a link; use null with status not-found`);
    }
    if (f === 'ordinances') {
      if (!r.number || !r.title) err(`${where}: number and title are required`);
      if (/^(an ordinance )?(providing|establishing|requiring)\b.{0,25}$/i.test(r.title)) warn(`${where}: title looks truncated`);
    }
    if (f === 'transparency') {
      if (!r.official_status) err(`${where}: official_status is required`);
      if (r.links != null && !Array.isArray(r.links)) err(`${where}: links must be an array`);
      else (r.links || []).forEach((link, i) => {
        if (typeof link?.label !== 'string' || !link.label.trim() || !validHttpUrl(link.url)) {
          err(`${where}: links[${i}] needs a label and an HTTP(S) URL`);
        }
      });
    }
    if (f === 'officials' || f === 'projects') {
      const fields = f === 'officials'
        ? ['id', 'name', 'position', 'body', 'term_start', 'term_end', 'office_id', 'source_org', 'source_label', 'source_url', 'retrieved', 'status', 'note', 'history']
        : ['id', 'title', 'location', 'implementing_office', 'contractor', 'contract_amount', 'fund_source', 'start_date', 'target_completion', 'project_status', 'url', 'source_org', 'source_label', 'source_url', 'retrieved', 'status', 'note', 'history'];
      for (const field of fields) {
        if (!Object.hasOwn(r, field)) err(`${where}: missing required field "${field}"`);
      }
      const required = f === 'officials' ? ['id', 'name', 'position', 'body'] : ['id', 'title'];
      for (const field of required) {
        if (typeof r[field] !== 'string' || !r[field].trim()) err(`${where}: ${field} must be a non-empty string`);
      }
      for (const field of fields.filter((key) => !required.includes(key) && !['history', ...(f === 'projects' ? ['contract_amount'] : [])].includes(key))) {
        if (r[field] !== null && typeof r[field] !== 'string') err(`${where}: ${field} must be a string or null`);
      }
      for (const field of (f === 'officials' ? ['term_start', 'term_end'] : ['start_date', 'target_completion'])) {
        const value = r[field];
        if (value !== null && !validDate(value)) {
          err(`${where}: ${field} must be null or a real date in YYYY-MM-DD format`);
        }
      }
      for (const field of ['source_url', ...(f === 'projects' ? ['url'] : [])]) {
        const value = r[field];
        if (value !== null && !validHttpUrl(value)) err(`${where}: ${field} must be null or a valid http(s) URL`);
      }
      if (f === 'officials' && r.office_id !== null && !read('offices.json').some((o) => o.id === r.office_id)) {
        err(`${where}: office_id "${r.office_id}" does not match any office; use null when no office applies`);
      }
      if (f === 'projects' && r.contract_amount !== null && (typeof r.contract_amount !== 'string' || !r.contract_amount.trim())) {
        err(`${where}: contract_amount must be null or the exact published amount as a string`);
      }
      if (f === 'projects') {
        const hasAmount = Object.hasOwn(r, 'published_amount');
        const hasLabel = Object.hasOwn(r, 'published_amount_label');
        if (hasAmount !== hasLabel) err(`${where}: published_amount and published_amount_label must appear together`);
        if (hasAmount && hasLabel) {
          const amount = r.published_amount;
          const label = r.published_amount_label;
          if (amount === null && label === null) {
            // Both values may be unavailable, but the optional fields stay paired.
          } else if (typeof amount !== 'string' || !amount.trim() || !['Approved Budget for the Contract', 'Total Project Cost'].includes(label)) {
            err(`${where}: published_amount and published_amount_label must be a non-empty exact amount and a supported source label, or both null`);
          } else if (r.contract_amount !== null) {
            err(`${where}: contract_amount must be null when published_amount is used`);
          }
        }
      }
    }
  }
}

// Shared map metadata stays with the shapes it describes.
function checkBarangays({ barangays, sources, viewBox, fort_position }) {
  if (!Array.isArray(barangays) || barangays.length !== 59) return err('barangays: expected 59 records');
  if (!Array.isArray(sources) || sources.length !== 5 || sources.some(s => !s.org || !s.what || !validHttpUrl(s.url))) {
    err('barangays: expected five map and census credits with source links');
  }
  if (viewBox !== '0 0 620 580' || !Array.isArray(fort_position) || fort_position.length !== 2 || !fort_position.every(Number.isFinite)) {
    err('barangays: missing or invalid viewBox or fort_position');
  }
  const codes = new Set(barangays.map(r => r.psgc));
  if (codes.size !== barangays.length) err('barangays: duplicate PSGC code');
  if (barangays.filter(r => r.poblacion).length !== 8) err('barangays: expected 8 town proper records');
  for (const r of barangays) {
    const where = `barangays:${r.id}`;
    if (!/^barangay-[a-z0-9-]+$/.test(r.id) || ids.has(r.id)) err(`${where}: invalid or duplicate id`);
    ids.add(r.id);
    common(r, where);
    if (typeof r.psgc !== 'string' || !/^\d{10}$/.test(r.psgc)) err(`${where}: invalid PSGC code`);
    if (!r.name || typeof r.poblacion !== 'boolean' || !(r.area_km2 > 0) || !/^M[ML\d. Z]+Z$/.test(r.path)) {
      err(`${where}: invalid name, poblacion, area or map path`);
    }
    if (!Array.isArray(r.neighbors) || !r.neighbors.length || r.neighbors.some(code => !codes.has(code) || code === r.psgc)) {
      err(`${where}: invalid neighbor codes`);
    }
  }
  for (const [field, total, minimum] of [['population_2024', 72454, 1], ['population_2020', 71942, 0], ['population_2015', 73877, 0]]) {
    if (barangays.some(r => !Number.isInteger(r[field]) || r[field] < minimum) || barangays.reduce((sum, r) => sum + r[field], 0) !== total) {
      err(`barangays: ${field} must contain ${minimum === 1 ? 'positive' : 'nonnegative'} integers adding up to ${total}`);
    }
  }
}
checkBarangays(read('barangays.json'));

for (const u of read('updates.json')) if (!u.date || !u.title || !u.source_url) err(`updates: "${u.title}" needs date, title and source_url`);
for (const k of read('tasks.json')) if (!['P1', 'P2', 'P3'].includes(k.priority) || !k.title || !k.why || !k.where || !k.effort) err(`tasks: "${k.title}" needs priority (P1-P3), title, why, where and effort`);
for (const i of read('site-issues.json')) if (!i.title || !i.what || !i.why || !i.where || !i.retrieved) err(`site-issues: "${i.title}" needs title, what, why, where and retrieved`);

const i18n = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/i18n.json'), 'utf8'));
for (const k of Object.keys(i18n.en)) if (!(k in i18n.fil)) warn(`i18n: key "${k}" missing in fil`);
for (const k of Object.keys(i18n.fil)) if (!(k in i18n.en)) warn(`i18n: key "${k}" missing in en`);

warnings.forEach((w) => console.warn('warning:', w));
errors.forEach((e) => console.error('error:', e));
console.log(`${ids.size} records checked, ${errors.length} errors, ${warnings.length} warnings`);
process.exit(errors.length ? 1 : 0);
