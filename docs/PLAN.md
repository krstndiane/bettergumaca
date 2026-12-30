# Better Gumaca architecture plan

Dec 30, 2026 · Dia Aviles. Markdown copy of the owner's PDF; agent prompts are condensed in `AGENTS.md`. Where the live project differs from this plan, see "Deviations" in `STATUS.md`.

## Decision: launch the November build, add the budget portal beside it

Launch from the static site built in November 2026 rather than restart from a React template. The BetterLGU guide allows a portal built from scratch, and this one already has 13 pages, tested on phone and desktop sizes.

| | Keep the November build | Rebrand the Better Los Baños template |
| --- | --- | --- |
| Stack | Node script, plain HTML, CSS and JS | React 19, Vite, Tailwind, Cloudflare D1, Meilisearch |
| Work before launch | Fill data gaps, test links, deploy | Install, strip Los Baños data, rebuild 13 pages, retest |
| To add a record | Edit one JSON file | Edit JSON, or the database for legislation |
| Upkeep | No packages to patch | Packages, search service and database |
| Main weakness | Fewer BetterLGU volunteers know it | More to maintain for one person |

Move to a template if any becomes true: two or more regular contributors want React, ordinances need full-text search, or the site needs logins or forms. The JSON files carry over unchanged.

## System architecture

Two static sites share one front door, with no server, database or login.

- **Main site:** official sources (gumaca.gov.ph; UP Law Center register; COA, DBM, PhilGEPS, DILG) → research and entry (Claude drafts, a person checks each source, one pull request per change) → `data/`, the source of truth → `validate.mjs` stops bad records, `build.mjs` writes plain HTML → Better Gumaca on Vercel. Pages work without JavaScript; search runs in the browser.
- **Budget:** BetterGov Budget API (enacted 2020 to 2026, 2027 proposal and House bill; read-only, no key) → transparency-portal fork (`portal.config.ts` sets the area, each exclusion has a reason, `npm run check` tests the API) → budget portal on Vercel, linked from the Budget page, later on a `budget.` subdomain.
- Residents read and search with no account. Corrections return as GitHub issues.

Hosting is free on Vercel, with a preview link per pull request. If the budget portal or its API goes down, services and hotlines stay up.

## Data model: every fact carries its source

Each section is one JSON file. The validator stops the build when a record breaks the rules.

| File in `data/` | Holds | In the November build | Recheck every |
| --- | --- | --- | --- |
| `offices.json` | Offices, heads, hours, contacts | 14 | 90 days |
| `services.json` | Fees, processing time, requirements | 14, of which 6 are complete | 90 days |
| `hotlines.json` | Emergency numbers | 6 | 30 days |
| `documents.json` | Files with a working link | 10 | 90–120 days |
| `transparency.json` | The 20 mandated disclosure categories | 20; 9 published, 1 partly, 10 "To be published" on 2026-12-30 | 90–120 days |
| `ordinances.json` | Number, exact title, dates | 4 of 129 in the UP Law Center register | To set |
| `officials.json` (new) | Mayor, vice mayor, Sangguniang Bayan | 0 | 90 days, and after each election |
| `projects.json` (new) | Local projects, cost, status, contractor | 0 | 90 days |

All records share the trust fields `id`, `source_org`, `source_label`, `source_url`, `retrieved`, `status`, `note` and `history`.

### Publishing rules

- Claude may collect and draft records. A person opens the source and compares it before the status becomes `verified`.
- Official titles, fees and numbers are copied exactly, never paraphrased.
- "Not found" is never written as "does not exist".
- Only official work contacts are published. No home addresses, personal numbers or resident data.
- Exception (Diane, 2026-12-30): tricycle drivers and TODA dispatchers who sign a consent form. Their list is kept outside this repository. See `docs/STATUS.md`.
- gumaca.gov.ph showed automated fetches a false "under construction" page in November, so read it in a real browser.

### Shared fields for the two new files

Both also carry the trust fields. In every file, `status` means how well the record was checked.

| File | Fields |
| --- | --- |
| `officials.json` | `id`, `name`, `position`, `body`, `term_start`, `term_end`, `office_id` |
| `projects.json` | `id`, `title`, `location`, `implementing_office`, `contractor`, `contract_amount`, `fund_source`, `start_date`, `target_completion`, `project_status`, `url` |

A value the source does not give is `null`, never a guess.

## Pages

| Page | Question it answers | Work left |
| --- | --- | --- |
| Home | Where do I go for this? | Add links to Officials and Budget |
| Services | What do I bring, pay and wait for? | Transcribe about 50 services from 5 Citizen's Charter PDFs |
| Offices | Who handles this, and when are they open? | Recheck contacts |
| Hotlines | Who do I call now? | Confirm the BFP landline, printed with one digit too many |
| Officials | Who represents me? | New page; the council roster was never completed |
| Transparency | What must the LGU publish, and has it? | Recheck all 20 categories |
| Budget and projects | What public money names Gumaca? | New page, linked to the budget portal |
| Ordinances | What are the local rules? | Copy exact titles for the other 125 |
| Known issues, About, Maintain | Can I trust this, and how do I fix it? | Add the public repo link |

Keep a "Not an official government website" line on every page, and do not use the municipal seal as the logo.

## Budget portal: a separate fork, linked from the main site

BetterGov's transparency-portal is an MIT-licensed React app with no backend that reads the free Budget API.

