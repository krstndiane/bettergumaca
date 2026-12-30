# Better Gumaca

An independent, community-maintained civic information portal for the **Municipality of Gumaca, Quezon, Philippines**.

> **This is not the official website of the Municipality of Gumaca**, and it is not endorsed by it. The official site is <https://gumaca.gov.ph/> and it is the authority on everything here. Better Gumaca does not provide any government service; it describes services and links to the official pages. It uses no municipal seal, logo or visual identity.

## What it does

The official website publishes a lot, but it is organised office by office. A resident who wants to know what a Mayor's Clearance costs, what to bring, or which number to call has to open several pages. Better Gumaca puts those facts in one searchable place, shows sources and last-checked dates for public records, and says plainly what has not been published yet.

**Status: work in progress. A public preview is at <https://krstndiane.github.io/bettergumaca/>.** Most records are marked `needs-review` and still need a person to compare them with their sources.

**The tricycle directory is on hold and is not built by default.** The build includes it only when `TRICYCLE_LIST_FILE` points to a private file outside the repository. Each driver or TODA dispatcher must sign a consent form, and each listing must show when the contact details were last confirmed.

## What is in it (updated 2026-12-30)

| Section | Records | Notes |
| --- | --- | --- |
| Services | 53 | From office pages and Citizen's Charters. Civil Registrar and Rural Health Unit services are grouped by office because their Charter PDF links returned 404s |
| Offices | 17 | Heads, locations, hours, phones, emails |
| Barangays | 59 | All `needs-review`. The map and barangay pages use Philippine Statistics Authority (PSA) population counts for 2024, 2020 and 2015, the PSA’s 2020 census file for the town proper list and Wikidata for the fort location. See [sources and credits](data/barangays.json) |
| Officials | 12 | Mayor, vice mayor and Sangguniang Bayan |
| Hotlines | 8 | MDRRMO (KALASAG), PNP, BFP, Municipal Health Office, Coast Guard, District Hospital, QUEZELCO I, Water District |
| Transparency | 20 | Every mandated disclosure category, with the status the Municipality itself reports |
| Budget and projects | 40 | 2 DILG SubayBAYAN projects and 38 PhilGEPS notices. Amounts are labelled “Total Project Cost” or “Approved Budget for the Contract” as published. They do not show money spent |
| Documents | 10 | Citizen's Charters and downloadable forms |
| Ordinances | 120 | Ordinances and resolutions, from the 122 Gumaca issuances in the UP Law Center register |
| Known issues | 7 | Broken links and gaps found on the official site |

### Two findings worth knowing

1. **All 20 municipal disclosure categories were marked "To be published".** That was the status on the Municipality's Transparency Seal page when checked on 2026-11-18. Better Gumaca reproduces those labels and links to DILG, DBM, COA, PhilGEPS and the FOI portal.
2. **Two links on the official sitemap failed when checked on 2026-11-18.** "Philippines Transparency Seal" redirected to a news article and "Town Profile" returned a 404. Better Gumaca now lists the Municipal Engineering Office and its permit services. The office record was updated on 2026-12-30 using the [official Engineering Office page](https://gumaca.gov.ph/gumaca-engineering-office/).

## Stack, and why

The repository was empty, so there were no conventions to inherit.

The BetterLGU templates ([Better Solano](https://github.com/BetterSolano/bettersolano), [Better Los Baños](https://github.com/BetterLosBanos/betterlb), [Better Local Gov](https://github.com/iyanski/betterlocalgov)) are all React + TypeScript, which was the stated preference. **They could not be used here: the build environment has no access to the npm registry, so no template could be installed, run or tested.** Shipping an untested scaffold would be worse than shipping something that demonstrably works.

A Node build script renders `data/*.json` into a static site with plain HTML, CSS and optional JavaScript. The build has no external dependencies.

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
src/         styles.css, app.js, menu.js, i18n.json (English and Filipino)
             map.css and map.js (interactive map), logo-*.svg (site logos)
src/fonts/   Local Fraunces and DM Sans font files and their licenses
scripts/     build.mjs, validate.mjs, check-links.mjs, serve.mjs
             barangays.mjs builds the map and individual barangay pages
docs/        Architecture, maintenance guide, research backlog, directory draft
dist/        Build output (not committed)
```

## Content rules

- **Primary sources first:** the official municipal website, then DILG, DBM, COA, PhilGEPS and the UP Law Center. News articles and social posts are not recorded as data.
- Most public records carry `source_org`, `source_label`, `source_url`, `retrieved`, `status` and an editorial `history`. Barangay records share a source list in [data/barangays.json](data/barangays.json). On December 30, 2026, an automated check compared barangay names, codes and census counts with PSA records. A person still needs to confirm them.
- **Nothing is invented.** Official facts are copied from cited sources. Unread Charter PDFs are linked without a summary.
- **"Not found" is not "does not exist."** The Assessor's Charter is marked `not-found` with a note saying the page states it is pending upload.
- Conflicts are shown, not resolved silently. The two offices that list pre-marriage counseling give different fees, and both records say so.
- Paraphrased titles are never published as if exact.

Statuses are `verified`, `needs-review`, `outdated` and `not-found`. `npm run validate` enforces that every `needs-review` and `not-found` record explains itself.

## Maintenance

Read [docs/MAINTAINING.md](docs/MAINTAINING.md), also published at `/maintain/`. Review cadence is set per content type in `data/site.json`: hotlines every 30 days, offices and services every 90, documents every 120. Records past their interval show a "Due for recheck" badge and the validator warns.

## Accessibility and privacy

Semantic HTML, one `h1` per page, labelled form controls, visible 3px focus outlines, 44px minimum tap targets on phone and text links, a keyboard-reachable scrollable table, and no horizontal scrolling at 360px. Tested in headless Chrome at 360px and 1280px. The site sets no cookies, loads no third-party resources, and does not ask visitors for personal information. The private tricycle list must never be committed. Only the language choice is stored in the browser.

## Deployment

Set `BASE_PATH` when serving from a sub-path and `SITE_URL` for canonical links and a sitemap.

| Host | Settings |
| --- | --- |
| **GitHub Pages** | `.github/workflows/deploy.yml` is included; enable Pages with source "GitHub Actions" |
| **Netlify** | Build `npm run build`, publish `dist` |
| **Cloudflare Pages / Vercel** | Framework "None"/"Other", build `npm run build`, output `dist` |
| **Custom domain** | Build with `SITE_URL=https://your-domain` and no `BASE_PATH` |

## BetterLGU directory

[Pull request #621](https://github.com/jmacj/better-lgu-directory/pull/621) is open and awaiting review. It proposes listing Better Gumaca as **Work in Progress** with a link to this repository.

## License

Code is under the [MIT License](LICENSE). Original text is under [CC BY 4.0](LICENSE-CONTENT.md). Documents quoted or linked from here remain the property of their publishers.

The map uses boundaries and codes from NAMRIA and PSA via OCHA COD-AB (CC BY-IGO) and simplified shapes from [faeldon/philippines-json-maps](https://github.com/faeldon/philippines-json-maps) (MIT). [Fraunces](src/fonts/fraunces-LICENSE.txt) and [DM Sans](src/fonts/dm-sans-LICENSE.txt) are bundled under the SIL Open Font License 1.1. See [LICENSE-CONTENT.md](LICENSE-CONTENT.md) for third-party credits and license details.
