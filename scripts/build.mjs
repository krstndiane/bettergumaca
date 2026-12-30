// Static site generator for Better Gumaca. No dependencies: Node 18+.
// Usage: node scripts/build.mjs   (env: BASE_PATH=/repo-name/  SITE_URL=https://example.org)
import fs from 'node:fs';
import { buildBarangays } from './barangays.mjs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const BASE = ('/' + (process.env.BASE_PATH || '/').replace(/^\/+|\/+$/g, '') + '/').replace('//', '/');
const SITE_URL = (process.env.SITE_URL || '').replace(/\/+$/, '');
const read = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));

function loadTricycleList() {
  if (process.env.TRICYCLE_LIST_FILE === undefined) return [];
  const configured = process.env.TRICYCLE_LIST_FILE;
  if (!configured.trim()) throw new Error('TRICYCLE_LIST_FILE.path: must not be empty');
  const repoRoots = [path.resolve(ROOT), fs.realpathSync(ROOT)];
  const insideRepo = (candidate) => {
    return repoRoots.some((repoRoot) => {
      const relative = path.relative(repoRoot, candidate);
      return relative === '' || (relative !== '..' && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative));
    });
  };
  const realpathForCheck = (candidate) => {
    let ancestor = candidate;
    const suffix = [];
    while (!fs.existsSync(ancestor)) {
      const parent = path.dirname(ancestor);
      if (parent === ancestor) return candidate;
      suffix.unshift(path.basename(ancestor));
      ancestor = parent;
    }
    try { return path.join(fs.realpathSync(ancestor), ...suffix); } catch { return candidate; }
  };
  const file = path.resolve(ROOT, configured);
  if (insideRepo(file) || insideRepo(realpathForCheck(file))) throw new Error('TRICYCLE_LIST_FILE.path: must be outside the repository');
  let realFile;
  let contents;
  try {
    realFile = fs.realpathSync(file);
    if (insideRepo(realFile)) throw new Error('TRICYCLE_LIST_FILE.path: must be outside the repository');
    if (!fs.statSync(realFile).isFile()) throw new Error('TRICYCLE_LIST_FILE.path: must name a file');
    contents = fs.readFileSync(realFile, 'utf8');
  } catch (error) {
    if (error.message.startsWith('TRICYCLE_LIST_FILE.')) throw error;
    throw new Error('TRICYCLE_LIST_FILE.path: file is missing or unreadable');
  }
  let rows;
  try {
    rows = JSON.parse(contents);
  } catch {
    throw new Error('TRICYCLE_LIST_FILE.json: invalid JSON');
  }
  if (!Array.isArray(rows)) throw new Error('TRICYCLE_LIST_FILE.root: expected an array');

  const allowed = new Set(['id', 'role', 'display_name', 'phone', 'toda', 'body_number', 'parking_spot', 'barangays', 'days', 'hours_from', 'hours_to', 'night_trips', 'contact_by', 'consent_date', 'last_confirmed']);
  const required = ['id', 'role', 'display_name', 'phone', 'toda', 'parking_spot', 'barangays', 'days', 'hours_from', 'hours_to', 'night_trips', 'contact_by', 'consent_date', 'last_confirmed'];
  const errors = [];
  const seenIds = new Set();
  const addError = (position, field, reason) => errors.push(`tricycles[${position}].${field}: ${reason}`);
  const nonEmptyString = (value) => typeof value === 'string' && value.trim().length > 0;
  const validDate = (value) => nonEmptyString(value) && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`)) && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;
  rows.forEach((row, index) => {
    const position = index + 1;
    if (!row || typeof row !== 'object' || Array.isArray(row)) {
      addError(position, 'record', 'must be an object');
      return;
    }
    if (Object.keys(row).some((field) => !allowed.has(field))) addError(position, 'unknown field', 'is not allowed');
    for (const field of required) {
      if (!Object.hasOwn(row, field)) addError(position, field, 'is required');
    }
    if (!nonEmptyString(row.id) || !/^tricycle-\d{3,}$/.test(row.id)) addError(position, 'id', 'must be a non-identifying tricycle-NNN id');
    else if (seenIds.has(row.id)) addError(position, 'id', 'must be unique');
    else seenIds.add(row.id);
    if (!['driver', 'dispatcher'].includes(row.role)) addError(position, 'role', 'must be driver or dispatcher');
    for (const field of ['display_name', 'toda', 'parking_spot']) {
      if (!nonEmptyString(row[field])) addError(position, field, 'must be a non-empty string');
    }
    const digits = typeof row.phone === 'string' ? row.phone.replace(/\D/g, '') : '';
    if (!nonEmptyString(row.phone) || !/^[+()\d .-]+$/.test(row.phone) || digits.length < 7 || digits.length > 15) addError(position, 'phone', 'must be a phone number');
    if (row.role === 'driver') {
      if (!nonEmptyString(row.body_number)) addError(position, 'body_number', 'is required for drivers');
    } else if (row.role === 'dispatcher' && Object.hasOwn(row, 'body_number')) addError(position, 'body_number', 'is allowed for drivers only');
    for (const field of ['barangays', 'days']) {
      if (!Array.isArray(row[field]) || row[field].length === 0 || row[field].some((value) => !nonEmptyString(value))) addError(position, field, 'must be a non-empty list of strings');
    }
    if (Array.isArray(row.days) && row.days.some((day) => !['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].includes(day))) addError(position, 'days', 'must contain only Mon, Tue, Wed, Thu, Fri, Sat or Sun');
    for (const field of ['hours_from', 'hours_to']) {
      if (!nonEmptyString(row[field]) || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(row[field])) addError(position, field, 'must use HH:MM');
    }
    if (typeof row.night_trips !== 'boolean') addError(position, 'night_trips', 'must be true or false');
    if (!['call', 'text', 'both'].includes(row.contact_by)) addError(position, 'contact_by', 'must be call, text or both');
    for (const field of ['consent_date', 'last_confirmed']) {
      if (!validDate(row[field])) addError(position, field, 'must be a real date in YYYY-MM-DD format');
    }
  });
  if (errors.length) throw new Error(errors.join('\n'));
  return rows;
}

const site = read('data/site.json');
const showTricycles = process.env.TRICYCLE_LIST_FILE !== undefined;
const tricycleRemovalContact = showTricycles && typeof site.tricycle_removal_contact === 'string' ? site.tricycle_removal_contact.trim() : '';
const i18n = read('src/i18n.json');
// Publish only the wording applicable to this build in both languages.
for (const dict of [i18n.en, i18n.fil]) {
  for (const key of Object.keys(dict)) {
    if (key.endsWith('_with_tricycles')) {
      if (showTricycles) dict[key.slice(0, -'_with_tricycles'.length)] = dict[key];
      delete dict[key];
    } else if (!showTricycles && key.includes('tricycle')) {
      delete dict[key];
    }
  }
}
const EN = i18n.en;
const offices = read('data/offices.json');
const services = read('data/services.json');
const documents = read('data/documents.json');
const hotlines = read('data/hotlines.json');
const transparency = read('data/transparency.json');
const ordinances = read('data/ordinances.json');
const officials = read('data/officials.json');
const projects = read('data/projects.json');
const tricycles = loadTricycleList();
if (tricycles.length && !tricycleRemovalContact) throw new Error('tricycle_removal_contact: required when the private tricycle list has records');
const issues = read('data/site-issues.json');
const updates = read('data/updates.json');
const tasks = read('data/tasks.json');

/* ---------- helpers ---------- */
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const t = (k) => `<span data-i18n="${k}">${esc(EN[k] ?? k)}</span>`;
const ta = (k, attr) => `${attr}="${esc(EN[k])}" data-i18n-${attr}="${k}"`;
const href = (p) => BASE + p;
const fmtDate = (d) => new Date(d + 'T00:00:00Z').toLocaleDateString('en-PH', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const today = new Date();
const daysSince = (d) => Math.floor((today - new Date(d + 'T00:00:00Z')) / 86400000);
const tel = (n) => { const d = n.replace(/\D/g, ''); return 'tel:+63' + (d.startsWith('63') ? d.slice(2) : d.replace(/^0/, '')); };
const sms = (n) => { const d = n.replace(/\D/g, ''); return 'sms:+63' + (d.startsWith('63') ? d.slice(2) : d.replace(/^0/, '')); };
const hostOf = (u) => { try { return new URL(u).hostname; } catch { return ''; } };
const ext = (url, label) => `<a class="ext" href="${esc(url)}" rel="noopener noreferrer">${label}</a>`;

const STATUS = {
  verified: ['status_verified', 'status_verified_title', 'ok'],
  'needs-review': ['status_needs_review', 'status_needs_review_title', 'warn'],
  outdated: ['status_outdated', 'status_outdated_title', 'warn'],
  'not-found': ['status_not_found', 'status_not_found_title', 'muted'],
};
const badge = (s) => `<span class="badge badge-${STATUS[s][2]}" ${ta(STATUS[s][1], 'title')}>${t(STATUS[s][0])}</span>`;
const cadence = (r) => {
  const kind = r.id.split('-')[0];
  const limit = ({ hotline: site.review_cadence.hotlines, office: site.review_cadence.offices, svc: site.review_cadence.services, doc: site.review_cadence.documents, ts: site.review_cadence.transparency, official: site.review_cadence.officials, project: site.review_cadence.projects })[kind] || site.stale_after_days;
  return daysSince(r.retrieved) > limit;
};
const staleFlag = (r) => (cadence(r) ? `<span class="badge badge-warn">${t('due_recheck')}</span>` : '');

function provenance(r) {
  const trail = r.history.map((h) => `<li><time datetime="${h.date}">${h.date}</time>, ${esc(h.by)}: ${esc(h.change)}</li>`).join('');
  const citation = `<p class="small citation">${ext(r.source_url, esc(r.source_label))} · ${t('last_checked')} ${fmtDate(r.retrieved)}</p>`;
  return `${r.id.startsWith('official-') || r.id.startsWith('project-') ? '' : citation}<details class="prov"><summary>${t('source_details')}</summary><dl>
