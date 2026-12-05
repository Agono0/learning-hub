# 04.71 Error and state detail for import mapping, import report, import limits and Markdown export

**Status:** reachable - `packages/core/src/export/markdown.ts` exists and the import graph reaches it; `packages/core/tests/export-markdown-path-hang.test.ts` imports it; not driven in a browser.

Per state and per error detail that deepens PGS-103, PGS-104, PGS-105 and PGS-106. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/notion-inventory-03-templates.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- PGS-103, 104, 105 and 106 give the main rules; refusal, partial and failure states are not written out.

### PGS-850 [ ] Import mapping rules

- **Parent / sub-features:** deepens PGS-103. Children .1 rules, .2 states, .3 errors.
- **What it does:** The default target is a new page named Import with the date under the workspace root, per PGS-103 rule 1.
- **Rules and edge cases:**
  1. The default target is a new page named Import with the date under the workspace root, per PGS-103 rule 1.
  2. The naming rule is the file name without extension with an optional prefix and a numeric suffix for repeats in read order, per rule 2.
  3. The collision rule is copy, skip or merge and merge is offered only for Markdown into a document, per rule 3.
  4. A target the user cannot edit is refused naming the page before any write, per rule 5.
  5. A prefix over 60 characters is refused.
  6. A file name with only illegal characters becomes Untitled.
  7. Merge by title matches case insensitively within the target.
  8. A merge that finds two titles asks which one.
- **Data:** none new.
- **API and events:** request parameters.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/import/mapping.ts` (new).
- **Dependencies:** PGS-103
- **Acceptance:**
  - [ ] Default target new root.
  - [ ] Merge only for Markdown.
  - [ ] Unwritable target refused.
- **Test plan:** mapping tests.
- **Sources:** `../research/notion-inventory-03-templates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-851 [ ] Import preview and confirm

- **Parent / sub-features:** deepens PGS-103. Children .1 rules, .2 states, .3 errors.
- **What it does:** The preview lists every page to create with its parent and shows the total before confirm, per PGS-103 rule 4.
- **Rules and edge cases:**
  1. The preview lists every page to create with its parent and shows the total before confirm, per PGS-103 rule 4.
  2. Changing the target re-runs the preview without re-reading files, per rule 6.
  3. The confirm states the import cannot be undone as one action and offers to open the new root, per rule 7.
  4. A preview over 2,000 pages is refused with the count.
  5. A preview that fails to build keeps the file list and shows the reason.
  6. Confirm is disabled while the preview recomputes.
  7. Nothing is written before confirm.
  8. Closing the dialog discards the preview.
- **Data:** none new.
- **API and events:** request parameters.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/import/Preview.tsx` (new).
- **Dependencies:** PGS-103
- **Acceptance:**
  - [ ] Total shown.
  - [ ] Re-run without re-read.
  - [ ] Nothing written early.
- **Test plan:** preview tests.
- **Sources:** `../research/notion-inventory-03-templates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-852 [ ] Report content rules

- **Parent / sub-features:** deepens PGS-104. Children .1 rules, .2 states, .3 errors.
- **What it does:** Every skipped file has a reason code from unsupported_format, too_large, parse_error, permission_denied or duplicate_skipped plus a sentence, per PGS-104 rule 1.
- **Rules and edge cases:**
  1. Every skipped file has a reason code from unsupported_format, too_large, parse_error, permission_denied or duplicate_skipped plus a sentence, per PGS-104 rule 1.
  2. A parse error names the file and position when known, per rule 3.
  3. A partial file is listed with the dropped block count and its page exists, per rule 4.
  4. Warnings and errors are counted separately, per rule 5.
  5. The report never includes file contents, per rule 7.
  6. Counts of created pages and assets are shown first.
  7. Reason codes are stable strings.
  8. A report with zero problems says so in one line.
- **Data:** none new.
- **API and events:** `import_jobs.report`.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/import/report.ts` (new).
- **Dependencies:** PGS-104
- **Acceptance:**
  - [ ] Every skip has a code.
  - [ ] No contents in report.
  - [ ] Warnings counted apart.
- **Test plan:** report tests.
- **Sources:** `../research/notion-inventory-03-templates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-853 [ ] Report access and cancel

- **Parent / sub-features:** deepens PGS-104. Children .1 rules, .2 states, .3 errors.
- **What it does:** The report downloads as a text file and stays on the job page for 30 days, per PGS-104 rule 2.
- **Rules and edge cases:**
  1. The report downloads as a text file and stays on the job page for 30 days, per PGS-104 rule 2.
  2. A cancelled import reports what was created and states the rest was not imported, per rule 6.
  3. After 30 days the report is deleted and the job page says expired.
  4. A report download failure shows retry.
  5. The report is visible only to the importer and workspace admins.
  6. The text file is UTF-8.
  7. Report shape is stable and documented.
  8. A very long report is paginated at 200 rows on screen and complete in the file.
