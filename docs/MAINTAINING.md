# Maintaining Better Gumaca

Published on the site at `/maintain/`. The rule: copy what a primary source says, cite it, record when you checked.

## Verifying a record

1. Open the source page itself — not a news article, a social post or a copied directory.
2. Compare the record word for word: spelling, numbers, fees, dates.
3. Open the link. Note if it fails, needs a login, or lands somewhere unexpected.
4. Set `retrieved` to today and append to `history`.

## Status values

| Status | Meaning |
| --- | --- |
| `verified` | Copied from the cited official page on the date checked. Not independently confirmed. |
| `needs-review` | Something looks wrong, conflicting or incomplete. The `note` must say what. |
| `outdated` | A newer version is known to exist. Keep the record and point to the newer one. |
| `not-found` | The source names it but no file or value was available. The `note` must say what was looked for. |

Never record "none exists" unless a responsible source says so. If you searched and found nothing, add a task to `data/tasks.json` saying what you searched and when.

## Review cadence

Set in `data/site.json`:

| Content | Interval | Why |
| --- | --- | --- |
| Hotlines | 30 days | A wrong emergency number is the most harmful error on this site |
| Offices, services | 90 days | Officeholders, fees and contact details change with appointments and ordinances |
| Documents, transparency | 90–120 days | Charters and disclosure postings change slowly |

Records past their interval show a "Due for recheck" badge and the validator warns. Rechecking means opening the source again, not just bumping the date.

## Updating a record

1. Edit the matching file in `data/`.
2. Change the value, set `retrieved`, and append to `history`:
   `{ "date": "2026-12-01", "by": "your-handle", "change": "Fee raised to ₱150 per the updated charter, page 4." }`
3. Run `npm run build` (it validates first).
4. Open a pull request naming the source URL.

## Adding a record

Copy an existing record in the same file, give it a new unique `id`, fill every field. Leave `summary` empty unless you have read the document. Where a source gives no date or fee, use `null` — never a guess, never "N/A" standing in for a real value.

## Retiring a record

Do not delete silently. Set `status` to `outdated`, explain in `note`, keep the history. Delete only something that was wrong to begin with, and say so in the pull request.

## Transcribing a Citizen's Charter

The highest-value work available, and the main P1 task. For each service in the PDF record the name, fee, processing time, requirements, and office, with the PDF as `source_url` and the page number in `note`.

- Copy fees exactly, including "Free" and "None". A charter range stays a range; never average it.
- Never estimate a processing time. If the charter gives steps with separate times, record the total the charter states, not your own sum.
- Requirements go in `requirements[]` as separate strings, worded as the charter words them.
- Set `office_id` to the matching office; the validator rejects one that does not exist.

## Link checking

`npm run check-links` tests every external link and writes `reports/link-report.json`. It never edits data. A human reads the report, opens the failures, and records the outcome with a `history` entry. Some sites block automated checks, so a failure there is not proof the link is broken.

## What not to publish

- Only contact details an office has itself published as a public channel.
- No personal information about residents, ever, including in correction reports.
- No whole documents copied across when a link will do.
- No claim about corruption, success or failure. Record what a source says and let readers judge.

## Reporting a correction

The public repository is not published yet, so there is no issue tracker to link. Once it is, set `repo_url` in `data/site.json` and the corrections page will link to it automatically. A correction should name the page, what is wrong, and a source showing the right information.

For a problem with the official information itself, contact the office concerned or the Municipality at helpdesk@gumaca.gov.ph. This project cannot change official records.

## Reporting issues upstream

`data/site-issues.json` records broken links and gaps on the official website, with the date checked. Fixing them at source helps every resident, not only this site's users, so sending the list to the Public Information Office is worth more than working around them here. Keep the tone factual: a broken link is a broken link, not a scandal. When one is fixed, remove the entry and note it in the updates.