<dt>${t('source')}</dt><dd>${esc(r.source_org || '')}${r.source_org ? ' — ' : ''}${ext(r.source_url, esc(r.source_label))}</dd>
<dt>${t('last_checked')}</dt><dd><time datetime="${r.retrieved}">${fmtDate(r.retrieved)}</time></dd>
<dt>${t('status')}</dt><dd>${badge(r.status)}</dd>
<dt>${t('trail')}</dt><dd><ul>${trail}</ul></dd></dl></details>`;
}

/* ---------- layout ---------- */
const NAV = [
  ['nav_services', [['services/', 'nav_services'], ...(showTricycles ? [['tricycles/', 'nav_tricycles']] : [])]],
  ['nav_barangays', [['barangays/', 'nav_barangays']]],
  ['nav_government', [['offices/', 'nav_offices'], ['officials/', 'nav_officials'], ['hotlines/', 'nav_hotlines']]],
  ['nav_transparency', [['transparency/', 'nav_transparency'], ['budget/', 'budget_title'], ['documents/', 'nav_documents'], ['ordinances/', 'nav_ordinances']]],
  ['nav_about', [['about/', 'nav_about'], ['known-issues/', 'nav_issues'], ['maintain/', 'footer_maintain'], ['tasks/', 'footer_tasks']]],
];
const pages = [];

function layout({ p, title, desc, body, noindex, hideCorrectionLink = false }) {
  const full = p === '' ? `${site.name} — ${site.tagline}` : `${title} · ${site.name}`;
  const url = SITE_URL ? `${SITE_URL}/${p}` : '';
  const navLink = ([np, k]) => `<a href="${href(np)}"${np === p ? ' aria-current="page"' : ''}>${t(k)}</a>`;
  const nav = NAV.map(([label, links]) => links.length === 1 ? navLink(links[0]) :
    `<details name="sections"><summary>${t(label)}</summary><div>${links.map(navLink).join('')}</div></details>`).join('');
  const hasMap = p === '' || p.startsWith('barangays/');
  pages.push({
    p, html: `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(full)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="theme-color" content="#76070D">
<meta property="og:site_name" content="${esc(site.name)}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(full)}">
<meta property="og:description" content="${esc(desc)}">
${url ? `<meta property="og:url" content="${esc(url)}">\n<link rel="canonical" href="${esc(url)}">` : ''}
<meta name="twitter:card" content="summary">
<meta name="twitter:title" content="${esc(full)}">
<meta name="twitter:description" content="${esc(desc)}">
${noindex ? '<meta name="robots" content="noindex">' : ''}
<link rel="icon" href="${href('assets/logo-icon.svg')}">
<link rel="stylesheet" href="${href('assets/styles.css')}">
${hasMap ? `<link rel="stylesheet" href="${href('assets/map.css')}">
<script src="${href('assets/map.js')}" defer></script>` : ''}
<script>window.BQ_BASE=${JSON.stringify(BASE)};</script>
<script src="${href('assets/menu.js')}" defer></script>
<script src="${href('assets/app.js')}" defer></script>
</head>
<body>
<a class="skip" href="#main">${t('skip')}</a>
<div class="banner" role="note">${t('banner')}</div>
<header class="site-header">
  <div class="wrap bar">
    <a class="brand" href="${href('')}"><img src="${href('assets/logo-small.svg')}" alt="" width="52" height="52">${esc(site.name)}</a>
    <details class="menu"><summary aria-controls="navigation" ${ta('menu', 'aria-label')}>
      <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7H20M4 12H20M4 17H20"/></svg>
    </summary></details>
    <nav id="navigation" class="nav" ${ta('menu', 'aria-label')}>
      ${nav}
      <button class="lang" type="button" data-lang-toggle ${ta('lang_label', 'aria-label')}>${t('lang_toggle')}</button>
    </nav>
  </div>
</header>
<main id="main" tabindex="-1">
${body}
</main>
<footer class="site-footer">
  <div class="wrap">
    <div class="footer-brand"><img src="${href('assets/logo-reversed.svg')}" width="64" height="64" alt="">${esc(site.name)}</div>
    <div class="footer-nav">${NAV.map(([label, links]) => {
      const [first, ...rest] = links;
      const hasLanding = first[1] === label;
      return `<div><h2>${hasLanding ? navLink(first) : t(label)}</h2>${(hasLanding ? rest : links).map(navLink).join('')}</div>`;
    }).join('')}</div>
    <p>${t('footer_about')}</p>
    <div class="links">${navLink(['', 'nav_home'])}${navLink(['search/', 'search_results'])}
    ${hideCorrectionLink ? '' : navLink(['maintain/#corrections', 'footer_report'])}${ext(site.official_site, t('banner_link'))}</div>
    <p class="small">${t('no_tracking')}</p>
  </div>
</footer>
</body>
</html>
`});
}

/* ---------- filters ---------- */
function filterBar(id, selects = []) {
  const sel = selects.map((s) => `<div class="field"><label for="${id}-${s.attr}">${s.labelKey ? t(s.labelKey) : esc(s.label)}</label>
