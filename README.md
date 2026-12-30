# Better Gumaca

An independent, community-maintained civic information portal for the **Municipality of Gumaca, Quezon, Philippines**.

> **This is not the official website of the Municipality of Gumaca**, and it is not endorsed by it. The official site is <https://gumaca.gov.ph/> and it is the authority on everything here. Better Gumaca does not provide any government service; it describes services and links to the official pages. It uses no municipal seal, logo or visual identity.

## What it does

The official website publishes a lot, but it is organised office by office. A resident who wants to know what a Mayor's Clearance costs, what to bring, or which number to call has to open several pages. Better Gumaca puts those facts in one searchable place, shows sources and last-checked dates for public records, and shows which disclosures the Municipality marks as published or pending.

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
| Transparency | 20 | Municipal posting status for each category, with document links in 9 categories |
| Budget and projects | 40 | 2 DILG SubayBAYAN projects and 38 PhilGEPS notices. Amounts are labelled “Total Project Cost” or “Approved Budget for the Contract” as published. They do not show money spent |
| Documents | 10 | Citizen's Charters and forms. Five Charter links returned 404 on 2026-12-30, and the Assessor’s Charter was pending upload |
| Ordinances | 120 | Ordinances and resolutions, from the 122 Gumaca issuances in the UP Law Center register |
| Known issues | 7 | Four open issues and three fixes on the official site |

### Two findings worth knowing

1. **The Municipality links to the annual budget and audit reports.** On 2026-12-30, its [Transparency Seal page](https://gumaca.gov.ph/transparency-seal/) marked 9 of 20 categories “Published”. The 20% Development Fund plan was also posted, with utilization reports still to come. The remaining 10 categories were marked “To be published”. The links include the 2026 Annual Budget and audit reports for 2023, 2024 and 2025. The linked files still need review.
2. **Both sitemap links and the Engineering Office directory entry are fixed.** On 2026-12-30, the [official sitemap](https://gumaca.gov.ph/sitemap/) led to the Transparency Seal and Town Profile pages. The [offices directory](https://gumaca.gov.ph/offices-and-departments/) listed the [Municipal Engineering Office](https://gumaca.gov.ph/gumaca-engineering-office/). Older bookmarks to `/transparency/` and `/town-profile-2/` still led to a news post and a 404, respectively.

## How it works

A Node script renders `data/*.json` into static HTML. Residents can read the records and follow the source links with JavaScript disabled. JavaScript adds search, filters, the language switch and map controls. The build has no external dependencies.

## Quick start

Needs Node 18 or newer. Nothing to install.

```bash
npm run build      # validates data/, then writes the site to dist/
npm run preview    # serves dist/ at http://localhost:4173/
npm run validate   # data checks only
npm run check-links  # checks selected office, service, document and ordinance links online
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

Semantic HTML, one `h1` per page, labelled form controls, visible 3px focus outlines, 44px minimum tap targets on phone and text links, a disclosure table that stacks each row on narrow screens, and no horizontal scrolling at 360px. Tested in headless Chrome at 360px and 1280px. The site sets no cookies, loads no third-party resources, and does not ask visitors for personal information. The private tricycle list must never be committed. Only the language choice is stored in the browser.

## Deployment

Set `BASE_PATH` when serving from a sub-path and `SITE_URL` for canonical links and a sitemap.

| Host | Settings |
| --- | --- |
| **GitHub Pages** | `.github/workflows/deploy.yml` is a manual workflow. Only Diane deploys the preview |
| **Netlify** | Build `npm run build`, publish `dist` |
| **Cloudflare Pages / Vercel** | Framework "None"/"Other", build `npm run build`, output `dist` |
| **Custom domain** | Build with `SITE_URL=https://your-domain` and no `BASE_PATH` |

## BetterLGU directory

[Pull request #621](https://github.com/jmacj/better-lgu-directory/pull/621) is open and awaiting review. It proposes listing Better Gumaca as **Work in Progress** with a link to this repository.

## License

Code is under the [MIT License](LICENSE). Original text is under [CC BY 4.0](LICENSE-CONTENT.md). Documents quoted or linked from here remain the property of their publishers.

The map uses boundaries and codes from NAMRIA and PSA via OCHA COD-AB (CC BY-IGO) and simplified shapes from [faeldon/philippines-json-maps](https://github.com/faeldon/philippines-json-maps) (MIT). [Fraunces](src/fonts/fraunces-LICENSE.txt) and [DM Sans](src/fonts/dm-sans-LICENSE.txt) are bundled under the SIL Open Font License 1.1. See [LICENSE-CONTENT.md](LICENSE-CONTENT.md) for third-party credits and license details.
