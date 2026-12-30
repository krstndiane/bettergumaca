// Static site generator for Better Gumaca. No dependencies: Node 18+.
// Usage: node scripts/build.mjs   (env: BASE_PATH=/repo-name/  SITE_URL=https://example.org)
import fs from 'node:fs';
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
const i18n = read('src/i18n.json');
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
  verified: ['Verified', 'ok', 'Copied from the cited official page on the date checked.'],
  'needs-review': ['Needs review', 'warn', 'Something about this record looks wrong or incomplete. See the note.'],
  outdated: ['Outdated', 'warn', 'A newer version is known to exist.'],
  'not-found': ['Not found', 'muted', 'The source names this but no file or value was available on the date checked. It does not mean none exists.'],
};
const badge = (s) => `<span class="badge badge-${STATUS[s][1]}" title="${esc(STATUS[s][2])}">${esc(STATUS[s][0])}</span>`;
const cadence = (r) => {
  const kind = r.id.split('-')[0];
  const limit = ({ hotline: site.review_cadence.hotlines, office: site.review_cadence.offices, svc: site.review_cadence.services, doc: site.review_cadence.documents, ts: site.review_cadence.transparency, official: site.review_cadence.officials, project: site.review_cadence.projects })[kind] || site.stale_after_days;
  return daysSince(r.retrieved) > limit;
};
const staleFlag = (r) => (cadence(r) ? `<span class="badge badge-warn">${t('due_recheck')}</span>` : '');

function provenance(r) {
  const trail = r.history.map((h) => `<li><time datetime="${h.date}">${h.date}</time>, ${esc(h.by)}: ${esc(h.change)}</li>`).join('');
  return `<details class="prov"><summary>${t('source_details')}</summary><dl>
<dt>${t('source')}</dt><dd>${esc(r.source_org || '')}${r.source_org ? ' — ' : ''}${ext(r.source_url, esc(r.source_label))}</dd>
<dt>${t('last_checked')}</dt><dd><time datetime="${r.retrieved}">${fmtDate(r.retrieved)}</time></dd>
<dt>${t('status')}</dt><dd>${badge(r.status)}</dd>
<dt>${t('trail')}</dt><dd><ul>${trail}</ul></dd></dl></details>`;
}

/* ---------- layout ---------- */
const NAV = [['', 'nav_home'], ['services/', 'nav_services'], ['offices/', 'nav_offices'], ['officials/', 'nav_officials'], ['budget/', 'nav_budget'], ['hotlines/', 'nav_hotlines'], ['tricycles/', 'nav_tricycles'], ['transparency/', 'nav_transparency'], ['documents/', 'nav_documents'], ['ordinances/', 'nav_ordinances'], ['about/', 'nav_about']];
const favicon = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='6' fill='%23145a52'/%3E%3Cpath d='M9 8h8a5 5 0 0 1 2 9.6A5 5 0 0 1 17 24H9z' fill='none' stroke='%23fff' stroke-width='2.4' stroke-linejoin='round'/%3E%3C/svg%3E";
const pages = [];