<select id="${id}-${s.attr}" data-filter-select="${s.attr}"${s.multiple ? ' data-filter-array' : ''}><option value="" data-i18n="filter_all">${esc(EN.filter_all)}</option>${[...new Set(s.options)].filter(Boolean).sort().map((o) => `<option>${esc(o)}</option>`).join('')}</select></div>`).join('');
  return `<div class="filters"><div class="field grow"><label for="${id}-q">${t('filter_search')}</label>
<input id="${id}-q" type="search" data-filter-input autocomplete="off"></div>${sel}</div>
<p class="count" role="status" aria-live="polite" data-filter-count></p>`;
}
const noMatch = `<p class="empty" data-filter-empty hidden>${t('no_match')}</p>`;
const attrs = (text, a = {}) => `data-search="${esc(text.toLowerCase())}"` + Object.entries(a).map(([k, v]) => ` data-${k}="${esc(v ?? '')}"`).join('');
const pageHead = (h, lead) => `<div class="page-head"><div class="wrap"><h1>${h}</h1>${lead ? `<p class="lead">${lead}</p>` : ''}</div></div>`;

const index = [];
// The kind word goes into the searchable text too, so "hotline" or "ordinance" finds the right records.
const addIdx = (title, kind, p, id, text) => index.push({ t: title, k: kind, u: `${p}#${id}`, x: `${text} ${kind} ${title}`.toLowerCase() });

/* Shared municipal posting status, separate from our editorial checks. */
const postingLabels = new Map([
  ['Published', 'transparency_published'],
  ['Utilization reports to be published', 'transparency_plan'],
  ['To be published', 'transparency_pending'],
]);
const postings = new Map([...postingLabels.keys()].map(status => [status, []]));
for (const record of transparency) {
  if (!postings.has(record.official_status)) postings.set(record.official_status, []);
  postings.get(record.official_status).push(record);
}
const disclosureCounts = [...postings].map(([status, records]) => {
  if (!records.length) return '';
  const total = status === 'Published' ? ` ${t('of')} <strong>${transparency.length}</strong>` : '';
  const label = postingLabels.has(status) ? t(postingLabels.get(status)) : esc(status);
  return `<li><strong>${records.length}</strong>${total} ${label}</li>`;
}).join('');
const latestDisclosure = [...transparency].sort((a, b) => b.retrieved.localeCompare(a.retrieved))[0];
const checked = date => `${t('last_checked')} <time datetime="${esc(date)}">${fmtDate(date)}</time>`;
const disclosureSummary = latestDisclosure ? `<ul class="plain disclosure-counts">${disclosureCounts}</ul>
<div class="small links">${ext(latestDisclosure.source_url, t('transparency_official_link'))} <span>${checked(latestDisclosure.retrieved)}</span></div>` : `<p>${t('no_records')}</p>`;
const annualBudget = transparency.find(r => r.id === 'ts-annual-budget');
const annualBudgetLink = annualBudget ? `<a href="${href('transparency/#' + annualBudget.id)}">${t('annual_budget_link')}</a>` : '';

const { homeMap, tower } = buildBarangays(read('data/barangays.json'), {
  layout, pageHead, filterBar, noMatch, attrs, addIdx, esc, t, ta, href, fmtDate, badge, staleFlag, EN,
});

/* ---------- Home ---------- */
function searchBox(id, placeholder = 'search_placeholder') {
  return `<form class="search" action="${href('search/')}" method="get" role="search">
    <label class="sr" for="${id}">${t('search_label')}</label>
    <input id="${id}" name="q" type="search" ${ta(placeholder, 'placeholder')} autocomplete="off" enterkeyhint="search">
    <button type="submit">${t('search_button')}</button>
  </form>`;
}
const quickLink = (p, label) => `<a href="${href(p + '/')}"><h2>${t(label)}</h2>
  <span class="wide-text">${t('quick_' + p)}</span><span class="narrow-text">${t('quick_' + p + '_short')}</span></a>`;

const topics = [
  ['services/', 'nav_services', services.length, 'home_services_desc'],
  ['offices/', 'nav_offices', offices.length, 'home_offices_desc'],
  ['officials/', 'nav_officials', officials.length, 'topic_officials'],
  ['budget/', 'nav_budget', projects.length, 'topic_budget'],
  ['hotlines/', 'nav_hotlines', hotlines.length, 'home_hotlines_desc'],
  ...(showTricycles ? [['tricycles/', 'nav_tricycles', tricycles.length, 'topic_tricycles']] : []),
  ['transparency/', 'nav_transparency', transparency.length, 'home_transparency_desc'],
  ['documents/', 'nav_documents', documents.length, 'home_documents_desc'],
  ['ordinances/', 'nav_ordinances', ordinances.length, 'home_ordinances_desc'],
];
const cards = topics.map(([p, k, n, descriptionKey]) => `<li class="card"><h3><a href="${href(p)}">${t(k)}</a></h3><p>${t(descriptionKey)}</p><p class="meta">${n === 0 ? t(k === 'nav_budget' ? 'budget_no_records' : k === 'nav_tricycles' ? 'tricycles_empty_title' : 'no_records') : `${n} ${t('records')}`}</p></li>`).join('');
const feeServices = services.filter((s) => s.fee && s.processing_time);
// Replace older updates from the same page with the current disclosure breakdown.
const otherUpdates = updates.filter(u => !latestDisclosure || u.source_url !== latestDisclosure.source_url || u.date > latestDisclosure.retrieved);
layout({
  p: '', title: site.name,
  desc: `An independent, community-maintained guide to public information from the Municipality of Gumaca, Quezon: services and fees, offices, emergency hotlines, documents and transparency records.`,
  body: `<div class="wrap feature">
  <div class="hero">
    <h1>${t('hero_title')}</h1>
    <p class="wide-text">${t('hero_lead')}</p><label class="narrow-text" for="home-q">${t('quick_search')}</label>
    ${searchBox('home-q')}
    <div class="quick-links">${quickLink('hotlines', 'emergency')}${quickLink('services', 'nav_services')}${quickLink('offices', 'nav_offices')}</div>
  </div>
  ${homeMap}
</div>
<div class="wrap">
${tower}
<section aria-labelledby="em-h" class="callout urgent"><h2 id="em-h">${t('emergency')}</h2>
<ul class="hot-inline">${hotlines.slice(0, 3).map((h) => `<li><strong>${esc(h.agency)}</strong> ${h.numbers.map((n) => `<a class="call" href="${tel(n)}">${esc(n)}</a>`).join(' ')} ${badge(h.status)} ${staleFlag(h)}
<span class="small">${ext(h.source_url, t('source'))} · ${t('last_checked')} ${fmtDate(h.retrieved)}</span></li>`).join('')}</ul>
<p><a href="${href('hotlines/')}">${t('view_all')}</a></p></section>
<section aria-labelledby="topics-h"><h2 id="topics-h">${t('topics')}</h2><ul class="cards cols">${cards}</ul></section>
<div class="two">
<section aria-labelledby="rec-h"><h2 id="rec-h">${t('recent')}</h2><ul class="updates">
<li><h3><a href="${href('transparency/')}">${t('transparency_reports_heading')}</a></h3>
${disclosureSummary}<div class="links">${annualBudgetLink}</div></li>
${otherUpdates.map((u) => `<li><time datetime="${u.date}">${fmtDate(u.date)}</time><h3>${esc(u.title)}</h3><p>${esc(u.text)}</p>${ext(u.source_url, t('source'))}</li>`).join('')}</ul></section>
<section aria-labelledby="ds-h"><h2 id="ds-h">${t('data_status')}</h2><p>${t('data_status_text')}</p>
<ul class="plain">${Object.keys(STATUS).map((s) => { const n = [...offices, ...services, ...documents, ...hotlines].filter((r) => r.status === s).length; return n ? `<li>${badge(s)} ${n}</li>` : ''; }).join('')}</ul>
<p><strong>${feeServices.length}</strong> ${t('home_fee_stat')}</p>
<p><a href="${href('tasks/')}">${t('footer_tasks')}</a> · <a href="${href('known-issues/')}">${t('nav_issues')}</a> · <a href="${href('maintain/')}">${t('footer_maintain')}</a></p>
<h3>${t('official_links')}</h3><ul class="plain">
<li>${ext(site.official_site, t('home_gumaca_official'))}</li>
<li>${ext('https://www.foi.gov.ph/', t('home_foi'))}</li>
<li>${ext('https://fdpp.dilg.gov.ph/', t('home_fdpp'))}</li></ul>
</section></div>
</div>`,
});