- **Data:** none new.
- **API and events:** `import_jobs.report`.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/import/Report.tsx` (new).
- **Dependencies:** PGS-104
- **Acceptance:**
  - [ ] 30 day retention.
  - [ ] Cancel states remainder.
  - [ ] Admins can open.
- **Test plan:** access tests.
- **Sources:** `../research/notion-inventory-03-templates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-854 [ ] Import limit checks

- **Parent / sub-features:** deepens PGS-105. Children .1 rules, .2 states, .3 errors.
- **What it does:** Limits are 2,000 files or 200 MB per import, 25 MB per file and 500 pages per office document, per PGS-105 rule 1.
- **Rules and edge cases:**
  1. Limits are 2,000 files or 200 MB per import, 25 MB per file and 500 pages per office document, per PGS-105 rule 1.
  2. A request over a limit is refused before starting with the measured value.
  3. Limits are constants in one module and labeled proposals.
  4. A single file over 25 MB is skipped with too_large while others continue.
  5. A zip bomb check refuses an archive that expands over 10 times the limit.
  6. Nested archives deeper than 2 levels are refused.
  7. Hidden files and system files are skipped with a reason.
  8. Measured values use plain units.
- **Data:** none new.
- **API and events:** import job.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/import/limits.ts` (new).
- **Dependencies:** PGS-105
- **Acceptance:**
  - [ ] Over limit refused with value.
  - [ ] Archive expansion capped.
  - [ ] Large file skipped only.
- **Test plan:** limit tests.
- **Sources:** `../research/notion-inventory-03-templates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-855 [ ] Import job lifecycle

- **Parent / sub-features:** deepens PGS-105. Children .1 rules, .2 states, .3 errors.
- **What it does:** The job runs in chunks of 25 files and writes progress after each chunk, per PGS-105 rule 2.
- **Rules and edge cases:**
  1. The job runs in chunks of 25 files and writes progress after each chunk, per PGS-105 rule 2.
  2. Cancel stops after the current chunk and keeps what was created, per rule 3.
  3. Resume skips files already imported by content hash, per rule 4.
  4. A job older than 24 hours unfinished is marked failed on next launch and offers resume, per rule 5.
  5. Two imports to the same target queue with a position, per rule 6.
  6. The job survives reload and the UI reattaches by job id, per rule 7.
  7. A failing chunk is retried once before the job fails.
  8. Progress shows files done of total.
- **Data:** none new.
- **API and events:** import jobs endpoints.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/import/job.ts` (new).
- **Dependencies:** PGS-105
- **Acceptance:**
  - [ ] Crash loses one chunk.
  - [ ] Resume no duplicates.
  - [ ] Second import queued.
- **Test plan:** lifecycle tests.
- **Sources:** `../research/notion-inventory-03-templates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-856 [ ] Markdown export content

- **Parent / sub-features:** deepens PGS-106. Children .1 rules, .2 states, .3 errors.
- **What it does:** The default is the page only and the subtree option states the page count, per PGS-106 rule 1.
- **Rules and edge cases:**
  1. The default is the page only and the subtree option states the page count, per PGS-106 rule 1.
  2. Properties export as YAML frontmatter in stable key order and unmappable types export as display string with a type comment, per rule 2.
  3. Links become relative and outside links become plain text with title and app URL, per rule 3.
  4. Illegal file name characters are sanitized and the title kept in frontmatter, per rule 5.
  5. Two pages with the same sanitized name get a numeric suffix.
  6. A path over 200 characters is shortened with a hash suffix.
  7. Frontmatter values are quoted when they contain a colon.
  8. Block types with no Markdown form export as fenced text with a comment.
- **Data:** none new.
- **API and events:** export endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/export/markdown.ts` (new).
- **Dependencies:** PGS-106
- **Acceptance:**
  - [ ] Stable key order.
  - [ ] Outside link is visible.
  - [ ] Long path shortened.
- **Test plan:** export tests.
- **Sources:** `../research/notion-inventory-03-templates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-857 [ ] Markdown export files and access

- **Parent / sub-features:** deepens PGS-106. Children .1 rules, .2 states, .3 errors.
- **What it does:** Assets copy into assets with content hashed names and references point there, per PGS-106 rule 4.
- **Rules and edge cases:**
  1. Assets copy into assets with content hashed names and references point there, per PGS-106 rule 4.
  2. Files are UTF-8 without byte order mark with LF by default, per rule 6.
  3. The export refuses to include an unreadable page and names which was skipped, per rule 7.
  4. A missing asset is listed in a missing file in the zip root.
  5. The export runs as a job with progress above 50 pages.
  6. Cancel leaves no file.
  7. Zip names use the page title and date.
  8. The zip never contains absolute paths or parent directory entries.
- **Data:** none new.
- **API and events:** export endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/export/zip.ts` (new).
- **Dependencies:** PGS-106
- **Acceptance:**
  - [ ] Unreadable page skipped and named.
  - [ ] No path traversal.
  - [ ] LF by default.
- **Test plan:** zip tests.
- **Sources:** `../research/notion-inventory-03-templates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
