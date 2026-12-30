# Status

Kept by the Lead. Last updated 2026-12-30.

| ID | Owner | State | Blockers or notes |
| --- | --- | --- | --- |
| O1 | Diane | **To do, first** | No Gumaca row or pull request found in `jmacj/better-lgu-directory` on 2026-12-30. Handle confirmed: `@krstndiane` |
| O2 | Diane | Partly done | November build imported and builds locally. License added. Left: push, after S2 is merged |
| L1 | Lead | Done locally | Goes out with Diane's first push |
| S1 | Site | Accepted | On `site-s1-s2`, waiting for Diane's merge. Lead retested good and bad records |
| S2 | Site | Accepted | On `site-s1-s2`. A failed check on GitHub can only be seen after the first push |
| D1 | Data | Lead reviewed, being checked | On `data-d1-contacts`. BFP landline is now printed as 042-317-6210, plus a second one. Diane decides: the second PESO number, adding QUEZELCO I and the Water District |
| D2 | Data | Part checked, part blocked | On `data-d2-charters`. Checker matched all 17 records' facts; note fixes and dead links in progress. MCRO (20) and RHU (25) wait for the PDFs |
| D5 | Data | Assigned | Not needed for launch |
| O3 | Diane | Waiting | O2 |
| S3, S4 | Site | Assigned | Continues on `site-s1-s2` |
| D3 | Data | Assigned | On `data-d3-officials`, based on `site-s1-s2` |
| D4 | Data | Ready, queued | Start when a data session is free |
| D2b | Data | Proposed | The Engineering Office's 46-page charter opens; not one of the plan's 5 |
| S5 | Site | Waiting | S3, S4 |
| C1 | Checker | D2 done, D1 assigned | One fresh session per data branch |
| O4, O5 | Diane | Waiting | C1; then D1, D2, D3, S5 |
| B1 | Budget | Waiting | O5 |

## Deviations from the plan

- **GitHub handle.** The plan's `@diadonquixote` returned 404 on GitHub on 2026-12-30. Diane confirmed `@krstndiane`.
- **Deploy workflow.** The November build deploys to GitHub Pages on every push to `main`; the plan uses Vercel. S2 makes that workflow manual-only.
- **Existing `verified` records.** The November import marked records `verified` without a person's check. Diane's O4 pass should cover them too, hotlines first.
- **Two data sessions.** D1 (`hotlines.json`, `offices.json`) and D2 (`services.json`) run together because they share no files.

## Empty searches

None logged yet.
