# Better Gumaca

An independent, community-maintained civic information portal for the **Municipality of Gumaca, Quezon, Philippines**.

> **This is not the official website of the Municipality of Gumaca**, and it is not endorsed by it. The official site is <https://gumaca.gov.ph/> and it is the authority on everything here. Better Gumaca does not provide any government service; it describes services and links to the official pages. It uses no municipal seal, logo or visual identity.

## What it does

The official website publishes a lot, but it is organised office by office. A resident who wants to know what a Mayor's Clearance costs, what to bring, or which number to call has to open several pages. Better Gumaca puts those facts in one searchable place, shows the source and last-checked date for each one, and says plainly what has not been published yet.

**Status: Phase 1 complete, not deployed.** Nothing has been published, no domain registered, no pull request opened, and nobody contacted.

## What is in it (checked 2026-11-18)

| Section | Records | Notes |
| --- | --- | --- |
| Services | 14 | 6 with exact fees, processing times and requirements; 5 charter-level entries linking to PDFs not yet transcribed |
| Offices | 14 | Heads, locations, hours, phones, emails. Includes two offices missing from the official directory page |
| Hotlines | 6 | MDRRMO (KALASAG), PNP, BFP, Municipal Health Office, Coast Guard, District Hospital |
| Transparency | 20 | Every mandated disclosure category, with the status the Municipality itself reports |
| Documents | 10 | Citizen's Charters and downloadable forms |
| Ordinances | 4 | From the UP Law Center register, which lists 129 Gumaca issuances in total |
| Known issues | 7 | Broken links and gaps found on the official site |

### Two findings worth knowing

1. **No financial documents are published.** The official Transparency Seal page lists all 20 mandated categories — annual budget, procurement plans, bid results, fund utilisation, statements of receipts and expenditures — as "To be published". That is the Municipality's own stated status, and the transparency page reproduces it and points to DILG, DBM, COA, PhilGEPS and the FOI portal instead. This project makes no accusation about it.
2. **Two sitemap links are broken.** The sitemap's "Philippines Transparency Seal" link redirects to a news article, and its "Town Profile" link returns a 404. The Municipal Engineering Office is missing from the offices directory and is reachable only through a path containing `__trashed`. All are recorded on the Known issues page with the date checked.

## Stack, and why

The repository was empty, so there were no conventions to inherit.

The BetterLGU templates ([Better Solano](https://github.com/BetterSolano/bettersolano), [Better Los Baños](https://github.com/BetterLosBanos/betterlb), [Better Local Gov](https://github.com/iyanski/betterlocalgov)) are all React + TypeScript, which was the stated preference. **They could not be used here: the build environment has no access to the npm registry, so no template could be installed, run or tested.** Shipping an untested scaffold would be worse than shipping something that demonstrably works.

So this is a zero-dependency static site: a Node build script renders `data/*.json` into plain HTML, CSS and a small progressive-enhancement script.

| | Chosen: zero-dependency Node + static HTML | Alternative: React + TypeScript template |
| --- | --- | --- |
| Installable here | Yes, nothing to install | No, registry unreachable |
| Volunteer barrier | Edit a JSON file | Node toolchain, npm install, framework knowledge |
| Supply chain | No dependencies to patch | Dozens of transitive dependencies |
| Works without JS | Fully | Usually needs hydration or SSR setup |
| Community familiarity | Lower | Higher; matches other BetterLGU portals |

**If you prefer a template later**, the content is already portable: `data/*.json` is plain structured data with no framework coupling. Run `npm create vite@latest` on a machine with network access, drop the JSON files in, and keep the same field names. The data model in `docs/ARCHITECTURE.md` is the contract.

## Quick start

Needs Node 18 or newer. Nothing to install.

```bash
npm run build      # validates data/, then writes the site to dist/
npm run preview    # serves dist/ at http://localhost:4173/
npm run validate   # data checks only
npm run check-links  # tests every external link (needs internet), writes reports/
```

## Project layout

```
data/        Source of truth: one JSON file per section
src/         styles.css, app.js (optional enhancement), i18n.json (English + Filipino)
scripts/     build.mjs, validate.mjs, check-links.mjs, serve.mjs
docs/        Architecture, maintenance guide, research backlog, directory draft
dist/        Build output (not committed)
```

## Content rules

- **Primary sources first:** the official municipal website, then DILG, DBM, COA, PhilGEPS and the UP Law Center. News articles and social posts are not recorded as data.
- Every record carries `source_org`, `source_label`, `source_url`, `retrieved`, `status` and an editorial `history`.
- **Nothing is invented.** No official, fee, processing time, date, contact detail or barangay detail appears unless a cited source states it.
- Only verified fields are published. Charter PDFs that have not been read are linked, never summarised from guesswork.
- **"Not found" is not "does not exist."** The Assessor's Charter is marked `not-found` with a note saying the page states it is pending upload.
- Conflicts are shown, not resolved silently. The BFP landline is published exactly as the official page prints it, flagged `needs-review` because it has one digit more than the other landlines.
- Paraphrased titles are never published as if exact: 125 of the 129 register ordinances were left out for this reason.

Statuses are `verified`, `needs-review`, `outdated` and `not-found`. `npm run validate` enforces that every `needs-review` and `not-found` record explains itself.

## Maintenance

Read [docs/MAINTAINING.md](docs/MAINTAINING.md), also published at `/maintain/`. Review cadence is set per content type in `data/site.json`: hotlines every 30 days, offices and services every 90, documents every 120. Records past their interval show a "Due for recheck" badge and the validator warns.

## Accessibility and privacy

Semantic HTML, one `h1` per page, labelled form controls, visible 3px focus outlines, 44px minimum tap targets on phone numbers, a keyboard-reachable scrollable table, and no horizontal scrolling at 360px. Tested in headless Chrome at 360px and 1280px. The site sets no cookies, loads no third-party resources, and collects no personal data; only the language choice is stored in the browser.

## Deployment

Set `BASE_PATH` when serving from a sub-path and `SITE_URL` for canonical links and a sitemap.

| Host | Settings |
| --- | --- |
| **GitHub Pages** | `.github/workflows/deploy.yml` is included; enable Pages with source "GitHub Actions" |
| **Netlify** | Build `npm run build`, publish `dist` |
| **Cloudflare Pages / Vercel** | Framework "None"/"Other", build `npm run build`, output `dist` |
| **Custom domain** | Build with `SITE_URL=https://your-domain` and no `BASE_PATH` |

## BetterLGU directory

Gumaca was not listed on 2026-11-18. See [docs/BETTERLGU-DIRECTORY-DRAFT.md](docs/BETTERLGU-DIRECTORY-DRAFT.md) for a draft **Planned** row and the registration steps. Recheck the live directory first; the page was truncated when read.

## License

Pick one before publishing — MIT for the code and CC BY 4.0 for original text is the usual pairing, and the BetterLGU template guidance suggests MIT. Documents linked from here remain the property of their publishers.