/* ---------- Services ---------- */
{
  const items = services.map((s) => {
    addIdx(s.name, 'Service', 'services/', s.id, `${s.name} ${s.office} ${s.kind} ${(s.requirements || []).join(' ')} ${s.summary || ''}`);
    const req = (s.requirements || []).length
      ? `<div class="req"><h4>${t('what_to_bring')}</h4><ul>${s.requirements.map((r) => `<li>${esc(r)}</li>`).join('')}</ul></div>` : '';
    const facts = [s.fee ? [t('fee'), s.fee] : null, s.processing_time ? [t('processing'), s.processing_time] : null, [t('office'), s.office]].filter(Boolean);
    return `<li id="${s.id}" class="card" ${attrs(`${s.name} ${s.office} ${(s.requirements || []).join(' ')}`, { kind: s.kind, office: s.office })}>
<h3>${esc(s.name)}</h3>
<p class="meta">${esc(s.kind)} ${badge(s.status)}${staleFlag(s)}</p>
${s.summary ? `<p>${esc(s.summary)}</p>` : ''}
<dl class="facts">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
${req}
${s.note ? `<p class="note">${esc(s.note)}</p>` : ''}
<p class="links">${s.url ? ext(s.url, s.kind === 'Online service' ? t('open_service') : t('open_page')) : ''}
${s.charter_url ? ext(s.charter_url, t('open_charter')) : ''}
${ext(s.source_url, t('official_page'))}</p>
${provenance(s)}</li>`;
  }).join('');
  layout({
    p: 'services/', title: 'Services',
    desc: "Municipal services in Gumaca with published fees, processing times and requirements, grouped by office, each linked to the official page or Citizen's Charter.",
    body: `${pageHead(t('nav_services'), t('service_intro'))}
<div class="wrap" data-filter-root><h2 class="sr">${t('filter_heading')}</h2>${filterBar('sv', [{ attr: 'office', labelKey: 'filter_office', options: services.map((s) => s.office) }, { attr: 'kind', labelKey: 'filter_type', options: services.map((s) => s.kind) }])}
<ul class="cards" data-filter-list>${items}</ul>${noMatch}</div>`,
  });
}

/* ---------- Offices ---------- */
{
  const items = offices.map((o) => {
    addIdx(o.name, 'Office', 'offices/', o.id, `${o.name} ${o.short_name} ${o.head_name || ''} ${o.category} ${o.emails.join(' ')}`);
    const rows = [
      o.head_name ? [t('head'), `${esc(o.head_name)}${o.head_position ? ` <span class="muted">(${esc(o.head_position)})</span>` : ''}`] : null,
      o.location ? [t('location'), esc(o.location)] : null,
      o.office_hours ? [t('hours'), esc(o.office_hours)] : null,
      o.phones.length ? [t('phone'), o.phones.map((n) => `<a class="call" href="${tel(n)}">${esc(n)}</a>`).join(' ')] : null,
      o.emails.length ? [t('email'), o.emails.map((e) => `<a href="mailto:${esc(e)}">${esc(e)}</a>`).join('<br>')] : null,
      o.staff_count ? [t('staff'), `${o.staff_count} ${t('offices_staff_listed')}`] : null,
    ].filter(Boolean);
    return `<li id="${o.id}" class="card" ${attrs(`${o.name} ${o.short_name} ${o.head_name || ''}`, { category: o.category })}>
<h3>${esc(o.name)} <span class="acr">${esc(o.short_name)}</span></h3>
<p class="meta">${esc(o.category)} ${badge(o.status)}${staleFlag(o)}</p>
<dl class="facts wide">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
${o.note ? `<p class="note">${esc(o.note)}</p>` : ''}
${o.charter_note ? `<p class="note">${esc(o.charter_note)}</p>` : ''}
<p class="links">${ext(o.official_page, t('official_page'))}${o.charter_url ? ext(o.charter_url, t('open_charter')) : ''}</p>
${provenance(o)}</li>`;
  }).join('');
  layout({
    p: 'offices/', title: 'Offices and officials',
    desc: 'Directory of Gumaca municipal offices with heads, locations, office hours, phone numbers and emails, copied from the official website.',
    body: `${pageHead(t('nav_offices'), t('offices_intro'))}
<div class="wrap" data-filter-root><h2 class="sr">${t('filter_heading')}</h2>${filterBar('of', [{ attr: 'category', labelKey: 'filter_category', options: offices.map((o) => o.category) }])}
<ul class="cards cols" data-filter-list>${items}</ul>${noMatch}</div>`,
  });
}

/* ---------- Officials ---------- */
{
  addIdx(EN.nav_officials, 'Page', 'officials/', 'officials-page', EN.officials_lead);
  const roleOrder = (official) => {
    const position = official.position.toLowerCase();
    if (position.includes('vice') && position.includes('mayor')) return 1;
    if (position.includes('mayor')) return 0;
    return 2;
  };
  const byBody = new Map();
  officials.forEach((official, index) => {
    addIdx(official.name, 'Official', 'officials/', official.id, `${official.name} ${official.position} ${official.body}`);
    if (!byBody.has(official.body)) byBody.set(official.body, { body: official.body, index, members: [] });
    byBody.get(official.body).members.push(official);
  });
  const groups = [...byBody.values()].sort((a, b) => {
    const aRole = Math.min(...a.members.map(roleOrder)), bRole = Math.min(...b.members.map(roleOrder));
    return aRole - bRole || a.index - b.index;
  });
  const sections = groups.map((group, groupIndex) => {
    const items = group.members.slice().sort((a, b) => roleOrder(a) - roleOrder(b)).map((official) => {
      const office = official.office_id ? offices.find((o) => o.id === official.office_id) : null;
      const term = [official.term_start, official.term_end].filter(Boolean).map((date) => `<time datetime="${esc(date)}">${fmtDate(date)}</time>`);
      const facts = term.length ? `<dl class="facts"><div><dt>${t('officials_term')}</dt><dd>${term.join(' – ')}</dd></div></dl>` : '';
      const officeLink = office ? `<p class="links"><a href="${href(`offices/#${office.id}`)}">${t('officials_office')}: ${esc(office.name)}</a></p>` : '';
      return `<li id="${esc(official.id)}" class="card" ${attrs(`${official.name} ${official.position} ${official.body}`)}>
<h3>${esc(official.name)}</h3><p class="meta">${esc(official.position)} ${badge(official.status)}${staleFlag(official)}</p>
${facts}${officeLink}${official.note ? `<p class="note">${esc(official.note)}</p>` : ''}
<p class="small">${t('source')}: ${ext(official.source_url, esc(official.source_label))} · ${t('last_checked')}: <time datetime="${esc(official.retrieved)}">${fmtDate(official.retrieved)}</time></p>
${provenance(official)}</li>`;
    }).join('');
    return `<section aria-labelledby="official-body-${groupIndex}"><h2 id="official-body-${groupIndex}">${esc(group.body)}</h2><ul class="cards cols">${items}</ul></section>`;
  }).join('');
  const empty = `<section class="empty-state" aria-labelledby="officials-empty-title"><h2 id="officials-empty-title">${t('officials_empty_title')}</h2>
<p>${t('officials_empty_body')}</p><p>${ext(site.official_site, t('officials_empty_link'))}</p></section>`;
  layout({
    p: 'officials/', title: EN.nav_officials,
    desc: EN.officials_lead,
    body: `${pageHead(t('nav_officials'), t('officials_lead'))}<div class="wrap" id="officials-page">${officials.length ? sections : empty}</div>`,
  });
}

