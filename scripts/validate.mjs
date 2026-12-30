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

function phone(n, where) {
  const d = n.replace(/\D/g, '');
  const ok = /^09\d{9}$/.test(d) || /^639\d{9}$/.test(d) || /^042\d{7}$/.test(d);
  if (!ok) warn(`${where}: phone "${n}" is not a standard 11-digit mobile (09…), +63 mobile, or (042) landline. Confirm against the source.`);
}
function common(r, where, { needHistory = true } = {}) {
  if (!r.source_url || !/^https:\/\//.test(r.source_url)) err(`${where}: source_url must be an https URL`);
  if (!r.source_label) err(`${where}: missing source_label`);
  if (!r.source_org) warn(`${where}: no source_org (which organisation published this)`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(r.retrieved || '')) err(`${where}: retrieved must be YYYY-MM-DD`);
  else {
    const age = Math.floor((today - new Date(r.retrieved + 'T00:00:00Z')) / 86400000);
    if (age < 0) err(`${where}: retrieved date is in the future`);
    const kind = (r.id || '').split('-')[0];
    const limit = { hotline: site.review_cadence.hotlines, office: site.review_cadence.offices, svc: site.review_cadence.services, doc: site.review_cadence.documents, ts: site.review_cadence.transparency }[kind] || site.stale_after_days;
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

for (const f of ['offices', 'services', 'hotlines', 'documents', 'transparency', 'ordinances']) {
  const rows = read(f + '.json');
  if (!Array.isArray(rows)) { err(`${f}.json must be an array`); continue; }
  for (const r of rows) {
    const where = `${f}:${r.id || '(no id)'}`;
    if (!r.id) { err(`${where}: missing id`); continue; }
    if (ids.has(r.id)) err(`${where}: duplicate id`);
    ids.add(r.id);
    common(r, where);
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
    if (f === 'transparency' && !r.official_status) err(`${where}: official_status is required`);
  }
}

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