function layout({ p, title, desc, body, noindex, hideCorrectionLink = false }) {
  const full = p === '' ? `${site.name} — ${site.tagline}` : `${title} · ${site.name}`;
  const url = SITE_URL ? `${SITE_URL}/${p}` : '';
  const nav = NAV.map(([np, k]) => `<li><a href="${href(np)}"${np === p ? ' aria-current="page"' : ''}>${t(k)}</a></li>`).join('');
  pages.push({
    p, html: `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(full)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="theme-color" content="#145a52">
<meta property="og:site_name" content="${esc(site.name)}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(full)}">
<meta property="og:description" content="${esc(desc)}">
${url ? `<meta property="og:url" content="${esc(url)}">\n<link rel="canonical" href="${esc(url)}">` : ''}
<meta name="twitter:card" content="summary">
<meta name="twitter:title" content="${esc(full)}">
<meta name="twitter:description" content="${esc(desc)}">
${noindex ? '<meta name="robots" content="noindex">' : ''}
<link rel="icon" href="${favicon}">
<link rel="stylesheet" href="${href('assets/styles.css')}">
<script>window.BQ_BASE=${JSON.stringify(BASE)};</script>
<script src="${href('assets/app.js')}" defer></script>
</head>
<body>
<a class="skip" href="#main">${t('skip')}</a>
<div class="banner" role="note"><p>${t('banner')} <a href="${esc(site.official_site)}" rel="noopener noreferrer">${t('banner_link')}</a></p></div>
<header class="site-header">
  <div class="wrap bar">
    <a class="brand" href="${href('')}"><span class="mark" aria-hidden="true">BG</span><span>${esc(site.name)}</span></a>
    <button class="lang" type="button" data-lang-toggle ${ta('lang_label', 'aria-label')}><span data-i18n="lang_toggle">${esc(EN.lang_toggle)}</span></button>
  </div>
  <nav class="wrap" ${ta('menu', 'aria-label')}><ul class="nav">${nav}</ul></nav>
</header>
<main id="main" tabindex="-1">
${body}
</main>
<footer class="site-footer">
  <div class="wrap">
    <p>${t('footer_about')}</p>
    <p><a href="${href('maintain/')}">${t('footer_maintain')}</a>${hideCorrectionLink ? '' : ` · <a href="${href('maintain/#corrections')}">${t('footer_report')}</a>`} · <a href="${href('tasks/')}">${t('footer_tasks')}</a> · <a href="${href('known-issues/')}">${t('nav_issues')}</a> · ${ext(site.official_site, 'gumaca.gov.ph')}</p>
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

/* ---------- Home ---------- */
const topics = [
  ['services/', 'nav_services', services.length, 'Fees, requirements and processing times, with the office that handles each'],
  ['offices/', 'nav_offices', offices.length, 'Heads, locations, phone numbers and emails in one list'],
  ['officials/', 'nav_officials', officials.length, null, 'topic_officials'],
  ['budget/', 'nav_budget', projects.length, null, 'topic_budget'],
  ['hotlines/', 'nav_hotlines', hotlines.length, 'Disaster, police, fire, health, coast guard and hospital numbers'],
  ['tricycles/', 'nav_tricycles', tricycles.length, null, 'topic_tricycles'],
  ['transparency/', 'nav_transparency', transparency.length, 'What the Municipality must publish, and what is published so far'],
  ['documents/', 'nav_documents', documents.length, "Citizen's Charters and downloadable forms"],
  ['ordinances/', 'nav_ordinances', ordinances.length, 'Municipal ordinances filed with the UP Law Center'],
];
const cards = topics.map(([p, k, n, d, dk]) => `<li class="card"><h3><a href="${href(p)}">${t(k)}</a></h3><p>${dk ? t(dk) : esc(d)}</p><p class="meta">${n === 0 ? t(k === 'nav_budget' ? 'budget_no_records' : k === 'nav_tricycles' ? 'tricycles_empty_title' : 'no_records') : `${n} ${t('records')}`}</p></li>`).join('');
const feeServices = services.filter((s) => s.fee);
layout({
  p: '', title: site.name,
  desc: `An independent, community-maintained guide to public information from the Municipality of Gumaca, Quezon: services and fees, offices, emergency hotlines, documents, transparency records and consent-based tricycle contacts.`,
  body: `<section class="hero"><div class="wrap">
<h1>${t('hero_title')}</h1><p class="lead">${t('hero_lead')}</p>
<form class="search" action="${href('search/')}" method="get" role="search"><label for="home-q">${t('search_label')}</label>
<div class="row"><input id="home-q" name="q" type="search" ${ta('search_placeholder', 'placeholder')} autocomplete="off"><button type="submit">${t('search_button')}</button></div></form>
</div></section>
<div class="wrap">
<section aria-labelledby="em-h" class="callout urgent"><h2 id="em-h">${t('emergency')}</h2>
<ul class="hot-inline">${hotlines.slice(0, 3).map((h) => `<li><strong>${esc(h.agency)}</strong> ${h.numbers.map((n) => `<a class="call" href="${tel(n)}">${esc(n)}</a>`).join(' ')}</li>`).join('')}</ul>
<p><a href="${href('hotlines/')}">${t('view_all')}</a></p></section>
<section aria-labelledby="topics-h"><h2 id="topics-h">${t('topics')}</h2><ul class="cards cols">${cards}</ul></section>
<div class="two">
<section aria-labelledby="rec-h"><h2 id="rec-h">${t('recent')}</h2><ul class="updates">${updates.map((u) => `<li><time datetime="${u.date}">${fmtDate(u.date)}</time><h3>${esc(u.title)}</h3><p>${esc(u.text)}</p>${ext(u.source_url, 'Source')}</li>`).join('')}</ul></section>
<section aria-labelledby="ds-h"><h2 id="ds-h">${t('data_status')}</h2><p>${t('data_status_text')}</p>
<ul class="plain">${Object.keys(STATUS).map((s) => { const n = [...offices, ...services, ...documents, ...hotlines].filter((r) => r.status === s).length; return n ? `<li>${badge(s)} ${n}</li>` : ''; }).join('')}</ul>
<p><strong>${feeServices.length}</strong> services have a published fee and processing time. <strong>${transparency.filter((x) => x.official_status === 'To be published').length}</strong> mandated disclosure categories are marked “To be published” by the Municipality.</p>
<p><a href="${href('tasks/')}">${t('footer_tasks')}</a> · <a href="${href('known-issues/')}">${t('nav_issues')}</a> · <a href="${href('maintain/')}">${t('footer_maintain')}</a></p>
<h3>${t('official_links')}</h3><ul class="plain">
<li>${ext(site.official_site, 'gumaca.gov.ph (official site)')}</li>
<li>${ext('https://gumaca.gov.ph/transparency-seal/', 'Official Transparency Seal page')}</li>
<li>${ext('https://www.foi.gov.ph/', 'Freedom of Information (national portal)')}</li>
<li>${ext('https://fdpp.dilg.gov.ph/', 'DILG Full Disclosure Policy Portal')}</li></ul>
</section></div>
</div>`,
});

/* ---------- Services ---------- */
{
  const items = services.map((s) => {
    addIdx(s.name, 'Service', 'services/', s.id, `${s.name} ${s.office} ${s.kind} ${(s.requirements || []).join(' ')} ${s.summary || ''}`);
    const req = (s.requirements || []).length
      ? `<div class="req"><h4>${t('what_to_bring')}</h4><ul>${s.requirements.map((r) => `<li>${esc(r)}</li>`).join('')}</ul></div>` : '';
    const facts = [s.fee ? [EN.fee, s.fee] : null, s.processing_time ? [EN.processing, s.processing_time] : null, [EN.office, s.office]].filter(Boolean);
    return `<li id="${s.id}" class="card" ${attrs(`${s.name} ${s.office} ${(s.requirements || []).join(' ')}`, { kind: s.kind, office: s.office })}>
<h3>${esc(s.name)}</h3>
<p class="meta">${esc(s.kind)} ${badge(s.status)}${staleFlag(s)}</p>
${s.summary ? `<p>${esc(s.summary)}</p>` : ''}
<dl class="facts">${facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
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
    body: `${pageHead(t('nav_services'), `Fees and processing times are copied from the office pages on the official website, which cite each office's ARTA Citizen's Charter. Where a charter has not been transcribed yet, this page says so and links to the PDF. Always confirm fees with the office before paying.`)}
<div class="wrap" data-filter-root><h2 class="sr">Filter and list</h2>${filterBar('sv', [{ attr: 'office', label: 'Office', options: services.map((s) => s.office) }, { attr: 'kind', label: 'Type', options: services.map((s) => s.kind) }])}
<ul class="cards" data-filter-list>${items}</ul>${noMatch}</div>`,
  });
}

/* ---------- Offices ---------- */
{
  const items = offices.map((o) => {
    addIdx(o.name, 'Office', 'offices/', o.id, `${o.name} ${o.short_name} ${o.head_name || ''} ${o.category} ${o.emails.join(' ')}`);
    const rows = [
      o.head_name ? [EN.head, `${esc(o.head_name)}${o.head_position ? ` <span class="muted">(${esc(o.head_position)})</span>` : ''}`] : null,
      o.location ? [EN.location, esc(o.location)] : null,
      o.office_hours ? [EN.hours, esc(o.office_hours)] : null,
      o.phones.length ? [EN.phone, o.phones.map((n) => `<a class="call" href="${tel(n)}">${esc(n)}</a>`).join(' ')] : null,
      o.emails.length ? [EN.email, o.emails.map((e) => `<a href="mailto:${esc(e)}">${esc(e)}</a>`).join('<br>')] : null,
      o.staff_count ? [EN.staff, `${o.staff_count} listed on the official page`] : null,
    ].filter(Boolean);
    return `<li id="${o.id}" class="card" ${attrs(`${o.name} ${o.short_name} ${o.head_name || ''}`, { category: o.category })}>
<h3>${esc(o.name)} <span class="acr">${esc(o.short_name)}</span></h3>
<p class="meta">${esc(o.category)} ${badge(o.status)}${staleFlag(o)}</p>
<dl class="facts wide">${rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${v}</dd></div>`).join('')}</dl>
${o.note ? `<p class="note">${esc(o.note)}</p>` : ''}
${o.charter_note ? `<p class="note">${esc(o.charter_note)}</p>` : ''}
<p class="links">${ext(o.official_page, t('official_page'))}${o.charter_url ? ext(o.charter_url, t('open_charter')) : ''}</p>
${provenance(o)}</li>`;
  }).join('');
  layout({
    p: 'offices/', title: 'Offices and officials',
    desc: 'Directory of Gumaca municipal offices with heads, locations, office hours, phone numbers and emails, copied from the official website.',
    body: `${pageHead(t('nav_offices'), 'Contact details are copied from each office page on the official website. The official directory page lists 12 offices; two more (General Services and Engineering) are published on the site but missing from it, and are included here.')}
<div class="wrap" data-filter-root><h2 class="sr">Filter and list</h2>${filterBar('of', [{ attr: 'category', label: 'Category', options: offices.map((o) => o.category) }])}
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
  const budgetCategories = transparency.filter((entry) => /budget/i.test(entry.document || ''));
  const budgetStatuses = [...new Set(budgetCategories.map((entry) => entry.official_status).filter(Boolean))];
  const budgetChecked = budgetCategories.map((entry) => entry.retrieved).filter(Boolean).sort().at(-1);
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
    const checkStatus = `<span class="badge badge-${STATUS[project.status][1]}">${t(projectStatusLabels[project.status])}</span>`;
    const searchText = [project.title, project.location, project.implementing_office, project.contractor, project.contract_amount, project.published_amount_label, project.published_amount, project.fund_source, project.project_status].filter(Boolean).join(' ');
    return `<li id="${esc(project.id)}" class="card" ${attrs(searchText)}>
<h3>${esc(project.title)}</h3><p class="meta">${t('budget_record_check_status')} ${checkStatus}${staleFlag(project)}</p>${facts}
${project.note ? `<p class="note">${esc(project.note)}</p>` : ''}${projectLink}
<p class="small">${t('source')}: ${esc(project.source_org)} — ${ext(project.source_url, esc(project.source_label))} · ${t('last_checked')}: <time datetime="${esc(project.retrieved)}">${fmtDate(project.retrieved)}</time></p>
${provenance(project)}</li>`;
  }).join('');
  const statusText = budgetStatuses.length ? budgetStatuses.map((status) => `“${esc(status)}”`).join(', ') : null;
  const empty = `<section class="empty-state" aria-labelledby="budget-empty-title"><h2 id="budget-empty-title">${t('budget_empty_title')}</h2>
${statusText && budgetChecked ? `<p>${t('budget_empty_status_lead')} ${statusText}.</p><p>${t('budget_empty_checked')} <time datetime="${esc(budgetChecked)}">${fmtDate(budgetChecked)}</time>.</p>` : `<p>${t('budget_no_transparency_status')}</p>`}
<p><a href="${href('transparency/')}">${t('budget_transparency_link')}</a> · ${ext(budgetCategories[0]?.source_url || 'https://gumaca.gov.ph/transparency-seal/', t('budget_transparency_source_link'))}</p></section>`;
  const portal = `<section class="callout" aria-labelledby="budget-portal-title"><h2 id="budget-portal-title">${t('budget_portal_heading')}</h2>
<p>${t('budget_portal_plan')}</p><p>${t('budget_portal_note')}</p></section>`;
  const list = projects.length ? `<div data-filter-root><h2 class="sr">${t('budget_filter_heading')}</h2>${filterBar('budget')}<ul class="cards cols" data-filter-list>${items}</ul>${noMatch}</div>` : empty;
  layout({
    p: 'budget/', title: EN.budget_title,
    desc: EN.budget_lead,
    body: `${pageHead(t('budget_title'), t('budget_lead'))}<div class="wrap" id="budget-page">${projects.length ? `<p class="note">${t('budget_amount_note')}</p>` : ''}${list}${portal}</div>`,
  });
}