/* ---------- Budget and projects ---------- */
{
  addIdx(EN.budget_title, 'Page', 'budget/', 'budget-page', EN.budget_lead);
  const budgetDisclosure = annualBudget ? `<div class="links">
<strong>${annualBudgetLink}</strong>
<span class="badge" lang="en">${esc(annualBudget.official_status)}</span>
${ext(annualBudget.source_url, t('transparency_official_link'))}
<span class="small">${checked(annualBudget.retrieved)}</span></div>`
    : `<div class="links"><a href="${href('transparency/')}">${t('budget_transparency_link')}</a></div>`;
  const projectStatusLabels = {
    verified: 'budget_status_verified',
    'needs-review': 'budget_status_needs_review',
    outdated: 'budget_status_outdated',
    'not-found': 'budget_status_not_found',
  };
  const items = projects.map((project) => {
    addIdx(project.title, 'Project', 'budget/', project.id, `${project.title} ${project.location || ''} ${project.implementing_office || ''} ${project.contractor || ''} ${project.fund_source || ''} ${project.project_status || ''}`);
    const dateValue = (value) => value ? { html: `<time datetime="${esc(value)}">${fmtDate(value)}</time>` } : null;
    const fields = [
      [t('budget_location'), project.location],
      [t('budget_implementing_office'), project.implementing_office],
      [t('budget_contractor'), project.contractor],
      [t('budget_contract_amount'), project.contract_amount],
      [project.published_amount_label ? esc(project.published_amount_label) : null, project.published_amount],
      [t('budget_fund_source'), project.fund_source],
      [t('budget_start_date'), dateValue(project.start_date)],
      [t('budget_target_completion'), dateValue(project.target_completion)],
      [t(/philgeps/i.test(`${project.source_org || ''} ${project.source_label || ''} ${project.source_url || ''}`) ? 'budget_notice_status' : 'budget_project_status'), project.project_status],
    ].filter(([, value]) => value !== null && value !== undefined);
    const facts = fields.length ? `<dl class="facts">${fields.map(([label, value]) => `<div><dt>${label}</dt><dd>${value && typeof value === 'object' ? value.html : esc(value)}</dd></div>`).join('')}</dl>` : '';
    const projectLink = project.url ? `<p class="links">${ext(project.url, t('budget_project_link'))}</p>` : '';
    const checkStatus = `<span class="badge badge-${STATUS[project.status][2]}">${t(projectStatusLabels[project.status])}</span>`;
    const searchText = [project.title, project.location, project.implementing_office, project.contractor, project.contract_amount, project.published_amount_label, project.published_amount, project.fund_source, project.project_status].filter(Boolean).join(' ');
    return `<li id="${esc(project.id)}" class="card" ${attrs(searchText)}>
<h3>${esc(project.title)}</h3><p class="meta">${t('budget_record_check_status')} ${checkStatus}${staleFlag(project)}</p>${facts}
${project.note ? `<p class="note">${esc(project.note)}</p>` : ''}${projectLink}
<p class="small">${t('source')}: ${esc(project.source_org)} — ${ext(project.source_url, esc(project.source_label))} · ${t('last_checked')}: <time datetime="${esc(project.retrieved)}">${fmtDate(project.retrieved)}</time></p>
${provenance(project)}</li>`;
  }).join('');
  const empty = `<section class="empty-state"><h2>${t('budget_empty_title')}</h2></section>`;
  const portal = `<section class="callout" aria-labelledby="budget-portal-title"><h2 id="budget-portal-title">${t('budget_portal_heading')}</h2>
<p>${t('budget_portal_plan')}</p><p>${t('budget_portal_note')}</p></section>`;
  const list = projects.length ? `<div data-filter-root><h2 class="sr">${t('budget_filter_heading')}</h2>${filterBar('budget')}<ul class="cards cols" data-filter-list>${items}</ul>${noMatch}</div>` : empty;
  layout({
    p: 'budget/', title: EN.budget_title,
    desc: EN.budget_lead,
    body: `${pageHead(t('budget_title'), t('budget_lead'))}<div class="wrap" id="budget-page">${budgetDisclosure}${projects.length ? `<p class="note">${t('budget_amount_note')}</p>` : ''}${list}${portal}</div>`,
  });
}

