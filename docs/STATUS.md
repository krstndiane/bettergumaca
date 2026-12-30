# Status

Kept by the Lead. Last updated 2026-12-30.

| ID | Owner | State | Blockers or notes |
| --- | --- | --- | --- |
| O1 | Diane | Done | [Pull request 621](https://github.com/jmacj/better-lgu-directory/pull/621), updated 2026-12-30 to Work in Progress with the repo link. Waiting for the directory's review |
| O2 | Diane | Done | Published to `krstndiane/bettergumaca` at Diane's request, 2026-12-30 |
| L1 | Lead | Done locally | Goes out with Diane's first push |
| S1 | Site | Done | Merged to local `main` 2026-12-30 with Diane's approval |
| S2 | Site | Done, one test left | Merged to local `main` 2026-12-30. A failed check on GitHub can only be seen after the first push |
| D1 | Data | Checked, waiting for O4 | 8 hotlines, 17 offices. All 15 hotline numbers matched the official page on 2026-12-30. Reviewers: is the PESO office phone also a staff member's own number? |
| D2 | Data | Part checked, part blocked | 17 new services, all matched. MCRO (20) and RHU (25) wait for the charter PDFs |
| D5 | Data | Checked, waiting for O4 | 120 of 122, all matched the register on 2026-12-30. The attached PDFs were not opened |
| O3 | Diane | Part done | Directory row updated in pull request 621. Left: connect Vercel |
| S3 | Site | Merged | Officials page: 12 records, checked by the Site agent at 360px and 1280px; Lead reviewed the phone screenshot |
| S4 | Site | Merged | Budget page with 40 projects, amounts with their source labels, filter, English and Filipino |
| D3 | Data | Merged, waiting for O4 | 12 officials, notes corrected. Reviewers confirm the current holders of the Castillo and Marquez seats |
| D4 | Data | Checked and merged, waiting for O4 | 40 projects, all matched on 2026-12-30. COA would not open. See [SEARCH-LOG.md](SEARCH-LOG.md) |
| D2b | Data | Checked and merged, waiting for O4 | 13 Engineering Office services, all matched the charter |
| D2c | Data | Checked and merged, waiting for O4 | 8 planning services and 1 human resources service |
| S5 | Site | Part done | Tricycle fixes, Filipino text, and layout, keyboard and contrast checks (S7) done. Link check 2026-12-30: 121 of 204 links opened; 83 returned 403, all on gumaca.gov.ph, which refuses automated requests, so check those by hand. Left: real phones, Safari, screen reader |
| C1 | Checker | Up to date | Done: D1, D2, D2b, D2c, D3, D4, D5 |
| S7 | Brand (Codex, GPT-6.3 Astra) | Merged | Approved by Diane 2026-12-30: new look, homepage, zoomable barangay map with cards, 59 barangay pages. Tested in Chrome; not on real phones |
| D6 | Data | Merged, names decided by Diane | All 59 codes and all 2015 and 2020 counts match PSA (2026-12-30). Five names are written differently: PSA has San Diego Poblacion, San Diego, Marcelo H. Del Pilar, Mataas Na Bundok, San Juan De Jesus. PSA's 2015 and 2020 files support 8 poblacion barangays; the municipal town profile says nine without naming them. No official source found for the fort watching over Lamon Bay. |
| P1 | Diane | Live | Public preview at <https://krstndiane.github.io/bettergumaca/>, published at Diane's request 2026-12-30, before the O4 review. Run the manual "Deploy to GitHub Pages" workflow to update it, when Diane asks |
| D8, S8, D9, S9 | Data, Brand | Merged and live | 2024 census counts, names, review labels, tower text. The municipality now marks 9 of 20 disclosure categories Published (2026-12-30); shown with links. The cash advances file lists named people, so only the official page is linked |
| D10 | Data | Merged, not live yet | Public to-do list, updates and hotline notes corrected. No phone numbers changed |
| S10 | Brand (Codex, GPT-6.3 Astra) | Working | Refine the whole interface at Diane's request. Diane sees a preview before it is merged or published |
| D7 | Data | Merged | The Engineering Office is now in the official directory and both sitemap links work |
| O4, O5 | Diane | Waiting | C1; then D1, D2, D3, S5. Diane is arranging people to check the records against sources before deployment |
| T1 | Diane | On hold | Tentative, Diane 2026-12-30. Consent form is ready if it goes ahead |
| T2 | Site | On hold | Built and tested with made-up records. S7 hides the page and its wording unless a private list is supplied |
| B1 | Budget | Waiting | O5 |

## Deviations from the plan

- **GitHub handle.** The plan's `@diadonquixote` returned 404 on GitHub on 2026-12-30. Diane confirmed `@krstndiane`.
- **Deploy workflow.** The November build deploys to GitHub Pages on every push to `main`; the plan uses Vercel. S2 made that workflow manual-only.
- **Existing `verified` records.** The November import marked records `verified` without a person's check. Diane's O4 pass should cover them too, hotlines first.
- **Two data sessions.** D1 (`hotlines.json`, `offices.json`) and D2 (`services.json`) run together because they share no files.
- **Ordinance count.** The plan says 129. That is a keyword search total: 122 issuances of the Sangguniang Bayan of Gumaca plus 7 of other bodies, checked 2026-12-30.

## Decisions

Diane asked the Lead on 2026-12-30 to do what is best for now. Until the reviewers say otherwise:

- Officials: keep both Castillo and Marquez as the official page lists them, marked `needs-review`.
- Ordinances: leave out the two about named health workers' leave credits; include the two cockpit franchises, which are public grants. Keep the loan resolution (3419) and the memorial marker ordinance (3461), which name people in public roles.
- A phone number that may have been personal was removed from the files and from the git history before the first push.
- Project amounts: the sources print approved budgets and project costs, not contract amounts. `projects.json` gets two more fields, `published_amount` (the exact printed figure) and `published_amount_label` (what the source calls it). `contract_amount` stays null unless a source gives one. Amounts are never described as money spent, and never added up.
- PhilGEPS "Awarded" is the status of a notice, not the progress of the works. The site must say so.
- Tricycle page (Diane, 2026-12-30): list any willing driver or TODA dispatcher who signs the consent form. Show name or nickname, number, TODA, body number, parking spot, barangays served, days and hours, night trips, and the date last confirmed. No home addresses, licence numbers or photos. No bookings and no promise of a ride.
- The tricycle list is a private file supplied only when the site is built for publishing. It is never committed. Without it, the page explains that no one is listed yet. Removal requests are acted on right away.

## Empty searches

See [SEARCH-LOG.md](SEARCH-LOG.md).