/* ---------- Tricycle contacts ---------- */
{
  addIdx(EN.tricycles_title, 'Page', 'tricycles/', 'tricycles-page', EN.tricycles_lead);
  const roleLabels = { driver: 'tricycles_role_driver', dispatcher: 'tricycles_role_dispatcher' };
  const contactLabels = { call: 'tricycles_contact_call', text: 'tricycles_contact_text', both: 'tricycles_contact_both' };
  const items = tricycles.map((record) => {
    const fields = [
      [t('tricycles_toda'), { html: esc(record.toda) }],
      [record.role === 'driver' ? t('tricycles_body_number') : null, record.role === 'driver' ? { html: esc(record.body_number) } : null],
      [t('tricycles_parking_spot'), { html: esc(record.parking_spot) }],
      [t('tricycles_barangays'), { html: esc(record.barangays.join(', ')) }],
      [t('tricycles_days'), { html: esc(record.days.join(', ')) }],
      [t('tricycles_hours'), { html: esc(`${record.hours_from}–${record.hours_to}`) }],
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
  const removalContact = typeof site.tricycle_removal_contact === 'string' && site.tricycle_removal_contact.trim()
    ? `<section class="callout" aria-labelledby="tricycles-removal-contact"><h2 id="tricycles-removal-contact">${t('tricycles_removal_contact_heading')}</h2><p>${esc(site.tricycle_removal_contact)}</p></section>`
    : '';
  layout({
    p: 'tricycles/', title: EN.tricycles_title, desc: EN.tricycles_lead, noindex: true, hideCorrectionLink: true,
    body: `${pageHead(t('tricycles_title'), t('tricycles_lead'))}<div class="wrap" id="tricycles-page"><p class="note">${t('tricycles_note')}</p>${list}${removalContact}</div>`,
  });
}

/* ---------- Hotlines ---------- */
{
  const items = hotlines.map((h) => {
    addIdx(h.agency, 'Hotline', 'hotlines/', h.id, `${h.agency} ${h.office} ${h.numbers.join(' ')}`);
    return `<li id="${h.id}" class="card"><h3>${esc(h.agency)}</h3><p class="muted">${esc(h.office)}</p>
<p class="phones">${h.numbers.map((n) => `<a class="call" href="${tel(n)}"><span class="sr">${EN.call} </span>${esc(n)}</a>`).join('')}</p>
<p class="meta">${badge(h.status)}${staleFlag(h)}</p>${h.note ? `<p class="note">${esc(h.note)}</p>` : ''}${provenance(h)}</li>`;
  }).join('');
  layout({
    p: 'hotlines/', title: 'Emergency hotlines',
    desc: 'Emergency hotline numbers for Gumaca, Quezon: MDRRMO (KALASAG), police, fire, municipal health office, coast guard and the district hospital.',
    body: `${pageHead(t('nav_hotlines'), `Tap a number to call. Numbers are copied from the official Emergency Hotlines page, which says it is reviewed regularly but shows no date of last review. In a life-threatening emergency you can also dial 911.`)}
<div class="wrap"><h2 class="sr">Emergency numbers</h2><ul class="cards cols">${items}</ul>
<section class="callout"><h2>${t('general_enquiries')}</h2>
<p>${esc(site.official_contact.address)} · ${esc(site.official_contact.hours)}</p>
<p><a class="call" href="${tel(site.official_contact.mobile)}">${esc(site.official_contact.mobile)}</a> <a href="mailto:${esc(site.official_contact.email)}">${esc(site.official_contact.email)}</a></p>
<p class="small">From the official website's contact details, checked ${fmtDate(site.last_data_update)}.</p></section></div>`,
  });
}

/* ---------- Transparency ---------- */
{
  transparency.forEach((x) => addIdx(x.document, 'Transparency category', 'transparency/', x.id, `${x.document} ${x.mandate} ${x.frequency}`));
  const rows = transparency.map((x) => `<tr id="${x.id}"><td>${esc(x.document)}</td><td>${esc(x.frequency)}</td><td>${esc(x.mandate)}</td><td><span class="badge badge-warn">${esc(x.official_status)}</span></td></tr>`).join('');
  layout({
    p: 'transparency/', title: 'Transparency and public finance',
    desc: 'What the Municipality of Gumaca is required to publish under the Transparency Seal and the Full Disclosure Policy, the status of each category, and where else to look for the records.',
    body: `${pageHead(t('nav_transparency'), 'Philippine law requires every local government to publish certain financial documents. This page shows the full list and the status the Municipality itself reports for each one.')}
<div class="wrap">
<section class="callout urgent"><h2>What the Municipality reports</h2>
<p>On ${fmtDate(site.last_data_update)}, the official Transparency Seal page listed <strong>all ${transparency.length} mandated categories</strong> as <strong>“To be published”</strong>. No budget, procurement, fund-utilisation or audit document was available from the municipal website on that date.</p>
<p>This is the Municipality's own stated status, quoted from its page. It is not a finding of wrongdoing by this project, and it does not mean the records do not exist: they may be filed with national agencies, posted at the Municipal Hall, or available on request.</p>
<p>${ext('https://gumaca.gov.ph/transparency-seal/', 'Official Transparency Seal page')}</p></section>
<h2>Mandated categories</h2>
<div class="table-wrap" tabindex="0" role="region" aria-label="Mandated disclosure categories, scrollable table"><table><caption class="sr">Mandated disclosure categories and their status</caption>
<thead><tr><th scope="col">Document</th><th scope="col">Frequency</th><th scope="col">Mandate</th><th scope="col">Status reported by the Municipality</th></tr></thead>
<tbody>${rows}</tbody></table></div>
<h2>Where else to look</h2>
<ul class="plain">
<li>${ext('https://fdpp.dilg.gov.ph/', 'DILG Full Disclosure Policy Portal')} — where local governments upload the Full Disclosure documents listed above. Not yet searched for Gumaca.</li>
<li>${ext('https://www.dbm.gov.ph/index.php/about-the-transparency-seal', 'DBM Transparency Seal guidance')} — the national rule behind the first seven categories.</li>
<li>${ext('https://www.coa.gov.ph/', 'Commission on Audit')} — annual audit reports on municipal accounts. No Gumaca report has been located yet.</li>
<li>${ext('https://www.philgeps.gov.ph/', 'PhilGEPS')} — national procurement postings, including bid notices and awards.</li>
<li>${ext('https://www.foi.gov.ph/', 'Eiya, the national FOI portal')} — to request records that are not published.</li>
</ul>
<p class="note">Each of these is a research task, not a published result. Nothing from them is recorded on this site yet. See the <a href="${href('tasks/')}">research backlog</a>.</p>
</div>`,
  });
}

/* ---------- Documents ---------- */
{
  const items = documents.map((d) => {
    addIdx(d.title, 'Document', 'documents/', d.id, `${d.title} ${d.type} ${d.issuing_office} ${d.period || ''} ${d.summary || ''}`);
    return `<li id="${d.id}" class="card" ${attrs(`${d.title} ${d.type} ${d.issuing_office}`, { type: d.type, office: d.issuing_office })}>
<h3>${esc(d.title)}</h3>
<dl class="facts"><div><dt>Type</dt><dd>${esc(d.type)}</dd></div><div><dt>Issuing office</dt><dd>${esc(d.issuing_office)}</dd></div>
<div><dt>Date or period</dt><dd>${d.period ? esc(d.period) : 'Not stated at source'}</dd></div><div><dt>Format</dt><dd>${d.file_type ? esc(d.file_type) : 'No file available'}</dd></div></dl>
<p class="meta">${badge(d.status)}${staleFlag(d)}</p>
${d.summary ? `<p>${esc(d.summary)}</p>` : ''}
${d.note ? `<p class="note">${esc(d.note)}</p>` : ''}
<p class="links">${d.url ? ext(d.url, t('open_doc')) : `<span class="muted">${t('no_file')}</span>`}${ext(d.listed_at, t('official_page'))}</p>
<p class="small">${t('link_untested')}</p>
${provenance(d)}</li>`;
  }).join('');
  layout({
    p: 'documents/', title: 'Documents and forms',
    desc: "Citizen's Charters and downloadable forms published by Gumaca municipal offices, with issuing office, period and source link.",
    body: `${pageHead(t('nav_documents'), `These are the documents published on the official website. Budget, procurement and audit records are not among them; see the <a href="${href('transparency/')}">transparency page</a> for what is mandated and where else to look.`)}
<div class="wrap" data-filter-root><h2 class="sr">Filter and list</h2>${filterBar('dc', [{ attr: 'type', label: 'Type', options: documents.map((d) => d.type) }, { attr: 'office', label: 'Office', options: documents.map((d) => d.issuing_office) }])}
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
<dl class="facts"><div><dt>Date issued</dt><dd>${o.issued ? fmtDate(o.issued) : 'Not shown on the record'}</dd></div>
<div><dt>Date filed</dt><dd>${o.filed ? fmtDate(o.filed) : 'Not shown on the record'}</dd></div>
<div><dt>Registration</dt><dd>${esc(o.registration)}</dd></div></dl>
<p class="meta">${t(isResolution ? 'issuance_resolution' : 'issuance_ordinance')} ${badge(o.status)}</p>
<p class="note">${esc(o.note)}</p>
<p class="links">${ext(o.url, t('open_record'))}</p>${provenance(o)}</li>`;
  }).join('');
  const registerChecked = '2026-12-30';
  layout({
    p: 'ordinances/', title: 'Municipal ordinances',
    desc: 'Gumaca municipal ordinances recorded from the National Administrative Register at the UP Law Center, with exact titles, dates and links.',
    body: `${pageHead(t('nav_ordinances'), 'The Municipality does not publish its ordinances on its website. Local ordinances are filed with the Office of the National Administrative Register at the UP Law Center, and that is where these come from.')}
<div class="wrap">
<section class="callout"><h2>${t('ordinances_register_heading')}</h2>
<p>${t('ordinances_register_total')} <time datetime="${registerChecked}">${fmtDate(registerChecked)}</time>. ${t('ordinances_page_shows')} <strong>${ordinances.length}</strong> ${t('records')}. ${t('ordinances_titles_exact')} ${t('ordinances_held_review')}</p>
<p>${ext('https://naro.law.upd.edu.ph/search?q=Gumaca', t('ordinances_search_register'))} · <a href="${href('tasks/')}">${t('ordinances_backlog_link')}</a></p></section>
<ul class="cards" data-filter-list>${items}</ul>
<p class="note">Ordinance numbers can repeat or be reused in source records. Where the register shows something inconsistent, check the official copy before relying on it.</p>
</div>`,
  });
}

/* ---------- Known issues ---------- */
layout({
  p: 'known-issues/', title: 'Known issues on the official website',
  desc: 'Broken links, missing pages and gaps found on gumaca.gov.ph, recorded so residents can work around them and so the Municipality can fix them.',
  noindex: false,
  body: `${pageHead('Known issues on the official website', 'Recorded so residents can work around them, and so the findings are useful to the Municipality. These are observations about the website on the date checked, nothing more.')}
<div class="wrap"><ol class="tasks">${issues.map((i) => `<li id="${i.id}"><strong>${esc(i.title)}</strong>
<p>${esc(i.what)}</p><p class="small"><strong>Why it matters:</strong> ${esc(i.why)}</p>
<p class="small"><strong>Where:</strong> ${ext(i.where, esc(hostOf(i.where) + new URL(i.where).pathname))} · checked ${fmtDate(i.retrieved)}</p></li>`).join('')}</ol>
<p class="note">If you maintain the official site and any of these is wrong or already fixed, please say so and it will be corrected here. See <a href="${href('maintain/#corrections')}">how to report a correction</a>.</p></div>`,
});

/* ---------- Search ---------- */
layout({
  p: 'search/', title: 'Search', noindex: true,
  desc: 'Search services, offices, hotlines, documents and ordinances on Better Gumaca.',
  body: `${pageHead(t('search_results'))}<div class="wrap"><form class="search" action="${href('search/')}" method="get" role="search"><label for="s-q">${t('search_label')}</label>
<div class="row"><input id="s-q" name="q" type="search" ${ta('search_placeholder', 'placeholder')} autocomplete="off"><button type="submit">${t('search_button')}</button></div></form>
<p class="count" role="status" aria-live="polite" data-search-count></p><ul class="results" data-search-results></ul>
<noscript><p>${t('search_need_js')}</p></noscript>
<p class="muted" data-search-none hidden>${t('search_none')}</p></div>`,
});

/* ---------- About ---------- */
layout({
  p: 'about/', title: 'About',
  desc: 'What Better Gumaca is, what it is not, how its information is sourced and verified, and how it relates to the official municipal website and the BetterLGU community.',
  body: `${pageHead('About Better Gumaca')}<div class="wrap prose">
<h2>What this is</h2>
<p>Better Gumaca is a community-maintained guide to public information about the Municipality of Gumaca, Quezon. It collects what the Municipality already publishes — services and their fees, offices and their contact details, emergency numbers, documents — puts it in one searchable place, and shows where public facts came from and when someone last checked them. The tricycle directory is the exception: drivers and TODA dispatchers appear only with signed consent, and each entry shows when it was last confirmed.</p>
<h2>What this is not</h2>
<ul>
<li>It is <strong>not</strong> the official website of the Municipality of Gumaca and is not endorsed by it. The official site is ${ext(site.official_site, 'gumaca.gov.ph')}, and it is the authority on everything here.</li>
<li>It does not provide any government service. Every service listed here is delivered by a municipal office, and this site only describes it and links to the official page.</li>
<li>It does not use the Municipality's seal, logo or visual identity.</li>
<li>It is a municipal project. Provincial matters belong to the ${ext('https://quezon.gov.ph/', 'Provincial Government of Quezon')} and national matters to national agencies.</li>
</ul>
<h2>How information is handled</h2>
<ul>
<li>Primary sources first: the official municipal website, then national government sources such as DILG, DBM, COA, PhilGEPS and the UP Law Center.</li>
<li>Office contact details are published only when the office publishes them as a public channel. Tricycle drivers and TODA dispatchers are the exception: they are listed only with signed consent, and their details live in a separate private file.</li>
<li>Records copied from published sources carry a source link, issuing organisation, check date, status and editorial trail. Tricycle contacts instead show that the driver or dispatcher signed consent and when the details were last confirmed.</li>
<li>Nothing is invented. Where a source gives no date, no fee or no file, the record says so.</li>
<li>“Not found” is kept separate from “does not exist”.</li>
<li>Where sources disagree or something looks wrong, the record is marked <em>Needs review</em> and the problem is described rather than quietly resolved.</li>
<li>Facts copied from published sources are checked before they are described as verified. Tricycle contacts are published only with signed consent and a displayed last-confirmed date. Charter PDFs that have not been read are linked, not summarised.</li>
</ul>
<h2>Why it exists</h2>
<p>The official website publishes a good deal, but it is organised office by office. A resident who wants to know what a Mayor's Clearance costs, or which office to call, has to open several pages to find out. This site puts those facts in one searchable list, records the <a href="${href('known-issues/')}">broken paths</a> found along the way, and shows plainly what has not been published yet.</p>
<h2>Relation to BetterGov.ph</h2>
<p>This follows the ${ext('https://lgu.bettergov.ph/', 'BetterLGU')} model of independent, community-run local portals. On ${fmtDate(site.last_data_update)} the directory had no Gumaca entry. Other Quezon entries were Infanta and Pagbilao (Active) and Atimonan, Lucena City and Lopez (Work in Progress). Those are separate projects by other maintainers.</p>
<h2>Languages</h2>
<p>The interface switches between English and Filipino. Record data stays in the language of the source. The Filipino text still needs review by Filipino speakers.</p>
<h2>Privacy</h2>
<p>The site does not ask visitors to submit personal information. Tricycle driver and TODA dispatcher contact details are published only with signed consent and are supplied from a separate private file at build time; that file is never stored in this repository. People listed may ask to have their details corrected or removed at any time through the private contact shown on the tricycles page when it is set. Do not send removal requests to public GitHub issues. ${t('no_tracking')}</p>
<h2>Corrections</h2>
<p>See <a href="${href('maintain/#corrections')}">how to report a correction</a>. For a problem with the official information itself, contact the office concerned, or the Municipality at <a href="mailto:${esc(site.official_contact.email)}">${esc(site.official_contact.email)}</a>.</p>
</div>`,
});

/* ---------- Maintain ---------- */
layout({
  p: 'maintain/', title: 'Maintaining this site',
  desc: 'How volunteers verify, update, cite and retire records on Better Gumaca, the review cadence for each content area, and how to report a correction.',
  body: `${pageHead('Help maintain Better Gumaca', 'The rule is simple: copy what a primary source says, cite it, and record when you checked.')}<div class="wrap prose">
<h2 id="verify">Verifying a record</h2>
<ol><li>Open the source page itself — not a news article, a social post or a copied directory.</li>
<li>Check the record against it word for word: spelling, numbers, fees, dates.</li>
<li>Open the link. Note if it fails, needs a login or lands somewhere unexpected.</li>
<li>Set <code>retrieved</code> to today and add a line to <code>history</code>.</li></ol>
<h2 id="status">Status values</h2>
<ul>${Object.entries(STATUS).map(([k, v]) => `<li><strong>${v[0]}</strong> (<code>${k}</code>): ${esc(v[2])}</li>`).join('')}</ul>
<h2 id="cadence">Review cadence</h2>
<p>Different facts go stale at different speeds. A record past its interval shows a “Due for recheck” badge, and <code>npm run validate</code> warns about it.</p>
<ul class="plain">${Object.entries(site.review_cadence).map(([k, v]) => `<li><strong>${esc(k)}</strong>: every ${v} days</li>`).join('')}</ul>
<p>Officeholders and active advisories change fastest; charters and documents change slowly.</p>
<h2 id="update">Updating a record</h2>
<ol><li>Edit the matching file in <code>data/</code>.</li>
<li>Change the value, set <code>retrieved</code>, and append to <code>history</code>: <code>{ "date": "YYYY-MM-DD", "by": "your-handle", "change": "what changed and why" }</code>.</li>
<li>Run <code>npm run build</code>, which validates first.</li>
<li>Open a pull request naming the source URL.</li></ol>
<h2 id="retire">Retiring a record</h2>
<p>When something no longer exists, do not delete it silently. Set the status to <code>outdated</code>, explain in <code>note</code>, and keep the history. Remove a record only when it was wrong to begin with, and say so in the pull request.</p>
<h2 id="charters">Transcribing a Citizen's Charter</h2>
<p>This is the most valuable work available. For each service in the PDF, record the name, fee, processing time, requirements and office, with the PDF as <code>source_url</code> and the page number in <code>note</code>. Copy the fee exactly, including “Free” or “None”. If a charter lists a fee range, record the range, not a midpoint. Never estimate a processing time.</p>
<h2 id="privacy">What not to publish</h2>
<p>Publish office contact details only when the office itself publishes them as a public channel. The sole exception is contact details for tricycle drivers and TODA dispatchers who signed a consent form; keep that list in a separate private file, never in this repository. Do not publish home addresses, licence numbers, photos or other personal information about residents, and do not copy entire documents when a link will do. Corrections or removals from the tricycle list must use its private contact, not the public GitHub issue tracker.</p>
<h2 id="corrections">Reporting a correction</h2>
<p>${site.repo_url ? `${ext(`${site.repo_url.replace(/\/+$/, '')}/issues/new`, t('correction_issue_link'))}.` : 'The public repository is not published yet, so there is no issue tracker to link to. Once it is, set <code>repo_url</code> in <code>data/site.json</code> and this page will link to it.'} Include the page, what is wrong, and a link to the source that shows the right information. Please do not include personal details in a correction report.</p>
<h2>Open work</h2><p>See the <a href="${href('tasks/')}">research backlog</a> and the <a href="${href('known-issues/')}">known issues</a>.</p>
</div>`,
});

/* ---------- Tasks ---------- */
layout({
  p: 'tasks/', title: 'Research backlog',
  desc: 'Prioritised list of information Better Gumaca still needs, where to look for it, and how much work each item is.',
  body: `${pageHead('Research backlog', 'What is missing, where to look and roughly how much work it is. “Not yet searched” means exactly that.')}
<div class="wrap"><ol class="tasks">${tasks.map((k) => `<li><span class="badge ${k.priority === 'P1' ? 'badge-warn' : 'badge-ok'}">${k.priority}</span> <strong>${esc(k.title)}</strong>
<p>${esc(k.why)}</p><p class="small"><strong>Where to look:</strong> ${esc(k.where)}</p><p class="small"><strong>Effort:</strong> ${esc(k.effort)}</p></li>`).join('')}</ol></div>`,
});

/* ---------- 404 ---------- */
layout({
  p: '404.html', title: 'Page not found', desc: 'Page not found.', noindex: true,
  body: `${pageHead('Page not found', 'That page does not exist here.')}<div class="wrap"><p><a href="${href('')}">Go to the home page</a>, or use the menu above.</p></div>`,
});

/* ---------- write ---------- */
fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(path.join(DIST, 'assets'), { recursive: true });
for (const { p, html } of pages) {
  const file = p.endsWith('.html') ? path.join(DIST, p) : path.join(DIST, p, 'index.html');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
}
fs.copyFileSync(path.join(ROOT, 'src/styles.css'), path.join(DIST, 'assets/styles.css'));
fs.copyFileSync(path.join(ROOT, 'src/app.js'), path.join(DIST, 'assets/app.js'));
fs.writeFileSync(path.join(DIST, 'assets/i18n.json'), JSON.stringify(i18n));
fs.writeFileSync(path.join(DIST, 'search-index.json'), JSON.stringify(index));
fs.writeFileSync(path.join(DIST, '.nojekyll'), '');
fs.writeFileSync(path.join(DIST, 'robots.txt'), `User-agent: *\nAllow: /\n${SITE_URL ? `Sitemap: ${SITE_URL}/sitemap.xml\n` : ''}`);
if (SITE_URL) {
  const urls = pages.filter((x) => !x.p.endsWith('.html') && x.p !== 'search/' && x.p !== 'tricycles/').map((x) => `<url><loc>${SITE_URL}/${x.p}</loc><lastmod>${site.last_data_update}</lastmod></url>`).join('');
  fs.writeFileSync(path.join(DIST, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`);
}
fs.writeFileSync(path.join(ROOT, 'docs/RESEARCH-BACKLOG.md'),
  `# Research backlog\n\nGenerated from \`data/tasks.json\` by \`npm run build\`. Edit the JSON, not this file.\n\n` +
  tasks.map((k, i) => `${i + 1}. **[${k.priority}] ${k.title}**\n   - Why: ${k.why}\n   - Where to look: ${k.where}\n   - Effort: ${k.effort}\n`).join('\n'));
console.log(`Built ${pages.length} pages and ${index.length} search entries into dist/ (base ${BASE})`);