/* ---------- Tricycle contacts ---------- */
if (showTricycles) {
  addIdx(EN.tricycles_title, 'Page', 'tricycles/', 'tricycles-page', EN.tricycles_lead);
  const roleLabels = { driver: 'tricycles_role_driver', dispatcher: 'tricycles_role_dispatcher' };
  const contactLabels = { call: 'tricycles_contact_call', text: 'tricycles_contact_text', both: 'tricycles_contact_both' };
  const dayLabels = { Mon: 'tricycles_day_mon', Tue: 'tricycles_day_tue', Wed: 'tricycles_day_wed', Thu: 'tricycles_day_thu', Fri: 'tricycles_day_fri', Sat: 'tricycles_day_sat', Sun: 'tricycles_day_sun' };
  const clock = (value) => {
    const [hour, minute] = value.split(':').map(Number);
    const suffix = hour < 12 ? 'AM' : 'PM';
    return `${hour % 12 || 12}:${String(minute).padStart(2, '0')} ${suffix}`;
  };
  const clockMinutes = (value) => Number(value.slice(0, 2)) * 60 + Number(value.slice(3));
  const items = tricycles.map((record) => {
    const days = record.days.map((day) => t(dayLabels[day])).join(', ');
    const nextDay = clockMinutes(record.hours_to) < clockMinutes(record.hours_from) ? ` (${t('tricycles_next_day')})` : '';
    const fields = [
      [t('tricycles_toda'), { html: esc(record.toda) }],
      [record.role === 'driver' ? t('tricycles_body_number') : null, record.role === 'driver' ? { html: esc(record.body_number) } : null],
      [t('tricycles_parking_spot'), { html: esc(record.parking_spot) }],
      [t('tricycles_barangays'), { html: esc(record.barangays.join(', ')) }],
      [t('tricycles_days'), { html: days }],
      [t('tricycles_hours'), { html: `${esc(clock(record.hours_from))} ${t('tricycles_to')} ${esc(clock(record.hours_to))}${nextDay}` }],
      [t('tricycles_night_trips'), { html: t(record.night_trips ? 'tricycles_yes' : 'tricycles_no') }],
      [t('tricycles_contact_by'), { html: t(contactLabels[record.contact_by]) }],
    ].filter(([, value]) => value !== null && value !== undefined);
    const facts = `<dl class="facts">${fields.map(([label, value]) => `<div><dt>${label}</dt><dd>${value && typeof value === 'object' ? value.html : esc(value)}</dd></div>`).join('')}</dl>`;
    const links = [
      ...(['call', 'both'].includes(record.contact_by) ? [`<a class="call" href="${tel(record.phone)}">${t('tricycles_call')}&nbsp;${esc(record.phone)}</a>`] : []),
      ...(['text', 'both'].includes(record.contact_by) ? [`<a class="call" href="${sms(record.phone)}">${t('tricycles_text')}&nbsp;${esc(record.phone)}</a>`] : []),
    ].join(' ');
    const stale = daysSince(record.last_confirmed) > 90 ? `<span class="badge badge-warn">${t('due_recheck')}</span>` : '';
    const searchText = [record.display_name, record.role, record.phone, record.toda, record.body_number, record.parking_spot, record.barangays.join(' '), record.days.join(' '), record.hours_from, record.hours_to, record.night_trips ? EN.tricycles_yes : EN.tricycles_no, record.contact_by].filter(Boolean).join(' ');
    return `<li id="${esc(record.id)}" class="card" ${attrs(searchText, { barangays: JSON.stringify(record.barangays) })}>
<h3>${esc(record.display_name)}</h3><p class="meta">${t(roleLabels[record.role])} ${stale}</p><p class="phones">${links}</p>${facts}
<p class="small">${t('tricycles_consent_source')} · ${t('tricycles_last_confirmed')}: <time datetime="${esc(record.last_confirmed)}">${fmtDate(record.last_confirmed)}</time></p></li>`;
  }).join('');
  const empty = `<section class="empty-state" aria-labelledby="tricycles-empty-title"><h2 id="tricycles-empty-title">${t('tricycles_empty_title')}</h2><p>${t('tricycles_empty_body')}</p></section>`;
  const list = tricycles.length ? `<div data-filter-root><h2 class="sr">${t('tricycles_list_heading')}</h2>${filterBar('tc', [{ attr: 'barangays', labelKey: 'tricycles_barangay_filter', options: tricycles.flatMap((record) => record.barangays), multiple: true }])}<ul class="cards cols" data-filter-list>${items}</ul>${noMatch}</div>` : empty;
  const removalContact = tricycleRemovalContact
    ? `<section class="callout" aria-labelledby="tricycles-removal-contact"><h2 id="tricycles-removal-contact">${t('tricycles_removal_contact_heading')}</h2><p>${esc(tricycleRemovalContact)}</p></section>`
    : '';
  const noteItems = [t('tricycles_note_hours'), t('tricycles_note_body_number'), t('tricycles_note_no_booking')];
  if (tricycleRemovalContact) noteItems.push(t('tricycles_note_removal'));
  noteItems.push(t('tricycles_note_no_github'));
  const note = `<ul class="note note-list">${noteItems.map((item) => `<li>${item}</li>`).join('')}</ul>`;
  layout({
    p: 'tricycles/', title: EN.tricycles_title, desc: EN.tricycles_lead, noindex: true, hideCorrectionLink: true,
    body: `${pageHead(t('tricycles_title'), t('tricycles_lead'))}<div class="wrap" id="tricycles-page">${note}${list}${removalContact}</div>`,
  });
}

/* ---------- Hotlines ---------- */
{
  const items = hotlines.map((h) => {
    addIdx(h.agency, 'Hotline', 'hotlines/', h.id, `${h.agency} ${h.office} ${h.numbers.join(' ')}`);
    return `<li id="${h.id}" class="card"><h3>${esc(h.agency)}</h3><p class="muted">${esc(h.office)}</p>
<p class="phones">${h.numbers.map((n) => `<a class="call" href="${tel(n)}"><span class="sr">${t('call')} </span>${esc(n)}</a>`).join('')}</p>
<p class="meta">${badge(h.status)}${staleFlag(h)}</p>${h.note ? `<p class="note">${esc(h.note)}</p>` : ''}${provenance(h)}</li>`;
  }).join('');
  layout({
    p: 'hotlines/', title: 'Emergency hotlines',
    desc: 'Emergency hotline numbers for Gumaca, Quezon: MDRRMO (KALASAG), police, fire, municipal health office, coast guard and the district hospital.',
    body: `${pageHead(t('nav_hotlines'), t('hotline_intro'))}
<div class="wrap"><h2 class="sr">${t('hotline_numbers_heading')}</h2><ul class="cards cols">${items}</ul>
<section class="callout"><h2>${t('general_enquiries')}</h2>
<p>${esc(site.official_contact.address)} · ${esc(site.official_contact.hours)}</p>
<p><a class="call" href="${tel(site.official_contact.mobile)}">${esc(site.official_contact.mobile)}</a> <a href="mailto:${esc(site.official_contact.email)}">${esc(site.official_contact.email)}</a></p>
<p class="small">${ext(site.official_site, t('hotline_contact_source'))} ${fmtDate(site.last_data_update)}.</p></section></div>`,
  });
}

/* ---------- Transparency ---------- */
{
  const audit = transparency.find(r => r.id === 'ts-annual-reports');
  const years = (audit?.links || []).flatMap(link => link.label.match(/\b\d{4}\b/g) || []).sort();
  const auditNote = audit?.links?.length ? `${t('transparency_coa_note')} <a href="#${esc(audit.id)}"><span>${t('transparency_audit_link')}${years.length ? ` (${years.join(', ')})` : ''}</span></a>` : '';
  const columns = ['transparency_document', 'transparency_frequency', 'transparency_mandate', 'transparency_status', 'transparency_review'];
  const cell = (key, value) => `<td role="cell"><strong class="cell-label" aria-hidden="true">${t(key)}</strong>${value}</td>`;
  const rows = [...postings.values()].flat().map(x => {
    const links = x.links || [];
    addIdx(x.document, 'Transparency category', 'transparency/', x.id, `${x.mandate} ${x.frequency} ${links.map(link => link.label).join(' ')}`);
    const files = links.map(link => ext(link.url, `${esc(link.label)}<span class="sr"> — ${esc(x.document)}</span>`)).join('');
    const status = `<span lang="en" class="badge${x.official_status === 'Published' ? '' : ' badge-warn'}">${esc(x.official_status)}</span>`;
    const source = ext(x.source_url, `${t('source')}<span class="sr" lang="en"> — ${esc(x.document)}</span>`);
    const review = `<div class="small links">${badge(x.status)}${staleFlag(x)}${source}</div>
<div class="small">${checked(x.retrieved)}</div>`;
    return `<tr role="row" id="${esc(x.id)}">
<th role="rowheader" scope="row" lang="en">${esc(x.document)}${files ? `<div class="links">${files}</div>` : ''}</th>
${cell('transparency_frequency', esc(x.frequency))}
${cell('transparency_mandate', esc(x.mandate))}
${cell('transparency_status', status)}
${cell('transparency_review', review)}</tr>`;
  }).join('');
  layout({
    p: 'transparency/', title: 'Transparency and public finance',
    desc: 'What the Municipality of Gumaca is required to publish under the Transparency Seal and the Full Disclosure Policy, the status of each category, and where else to look for the records.',
    body: `${pageHead(t('nav_transparency'), t('transparency_intro'))}
<div class="wrap">
<section class="callout"><h2>${t('transparency_reports_heading')}</h2>
${disclosureSummary}
<p>${t('transparency_context')}</p></section>
<h2>${t('transparency_categories')}</h2>
<div class="table-wrap"><table class="disclosures" role="table"><caption class="sr">${t('transparency_table_caption')}</caption>
<thead role="rowgroup"><tr role="row">${columns.map(key => `<th role="columnheader" scope="col">${t(key)}</th>`).join('')}</tr></thead>
<tbody role="rowgroup">${rows}</tbody></table></div>
<h2>${t('transparency_where')}</h2>
<ul class="plain disclosure-sources">
<li>${ext('https://fdpp.dilg.gov.ph/', t('transparency_fdpp'))}${t('transparency_fdpp_note')}</li>
<li>${ext('https://www.dbm.gov.ph/index.php/about-the-transparency-seal', t('transparency_dbm'))}${t('transparency_dbm_note')}</li>
<li>${ext('https://www.coa.gov.ph/', t('transparency_coa'))}${auditNote}</li>
<li>${ext('https://www.philgeps.gov.ph/', t('transparency_philgeps'))}${t('transparency_philgeps_note')}</li>
<li>${ext('https://www.foi.gov.ph/', t('transparency_foi'))}${t('transparency_foi_note')}</li>
</ul>
</div>`,
  });
}