- **Setup:** fork it, run `npm run setup`, choose Gumaca, then `npm run check` against the live API.
- **Address:** its own Vercel project, later a `budget.` subdomain. The directory calls this type "Integrated".
- **Matching:** projects are found by the town name in their titles. One whose title omits "Gumaca" is missed, so say so on the page.
- **Exclusions:** remove wrong matches one by one, each with a reason.
- **Wording:** amounts are published budget lines, not money spent. Keep the API's disclaimers visible. Never add the 2027 proposal and the House bill together.

This does not replace the municipality's own annual budget, which must come from the LGU, DBM, COA or a freedom of information request.

## Phases and gates

1. **Claim Gumaca** in the BetterLGU directory. A Planned row unchanged for over 30 days can be opened for adoption, so publish the repo within that window.
2. **Publish the repo.** Gate: the preview site builds from GitHub with no validation errors.
3. **Fill the gaps residents feel most.** Recheck contacts, transcribe charters, complete officials, fix links, search DILG, DBM, COA and PhilGEPS, and have a native speaker review the Filipino. Gate: every hotline is rechecked, and no published record lacks a source.
4. **Launch.** Test on a low-end phone and keyboard only. Gate: someone has agreed to the 30-day hotline check.
5. **Add the budget portal**, link it, and add it to the directory's `BUDGET.md` as Integrated.
6. **Keep it alive.** Recruit a Gumaca-based co-maintainer, compare notes with the Lopez and Atimonan maintainers, review all data every quarter.

## Agent team: one owner per folder

| Role | Runs on | Owns | May edit | Never does |
| --- | --- | --- | --- | --- |
| Owner | Diane | Final source checks, merges, accounts | Everything | |
| Lead | Claude | Task order, prompts, reviews | `docs/`, `AGENTS.md`, `CLAUDE.md` | Write site code or data |
| Data | Claude, with a browser | Finding and copying official records | `data/` | Mark a record `verified` |
| Site | Codex | Pages, styles, build and validation scripts | `src/`, `scripts/`, `.github/`, `README.md` | Change facts in `data/` |
| Budget | Codex, in its own repo | The transparency-portal fork | `portal.config.ts` | Touch the main repo |
| Checker | Claude, new session each time | Comparing records with sources | Nothing | Fix what it finds |

Start with Lead, Data and Site. Add Checker before the first data merge, and Budget after launch. Only Diane pushes to `main`, opens directory pull requests, deploys, buys a domain or contacts anyone.

## Task assignments

Tasks whose "Needs" are finished can run at the same time.

| ID | Task | Owner | Needs | Done when |
| --- | --- | --- | --- | --- |
| O1 | Claim Gumaca in the directory | Diane | | Pull request is open |
| O2 | Create the `bettergumaca` repo from the November build, with a license | Diane | | `npm run build` passes |
| L1 | Write `AGENTS.md` and `CLAUDE.md` with the shared rules | Lead | O2 | Both files are merged |
| S1 | Add the two new files, empty, and teach the validator their fields | Site | L1 | A bad test record fails the build |
| S2 | Run validation on every pull request; add a corrections issue template | Site | L1 | A bad pull request shows a failed check |
| O3 | Connect Vercel and update the directory row to Work in Progress | Diane | O2 | Preview link works |
| D1 | Recheck all hotlines and office contacts | Data | L1 | Every record has a new `retrieved` date |
| D2 | Transcribe the 5 Citizen's Charter PDFs, one per pull request | Data | L1 | Each service has a fee, time and requirements, or a note saying why not |
| D3 | Fill `officials.json` | Data | S1 | Full council listed, or gaps noted |
| D4 | Search DILG, DBM, COA and PhilGEPS for Gumaca | Data | S1 | Finds are recorded; empty searches are logged in `docs/` by the Lead |
| D5 | Copy exact ordinance titles from the UP Law Center register | Data | L1 | Every title matches the register |
| S3 | Build the Officials page | Site | S1 | Works with 0 records and with a full list |
| S4 | Build the Budget and projects page | Site | S1 | Works with 0 records and explains why |
| S5 | Fix links, 360px layout, keyboard use and contrast | Site | S3, S4 | Link report and accessibility checks are clean |
| C1 | Check each data pull request | Checker | Any D task | Report lists every mismatch |
| O4 | Compare records with sources, mark `verified`, merge | Diane | C1 | No unverified hotline is live |
| O5 | Launch and update the directory row to Active | Diane | D1, D2, D3, S5, O4 | Site is public |
| B1 | Fork and configure the budget portal | Budget | O5 | Every match is kept or excluded with a reason |

D5 can continue after launch.

### Task prompt format

Task ID and title · Branch · Goal, in one sentence · Files you may edit · Files to read first · Sources to use · Steps · Done when · Report back with

## Risks

| Risk | Response |
| --- | --- |
| Someone else registers Gumaca first | Open the Planned pull request before more building |
| A wrong hotline harms someone | 30-day recheck, date shown beside each number |
| Readers think the site is official | Notice on every page, no seal, link to gumaca.gov.ph |
| One maintainer burns out | Co-maintainer, and overdue badges that show stale data |
| Funding with political ties | Take no money from candidates, parties, or Gumaca's elected officials and their immediate families |

Citizen report forms stay out of the first release: they need bot protection and would mean handling personal data. GitHub issues cover corrections.

## Open decisions

- License: decided 2026-12-30, MIT for code and CC BY 4.0 for original text
- Maintainer: `@krstndiane`, confirmed 2026-12-30. Who is the second person?
- Domain: buy at launch, or stay on the free address for now?
