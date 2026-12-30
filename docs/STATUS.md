# Status

Kept by the Lead. Last updated 2026-12-30.

| ID | Owner | State | Blockers or notes |
| --- | --- | --- | --- |
| O1 | Diane | Done | [Pull request 621](https://github.com/jmacj/better-lgu-directory/pull/621) opened 2026-12-30 by the Lead at Diane's request. Waiting for the directory's review. Move the row to Work in Progress within 30 days of the merge |
| O2 | Diane | Nearly done | Imported, licensed and builds locally. Left: push |
| L1 | Lead | Done locally | Goes out with Diane's first push |
| S1 | Site | Done | Merged to local `main` 2026-12-30 with Diane's approval |
| S2 | Site | Done, one test left | Merged to local `main` 2026-12-30. A failed check on GitHub can only be seen after the first push |
| D1 | Data | Checked, fixes in progress | On `data-d1-contacts`. All 11 hotline numbers matched. Approved by Diane 2026-12-30 and now being applied: remove the second PESO number, add QUEZELCO I and Gumaca Water District. Also adding HRMO, BAC and MPDC |
| D2 | Data | Part checked, part blocked | On `data-d2-charters`. Checker matched all 17 records' facts; note fixes and dead links in progress. MCRO (20) and RHU (25) wait for the PDFs |
| D5 | Data | Lead reviewed, being checked | On `data-d5-ordinances`: 118 of 122 recorded. Diane decides on 4 entries whose titles name individuals |
| O3 | Diane | Waiting | O2 |
| S3, S4 | Site | Assigned | Continues on `site-s1-s2` |
| D3 | Data | Lead reviewed, being checked | On `data-d3-officials`: mayor, vice mayor, 10 members. The Castillo and Marquez seats may have changed after the November 2026 barangay and SK elections; Diane to confirm. Term dates not found in an official source |
| D4 | Data | Ready, queued | Start when a data session is free |
| D2b | Data | Assigned | Engineering Office charter, 12 services, on `data-d2-charters`. Added by the Lead; not one of the plan's 5 |
| S5 | Site | Waiting | S3, S4. Also replace the fixed "of 129" text on the Ordinances page and in `README.md`, and label resolutions as resolutions |
| C1 | Checker | D1 and D2 done; D3, D5 running | Records added or changed after a check need another one: D1 additions, D2 follow-ups, D2b |
| O4, O5 | Diane | Waiting | C1; then D1, D2, D3, S5. Diane is arranging people to check the records against sources before deployment |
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
- Ordinances: leave out the two about named health workers' leave credits; include the two cockpit franchises, which are public grants.
- Before the first push, clear the removed PESO number from the unpublished git history, once all agents have finished.

## Empty searches

None logged yet.