/* ---------- Documents ---------- */
{
  const items = documents.map((d) => {
    addIdx(d.title, 'Document', 'documents/', d.id, `${d.title} ${d.type} ${d.issuing_office} ${d.period || ''} ${d.summary || ''}`);
    return `<li id="${d.id}" class="card" ${attrs(`${d.title} ${d.type} ${d.issuing_office}`, { type: d.type, office: d.issuing_office })}>
<h3>${esc(d.title)}</h3>
<dl class="facts"><div><dt>${t('documents_type')}</dt><dd>${esc(d.type)}</dd></div><div><dt>${t('documents_issuing_office')}</dt><dd>${esc(d.issuing_office)}</dd></div>
<div><dt>${t('documents_date_period')}</dt><dd>${d.period ? esc(d.period) : t('documents_not_stated')}</dd></div><div><dt>${t('documents_format')}</dt><dd>${d.file_type ? esc(d.file_type) : t('documents_no_file')}</dd></div></dl>
<p class="meta">${badge(d.status)}${staleFlag(d)}</p>
${d.summary ? `<p>${esc(d.summary)}</p>` : ''}
${d.note ? `<p class="note">${esc(d.note)}</p>` : ''}
<p class="links">${d.url ? ext(d.url, t('open_doc')) : `<span class="muted">${t('no_file')}</span>`}${ext(d.listed_at, t('official_page'))}</p>
${provenance(d)}</li>`;
  }).join('');
  layout({
    p: 'documents/', title: 'Documents and forms',
    desc: "Citizen's Charters and downloadable forms published by Gumaca municipal offices, with issuing office, period and source link.",
    body: `${pageHead(t('nav_documents'), `${t('documents_intro_before')} <a href="${href('transparency/')}">${t('nav_transparency')}</a> ${t('documents_intro_after')}`)}
<div class="wrap" data-filter-root><h2 class="sr">${t('filter_heading')}</h2>${filterBar('dc', [{ attr: 'type', labelKey: 'filter_type', options: documents.map((d) => d.type) }, { attr: 'office', labelKey: 'filter_office', options: documents.map((d) => d.issuing_office) }])}
<ul class="cards" data-filter-list>${items}</ul>${noMatch}</div>`,
  });
}

/* ---------- Ordinances ---------- */
{
  const items = ordinances.map((o) => {
    const isResolution = o.id.startsWith('res-');
    addIdx(o.number, isResolution ? EN.issuance_resolution : EN.issuance_ordinance, 'ordinances/', o.id, `${o.number} ${o.title}`);
    return `<li id="${o.id}" class="card" ${attrs(`${o.number} ${o.title}`)}>
<h3>${esc(o.number)}</h3><p>${esc(o.title)}</p>
<dl class="facts"><div><dt>${t('ordinances_date_issued')}</dt><dd>${o.issued ? fmtDate(o.issued) : t('ordinances_not_shown')}</dd></div>
<div><dt>${t('ordinances_date_filed')}</dt><dd>${o.filed ? fmtDate(o.filed) : t('ordinances_not_shown')}</dd></div>
<div><dt>${t('ordinances_registration')}</dt><dd>${esc(o.registration)}</dd></div></dl>
<p class="meta">${t(isResolution ? 'issuance_resolution' : 'issuance_ordinance')} ${badge(o.status)}</p>
<p class="note">${esc(o.note)}</p>
<p class="links">${ext(o.url, t('open_record'))}</p>${provenance(o)}</li>`;
  }).join('');
  const registerChecked = '2026-12-30';
  layout({
    p: 'ordinances/', title: 'Municipal ordinances',
    desc: 'Gumaca municipal ordinances recorded from the National Administrative Register at the UP Law Center, with exact titles, dates and links.',
    body: `${pageHead(t('nav_ordinances'), t('ordinances_intro'))}
<div class="wrap">
<section class="callout"><h2>${t('ordinances_register_heading')}</h2>
<p>${t('ordinances_register_total')} <time datetime="${registerChecked}">${fmtDate(registerChecked)}</time>. ${t('ordinances_page_shows')} <strong>${ordinances.length}</strong> ${t('records')}. ${t('ordinances_titles_exact')} ${t('ordinances_held_review')}</p>
<p>${ext('https://naro.law.upd.edu.ph/search?q=Gumaca', t('ordinances_search_register'))} · <a href="${href('tasks/')}">${t('ordinances_backlog_link')}</a></p></section>
<ul class="cards" data-filter-list>${items}</ul>
<p class="note">${t('ordinances_caution')}</p>
</div>`,
  });
}

/* ---------- Known issues ---------- */
layout({
  p: 'known-issues/', title: 'Known issues on the official website',
  desc: 'Problems and fixes on gumaca.gov.ph, with links to the pages checked and dates of the checks.',
  noindex: false,
  body: `${pageHead(t('issues_title'), t('issues_intro'))}
<div class="wrap"><ol class="tasks">${issues.map((i) => `<li id="${i.id}"><strong>${esc(i.title)}</strong>
<p>${esc(i.what)}</p><p class="small"><strong>${t('issues_why')}</strong> ${esc(i.why)}</p>
<p class="small"><strong>${t('issues_where')}</strong> ${ext(i.where, esc(hostOf(i.where) + new URL(i.where).pathname))} · ${t('issues_checked')} ${fmtDate(i.retrieved)}</p></li>`).join('')}</ol>
<p class="note">${t('issues_note')} <a href="${href('maintain/#corrections')}">${t('footer_report')}</a>.</p></div>`,
});

/* ---------- Search ---------- */
layout({
  p: 'search/', title: 'Search', noindex: true,
  desc: 'Search services, offices, hotlines, documents and ordinances on Better Gumaca.',
  body: `${pageHead(t('search_results'))}<div class="wrap">${searchBox('s-q')}
<p class="count" role="status" aria-live="polite" data-search-count></p><ul class="results" data-search-results></ul>
<noscript><p>${t('search_need_js')}</p><ul class="results">${index.map(record => `<li><a href="${href(record.u)}">${esc(record.t)}</a></li>`).join('')}</ul></noscript>
<p class="muted" data-search-none hidden>${t('search_none')}</p></div>`,
});

