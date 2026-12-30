# Architecture, sitemap and data model

## Sitemap

```
/                  Home: emergency numbers first, search, topics, updates, data status
/services/         Services with fee, processing time, requirements, office (filterable)
/offices/          14 offices: head, location, hours, phone, email, charter link
/hotlines/         6 emergency numbers, tap to call, plus general enquiry details
/transparency/     The 20 mandated disclosure categories and where else to look
/documents/        Citizen's Charters and downloadable forms
/ordinances/       Ordinances from the UP Law Center register
/known-issues/     Broken links and gaps found on the official website
/search/           Client-side search across every record
/about/            Purpose, independence, sourcing, privacy
/maintain/         How to verify, update, cite and retire records
/tasks/            Research backlog with effort estimates
/404.html
```

Order follows resident urgency: emergencies first, then the task someone came to do (a service), then who to ask (an office), then scrutiny (transparency, documents, ordinances).

## Build

`scripts/build.mjs` reads `data/*.json` and `src/i18n.json` and renders every page to static HTML, so the site works with JavaScript disabled. `src/app.js` adds list filtering, site search and the language toggle on top. `scripts/validate.mjs` runs first in `npm run build` and fails the build on a data error.

No dependencies, no build cache, no server. The output is a folder of files.

## Data model

Every record in `offices`, `services`, `hotlines`, `documents`, `transparency` and `ordinances` carries these fields, enforced by the validator:

| Field | Meaning |
| --- | --- |
| `id` | Unique and stable; used as the page anchor (`/services/#svc-mayors-clearance`) |
| `source_org` | The organisation that published the fact |
| `source_label`, `source_url` | The most specific page that shows it |
| `retrieved` | `YYYY-MM-DD` the fact was last checked against that page |
| `status` | `verified`, `needs-review`, `outdated` or `not-found` |
| `note` | Plain-language caveat shown to readers; required for `needs-review` and `not-found` |
| `history[]` | Editorial trail of `{date, by, change}`, appended, never rewritten |

Section-specific fields:

- **offices**: `name`, `short_name`, `category`, `head_name`, `head_position`, `location`, `office_hours`, `phones[]`, `emails[]`, `charter_url`, `charter_note`, `official_page`, `staff_count`
- **services**: `name`, `office_id` (must match an office), `office`, `kind`, `fee`, `processing_time`, `requirements[]`, `summary`, `url`, `charter_url`
- **hotlines**: `agency`, `office`, `numbers[]`
- **documents**: `title`, `type`, `issuing_office`, `period`, `file_type`, `url` (null when none), `listed_at`, `summary`, `link_status`
- **transparency**: `document`, `frequency`, `mandate`, `official_status` — the status the Municipality itself reports
- **ordinances**: `number`, `title` (exact, never paraphrased), `issued`, `filed`, `registration`, `url`
- **site-issues**, **tasks**, **updates**, **site**: supporting lists and configuration

### Why `transparency` is its own section

Most civic portals show the documents they have. The useful thing in Gumaca is the opposite: showing the full list of what law requires and the fact that the Municipality reports every item as "To be published". The category list is the record, `official_status` is its value, and the page links to the national portals where the underlying records may exist. When a document does appear, it moves into `documents.json` and the category's status is updated.

### Review cadence

`site.review_cadence` sets a per-type interval (hotlines 30 days, offices and services 90, documents and transparency 90–120). A record past its interval shows a "Due for recheck" badge and the validator warns. Facts that change fastest are checked most often.

## Validation

`npm run validate` checks: unique ids, https sources, date sanity, valid statuses, required notes on `needs-review` and `not-found`, non-empty editorial trails, placeholder-looking text, Philippine phone number shapes, email shapes, `office_id` referential integrity, fees carrying a currency symbol or "Free", documents without a URL being marked `not-found`, truncated-looking ordinance titles, and missing translation keys.

It caught the odd BFP landline (`042-317-62100`, one digit longer than the other landlines) without anyone looking for it.

## Tradeoffs and limits

- **Copies, not live data.** The site shows what a page said on a date, and links to the source. There is no scraping at runtime and no automatic refresh; a human checks and records.
- **No backend, no forms, no personal data.** Corrections go through the repository's issue tracker once it exists, which keeps personal details out of this project entirely.
- **Client-side search** over a ~20 KB index. Fine into the thousands of records.
- **Language switching covers the interface only.** Record data stays in the language of its source, because translating a published fee or an ordinance title would mean rewriting a primary source.
- **Links are copied, not tested.** The build environment had no web access. `npm run check-links` writes a report for a human to act on; it never edits data.
- **Share previews are text only**, with no image, so nothing can look like official municipal branding.
