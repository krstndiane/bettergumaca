# Status

Kept by the Lead. Last updated 2026-12-30.

| ID | Owner | State | Blockers or notes |
| --- | --- | --- | --- |
| O1 | Diane | Done | [Pull request 621](https://github.com/jmacj/better-lgu-directory/pull/621) opened 2026-12-30 by the Lead at Diane's request. Waiting for the directory's review. Move the row to Work in Progress within 30 days of the merge |
| O2 | Diane | Done | Published to `krstndiane/bettergumaca` at Diane's request, 2026-12-30 |
| L1 | Lead | Done locally | Goes out with Diane's first push |
| S1 | Site | Done | Merged to local `main` 2026-12-30 with Diane's approval |
| S2 | Site | Done, one test left | Merged to local `main` 2026-12-30. A failed check on GitHub can only be seen after the first push |
| D1 | Data | Merged | 8 hotlines, 17 offices. The 2 new hotlines and 3 new offices still need a Checker |
| D2 | Data | Part merged, part blocked | 17 new services. MCRO (20) and RHU (25) wait for the charter PDFs. Follow-up edits need a Checker |
| D5 | Data | Merged, not checked | 118 of 122. Add the two cockpit franchises (3394, 3622). Checker was stopped before reporting |
| O3 | Diane | Waiting | O2 |
| S3 | Site | Merged, not reviewed on screen | Officials page builds; phone and desktop layout not tested by the Lead |
| S4 | Site | Stopped | Budget page half-written, not in this repository |
| D3 | Data | Merged, notes to fix | The Castillo note wrongly says the source page prints only "Member". Reword both seat notes neutrally |
| D4 | Data | Stopped | Nothing saved |
| D2b | Data | Stopped | Engineering Office charter, nothing saved. Planning and human resources charters also open |
| S5 | Site | Waiting | S3, S4. Also replace the fixed "of 129" text on the Ordinances page and in `README.md`, and label resolutions as resolutions |
| C1 | Checker | Stopped | See D1, D2, D3 and D5 |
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
- A phone number that may have been personal was removed from the files and from the git history before the first push.

## Empty searches

None logged yet.