/* ---------- About ---------- */
layout({
  p: 'about/', title: 'About',
  desc: 'What Better Gumaca is, what it is not, how its information is sourced and verified, and how it relates to the official municipal website and the BetterLGU community.',
  body: `${pageHead(t('nav_about'))}<div class="wrap prose">
<h2>${t('about_what')}</h2><p>${t('about_intro')}</p>
<h2>${t('about_is_not')}</h2>
<ul>
<li>${t('about_not_official_before')} ${ext(site.official_site, t('home_gumaca_official'))}${t('about_not_official_after')}</li>
<li>${t('about_no_services')}</li>
<li>${t('about_no_seal')}</li>
<li>${t('about_province_before')} ${ext('https://quezon.gov.ph/', t('about_quezon_government'))}${t('about_province_after')}</li>
</ul>
<h2>${t('about_handled')}</h2>
<ul>
<li>${t('about_primary_sources')}</li><li>${t('about_office_contact')}</li>
<li>${t('about_record_sources')}</li><li>${t('about_nothing_invented')}</li>
<li>${t('about_not_found')}</li><li>${t('about_needs_review')}</li><li>${t('about_verified')}</li>
</ul>
<h2>${t('about_why')}</h2>
<p>${t('about_why_text_before')} <a href="${href('known-issues/')}">${t('nav_issues')}</a> ${t('about_why_text_after')}</p>
<h2>${t('about_relation')}</h2>
<p>${t('about_relation_before')} ${ext('https://lgu.bettergov.ph/', 'BetterLGU')} ${t('about_relation_after')} ${fmtDate(site.last_data_update)} ${t('about_relation_middle')}</p>
<h2>${t('about_languages')}</h2><p>${t('about_languages_text')}</p>
<h2>${t('about_privacy')}</h2>
<p>${t('about_privacy_text')} ${t('no_tracking')}</p>
${tricycleRemovalContact ? `<p>${t('tricycles_removal_sentence')}</p>` : ''}${showTricycles ? `<p>${t('tricycles_note_no_github')}</p>` : ''}
<h2>${t('about_corrections')}</h2>
<p>${t('about_corrections_before')} <a href="${href('maintain/#corrections')}">${t('footer_report')}</a>. ${t('about_corrections_middle')} <a href="mailto:${esc(site.official_contact.email)}">${esc(site.official_contact.email)}</a>.</p>
</div>`,
});

/* ---------- Maintain ---------- */
layout({
  p: 'maintain/', title: 'Maintaining this site',
  desc: 'How volunteers verify, update, cite and retire records on Better Gumaca, the review cadence for each content area, and how to report a correction.',
  body: `${pageHead(t('maintain_heading'), t('maintain_intro'))}<div class="wrap prose">
<h2 id="verify">${t('maintain_verify')}</h2>
<ol><li>${t('maintain_verify_1')}</li><li>${t('maintain_verify_2')}</li><li>${t('maintain_verify_3')}</li>
<li>${t('maintain_verify_4')}</li></ol>
<h2 id="status">${t('maintain_status')}</h2>
<ul>${Object.entries(STATUS).map(([k, v]) => `<li><strong>${t(v[0])}</strong> (<code>${k}</code>): ${t(v[1])}</li>`).join('')}</ul>
<h2 id="cadence">${t('maintain_cadence')}</h2>
<p>${t('maintain_cadence_intro')}</p>
<ul class="plain">${Object.entries(site.review_cadence).map(([k, v]) => `<li><strong>${t(`cadence_${k}`)}</strong>: ${v} ${t('days')}</li>`).join('')}</ul>
<p>${t('maintain_cadence_note')}</p>
<h2 id="update">${t('maintain_update')}</h2>
<ol><li>${t('maintain_update_1')}</li>
<li>${t('maintain_update_2')} <code>{ "date": "YYYY-MM-DD", "by": "your-handle", "change": "what changed and why" }</code>.</li>
<li>${t('maintain_update_3')}</li><li>${t('maintain_update_4')}</li></ol>
<h2 id="retire">${t('maintain_retire')}</h2><p>${t('maintain_retire_text')}</p>
<h2 id="charters">${t('maintain_charter')}</h2><p>${t('maintain_charter_text')}</p>
<h2 id="privacy">${t('maintain_privacy')}</h2><p>${t('maintain_privacy_text')}</p>${tricycleRemovalContact ? `<p>${t('maintain_tricycle_removal')}</p>` : ''}
<h2 id="corrections">${t('maintain_corrections')}</h2>
<p>${site.repo_url ? `${ext(`${site.repo_url.replace(/\/+$/, '')}/issues/new`, t('correction_issue_link'))}.` : t('maintain_no_repo')} ${t('maintain_corrections_after')}</p>
<h2>${t('maintain_open_work')}</h2><p>${t('maintain_open_work_before')} <a href="${href('tasks/')}">${t('footer_tasks')}</a> ${t('maintain_open_work_middle')} <a href="${href('known-issues/')}">${t('nav_issues')}</a>.</p>
</div>`,
});

/* ---------- Tasks ---------- */
layout({
  p: 'tasks/', title: 'Research backlog',
  desc: 'Prioritised list of information Better Gumaca still needs, where to look for it, and how much work each item is.',
  body: `${pageHead(t('tasks_title'), t('tasks_intro'))}
<div class="wrap"><ol class="tasks">${tasks.map((k) => `<li><span class="badge ${k.priority === 'P1' ? 'badge-warn' : 'badge-muted'}">${k.priority}</span> <strong>${esc(k.title)}</strong>
<p>${esc(k.why)}</p><p class="small"><strong>${t('tasks_where')}</strong> ${esc(k.where)}</p><p class="small"><strong>${t('tasks_effort')}</strong> ${esc(k.effort)}</p></li>`).join('')}</ol></div>`,
});

/* ---------- 404 ---------- */
layout({
  p: '404.html', title: 'Page not found', desc: 'Page not found.', noindex: true,
  body: `<div class="wrap missing">
    <img src="${href('assets/logo-primary.svg')}" width="130" height="130" alt="">
    <h1>${t('not_found_title')}</h1>
    <p>${t('not_found_lead')} <a href="${href('')}">${t('not_found_home')}</a>.</p>
    ${searchBox('missing-q', 'quick_search')}
  </div>`,
});

/* ---------- write ---------- */
fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(path.join(DIST, 'assets'), { recursive: true });
for (const { p, html } of pages) {
  const file = p.endsWith('.html') ? path.join(DIST, p) : path.join(DIST, p, 'index.html');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
}
for (const asset of ['styles.css', 'app.js', 'menu.js', 'map.css', 'map.js', 'fonts', 'logo-primary.svg', 'logo-small.svg', 'logo-icon.svg', 'logo-reversed.svg']) {
  fs.cpSync(path.join(ROOT, 'src', asset), path.join(DIST, 'assets', asset), { recursive: true });
}
fs.writeFileSync(path.join(DIST, 'assets/i18n.json'), JSON.stringify(i18n));
fs.writeFileSync(path.join(DIST, 'search-index.json'), JSON.stringify(index));
fs.writeFileSync(path.join(DIST, '.nojekyll'), '');
fs.writeFileSync(path.join(DIST, 'robots.txt'), `User-agent: *\nAllow: /\n${SITE_URL ? `Sitemap: ${SITE_URL}/sitemap.xml\n` : ''}`);
if (SITE_URL) {
  const urls = pages.filter((x) => !x.p.endsWith('.html') && x.p !== 'search/' && x.p !== 'tricycles/').map(({ p }) => {
    const modified = p === 'transparency/' ? latestDisclosure?.retrieved : site.last_data_update;
    return `<url><loc>${SITE_URL}/${p}</loc>${modified ? `<lastmod>${modified}</lastmod>` : ''}</url>`;
  }).join('');
  fs.writeFileSync(path.join(DIST, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`);
}
fs.writeFileSync(path.join(ROOT, 'docs/RESEARCH-BACKLOG.md'),
  `# Research backlog\n\nGenerated from \`data/tasks.json\` by \`npm run build\`. Edit the JSON, not this file.\n\n` +
  tasks.map((k, i) => `${i + 1}. **[${k.priority}] ${k.title}**\n   - Why: ${k.why}\n   - Where to look: ${k.where}\n   - Effort: ${k.effort}\n`).join('\n'));
console.log(`Built ${pages.length} pages and ${index.length} search entries into dist/ (base ${BASE})`);
