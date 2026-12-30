# Research backlog

Generated from `data/tasks.json` by `npm run build`. Edit the JSON, not this file.

1. **[P1] Transcribe the five published Citizen's Charter PDFs into structured services**
   - Why: This is the single most useful thing for residents: requirements, fees and processing times per service, searchable across offices. Only 6 of roughly 50 services are listed individually so far.
   - Where to look: The MCRO, RHU, OMA, MSWDO and MBO Charter PDFs linked on this site.
   - Effort: High: one office at a time, about an hour each

2. **[P1] Test every link and charter PDF**
   - Why: Links were copied from the official pages but could not be opened from the build environment, so none has been confirmed to work.
   - Where to look: Run npm run check-links on a machine with internet access, then record the results.
   - Effort: Low

3. **[P1] Find the budget and procurement records elsewhere**
   - Why: The municipal site publishes none. They may exist on national portals.
   - Where to look: DILG Full Disclosure Policy Portal (fdpp.dilg.gov.ph), DBM local budget data, PhilGEPS for procurement, COA for audit reports.
   - Effort: Medium: needs searching each portal for Gumaca

4. **[P1] Complete the Sangguniang Bayan roster**
   - Why: Six members were captured but the list was cut off, so no roster is published here.
   - Where to look: https://gumaca.gov.ph/sangguniang-bayan-gumaca/
   - Effort: Low

5. **[P2] Find the COA Annual Audit Report for Gumaca**
   - Why: No audit report has been located. Audit reports are the most independent check on municipal spending.
   - Where to look: coa.gov.ph, local government sector reports, by year.
   - Effort: Medium

6. **[P2] Record the remaining 125 NARO ordinances**
   - Why: NARO lists 129 Gumaca issuances; 4 are recorded here with exact titles. The rest were only seen in paraphrased form, so they were not published.
   - Where to look: naro.law.upd.edu.ph search for Gumaca, 11 pages.
   - Effort: Medium: mechanical but repetitive

7. **[P2] Confirm the BFP landline**
   - Why: The published number has one digit more than the other landlines.
   - Where to look: https://gumaca.gov.ph/emergency-hotlines/
   - Effort: Low: one phone call

8. **[P2] Check whether the four-day work week changed office hours**
   - Why: A March 2026 news report said the Mayor issued Executive Order No. WDL08-03-2026 for a four-day work week, while office pages still show Monday to Friday. News is not a primary source and the order's current status is unknown.
   - Where to look: Ask the Municipal Hall or find the executive order itself. Do not publish the change until a primary source confirms it.
   - Effort: Low

9. **[P2] Add the barangay list**
   - Why: Residents navigate by barangay. Nothing is published here because the barangay list was not read from a primary source.
   - Where to look: The official Town Profile page, and PSA or PSGC records for the authoritative list.
   - Effort: Medium

10. **[P3] Add contact details for the Mayor and Vice Mayor offices**
   - Why: Neither page publishes a phone or email.
   - Where to look: Ask the Public Information Office.
   - Effort: Low

11. **[P3] Native-speaker review of the Filipino interface text**
   - Why: The Filipino strings were drafted quickly and need review by Filipino speakers.
   - Where to look: src/i18n.json
   - Effort: Low

12. **[P3] Report the broken sitemap links to the Public Information Office**
   - Why: Two sitemap links are broken and the Engineering Office is missing from the directory. Fixing them at source helps every resident, not only this site's users.
   - Where to look: Known issues page; contact via helpdesk@gumaca.gov.ph once you decide to get in touch.
   - Effort: Low

13. **[P3] Decide the corrections channel**
   - Why: The corrections page cannot link to an issue tracker until the repository is published.
   - Where to look: data/site.json repo_url
   - Effort: Low
