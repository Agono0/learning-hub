# 07.09 Design marketplace: what publishers can see

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `packages/core/src/online/index.ts` (`communityItemSchema`), `apps/worker/src/index.ts` (signed publish, `filterContentSafety`) and the metrics route `apps/web/app/metrics`. Everything below is our design unless a Sources line says otherwise. All reporting here is computed from data the app already holds; no paid analytics service is assumed.

### MKT-800 Install counts a publisher sees

- **Parent / sub-features:** child of MKT-004, children MKT-800.1 (counts), MKT-800.2 (window), MKT-800.3 (delay)
- **What it does:** A publisher sees how many times each of their themes was installed, updated and removed, in daily buckets, with small numbers hidden.
- **Rules and edge cases:**
  - 1. Counters: installs, updates, removals and active installs, per theme per day.
  - 2. Any bucket with fewer than 5 events is shown as "under 5", so a single user cannot be identified.
  - 3. Counts are delayed by 24 hours so a live count cannot be used to identify one person by timing.
  - 4. Active installs is a distinct count per day, not a sum of installs minus removals.
  - 5. A theme with no events in a window shows an empty chart with the date range, never a zero line that looks like a drop.
  - 6. Counts are computed from install records that already exist for integrity (MKT-706), not from a separate tracker.
  - 7. A publisher sees only their own themes, enforced on the server by publisher id.
- **Data:** daily aggregate rows keyed by theme id and date.
- **API and events:** none new; aggregation job on the worker.
- **UI:** a per theme chart with the four counters and a date range picker.
- **Repo placement:** worker aggregation job, publisher dashboard screen.
- **Dependencies:** MKT-706, MKT-002.
- **Acceptance:**
  - [ ] Buckets under 5 are masked.
  - [ ] 24 hour delay is applied.
  - [ ] Server enforces publisher scope.
  - [ ] Empty windows are labelled.
- **Test plan:** unit (masking, distinct count), handler (cross publisher request refused).
- **Sources:** our design.
- **Baseline:** `[ ]` no publisher dashboard.
- **Arabic and RTL:** Numbers use locale digits; the chart axis mirrors in RTL with dates in the locale calendar.

### MKT-801 Retention signals without surveillance

- **Parent / sub-features:** child of MKT-800, children MKT-801.1 (retention), MKT-801.2 (no per user data), MKT-801.3 (opt out)
- **What it does:** A publisher can see whether a theme is still installed after 7, 30 and 90 days as a share of installs, without any per user or per device data.
- **Rules and edge cases:**
  - 1. Retention is computed as a share of installs in a cohort week, rounded to whole percent, with cohorts under 20 installs hidden.
  - 2. No per user, per device or per session data is stored or shown, at any granularity.
  - 3. A user can opt out of contributing to aggregates; opting out removes their events from future cohorts only.
  - 4. Retention is never used in ranking (MKT-804) because it is masked and cohort based.
  - 5. A theme that was removed from the marketplace shows retention only until its cohort window closes.
  - 6. The dashboard states in one line how the number is computed, next to it, not in a help article.
  - 7. Opting out is available in settings and applies to all themes the user installed.
- **Data:** cohort aggregate table.
- **API and events:** none.
- **UI:** three retention figures with the computation note beside them.
- **Repo placement:** worker aggregation job, publisher dashboard.
- **Dependencies:** MKT-800.
- **Acceptance:**
  - [ ] Small cohorts are hidden.
  - [ ] No per user data exists anywhere in the pipeline.
  - [ ] Opt out applies to future cohorts only.
  - [ ] Computation note is inline.
- **Test plan:** unit (cohort math, masking), handler (opt out path), manual script (check a small cohort theme).
- **Sources:** our design.
- **Baseline:** `[ ]` no retention reporting.
- **Arabic and RTL:** Percent figures use locale digits; the note is translated.

### MKT-802 Aggregate only reporting rules

- **Parent / sub-features:** child of MKT-800, children MKT-802.1 (minimums), MKT-802.2 (combinations), MKT-802.3 (audit)
- **What it does:** Sets the rules every marketplace report must follow so no report can be combined with another to single out a person.
- **Rules and edge cases:**
  - 1. Minimum cell size is 5 for counts and 20 for cohort shares.
  - 2. Two reports may not be crossed in the UI in a way that produces a cell below the minimum; a cross that would do so is refused with a reason.
  - 3. Reports never include a free text field the publisher wrote, because free text can carry identities.
  - 4. Every report query is logged with its parameters and cell sizes, and the log is readable by the maintainer only.
  - 5. A report that would return exactly one row for a filter is refused, because one row can be one person.
  - 6. Rounding is to whole numbers, always down for counts and to nearest for shares.
  - 7. The rules apply equally to the maintainer's own internal dashboards.
- **Data:** report query log.
- **API and events:** events `report.refused` with the rule id.
- **UI:** a refusal message that names the rule in plain words.
- **Repo placement:** worker reporting layer with a shared guard function.
- **Dependencies:** MKT-800, MKT-801.
- **Acceptance:**
  - [ ] Minimums are enforced in one shared function.
  - [ ] Single row results are refused.
  - [ ] No free text in reports.
  - [ ] Refusals name the rule.
- **Test plan:** unit (guard function across report shapes), handler (attempt a crossing query).
- **Sources:** our design.
- **Baseline:** `[ ]` no reporting rules exist.
- **Arabic and RTL:** Refusal messages are translated; numbers use locale digits.

### MKT-803 Reviews and ratings for themes

- **Parent / sub-features:** child of MKT-200, children MKT-803.1 (reviews), MKT-803.2 (moderation), MKT-803.3 (abuse)
- **What it does:** Users who installed a theme can leave a rating and a short review, and the publisher can reply once per review.
- **Rules and edge cases:**
  - 1. Only a user with an install record can rate, and one rating per user per theme, editable for 30 days.
  - 2. Reviews are 500 characters maximum, plain text, with no links.
  - 3. The average shows only when there are at least 5 ratings; below that the count is shown instead.
  - 4. The publisher can reply once, and the reply is labelled as the publisher's.
  - 5. A review that reports a broken theme is flagged to the publisher with the version the reviewer had installed.
  - 6. Reviews pass the same content filter as publishing, and a removed review shows as removed with the reason category.
  - 7. Ratings never affect search ranking directly; only a hard floor applies (MKT-804).
- **Data:** `theme_review` with rating, text, version, publisher reply.
- **API and events:** events `theme.review.created`, `theme.review.removed`.
- **UI:** review list with version chips and a reply box.
- **Repo placement:** worker routes, review UI on the theme detail page.
- **Dependencies:** MKT-200, MKT-706.
- **Acceptance:**
  - [ ] Only installers can rate.
  - [ ] Average hidden under 5 ratings.
  - [ ] One publisher reply per review.
  - [ ] Removed reviews show a reason category.
- **Test plan:** handler (rate without install, duplicate rating, reply twice), UI (average hidden).
- **Sources:** our design.
- **Baseline:** `[ ]` no reviews.
- **Arabic and RTL:** Reviews keep their own direction inside the page direction; star labels are translated and never rely on the star glyph alone.

### MKT-804 Search ranking without paid placement

- **Parent / sub-features:** child of MKT-003, children MKT-804.1 (signals), MKT-804.2 (no paid boost), MKT-804.3 (explanation)
- **What it does:** Marketplace search ranks themes by relevance, recency and a small quality signal, with no paid promotion anywhere in the ordering.
- **Rules and edge cases:**
  - 1. Signals: text match on name and description, install count band, last update recency, and a pass or fail on the contrast checks.
  - 2. Install count is used in bands (0, 1 to 9, 10 to 99, 100 and up), so a large theme cannot dominate by volume alone.
  - 3. There is no paid placement, promoted slot or sponsored result in the ordering, and the code path for one does not exist.
  - 4. A theme that fails the contrast check ranks below one that passes, regardless of installs.
  - 5. The result list explains the order in one line per item on request ("matches name", "recently updated").
  - 6. Exact name matches always rank first.
  - 7. Ranking is computed at query time from local tables, with no external search service.
- **Data:** search index table with the banded counts.
- **API and events:** events `marketplace.search` with result count only.
- **UI:** result rows with an explanation toggle.
- **Repo placement:** worker search route, index table.
- **Dependencies:** MKT-003, MKT-004.
- **Acceptance:**
  - [ ] No paid or sponsored path exists in code.
  - [ ] Exact name matches rank first.
  - [ ] Contrast failure demotes.
  - [ ] Explanation available per row.
- **Test plan:** unit (ranking fixtures, exact match), handler (search query timing), manual script (check explanations).
- **Sources:** our design.
- **Baseline:** `[ ]` no marketplace search.
- **Arabic and RTL:** Arabic search matches diacritic-insensitive forms and normalizes alef and yeh variants; results mirror.

### MKT-805 Reporting a theme

- **Parent / sub-features:** child of MKT-203, children MKT-805.1 (report), MKT-805.2 (triage), MKT-805.3 (outcome)
- **What it does:** Any user can report a theme for a fixed list of reasons, the maintainer triages reports in a queue, and the reporter sees the outcome category.
- **Rules and edge cases:**
  - 1. Reasons: broken rendering, contrast or accessibility, misleading description, copied work, offensive content, other.
  - 2. A report records the theme version and the surface where the problem appeared, so it is reproducible.
  - 3. The queue is ordered by number of distinct reporters on the same theme and version, then by age.
  - 4. Three distinct reports on the same version flag the theme in browse with "reported" until triaged.
  - 5. The reporter sees one of: no action, fixed in version, removed, or under review, and never sees the reporter names of others.
  - 6. A report can be withdrawn by its reporter within 7 days.
  - 7. Repeated false reports from one account are rate limited after 5 in 30 days.
- **Data:** `theme_report` with reason, version, status.
- **API and events:** events `theme.reported`, `theme.report.resolved`.
- **UI:** report dialog with the reason list, and an outcome list for the reporter.
- **Repo placement:** worker routes, moderation queue screen.
- **Dependencies:** MKT-203, MKT-803.
- **Acceptance:**
  - [ ] Version and surface recorded.
  - [ ] Three report flag rule.
  - [ ] Reporter never sees other reporters.
  - [ ] Rate limit applies.
- **Test plan:** handler (report, withdraw, rate limit), UI (queue ordering).
- **Sources:** our design.
- **Baseline:** `[ ]` no reporting flow.
- **Arabic and RTL:** Reason labels are translated; the queue and outcome list mirror.

### MKT-806 Publisher data export

- **Parent / sub-features:** child of MKT-800, children MKT-806.1 (export), MKT-806.2 (format), MKT-806.3 (deletion)
- **What it does:** A publisher can export their own theme metadata and aggregate counts as CSV, and can delete their themes with a clear statement of what happens to installs.
- **Rules and edge cases:**
  - 1. Export includes theme metadata, versions, aggregate counts and reviews they received, all masked to the same rules (MKT-802).
  - 2. CSV uses UTF-8 with a BOM so Arabic text opens correctly in common spreadsheets, and dates are ISO.
  - 3. Reviews are exported with the reviewer's display name only if that reviewer chose to show it, else as an anonymous row.
  - 4. Deleting a theme removes it from browse and from the publisher's export, and leaves installed copies working (MKT-703).
  - 5. Export is generated on demand and never emailed automatically.
  - 6. A publisher can request deletion of their publisher profile, which removes their themes from browse and keeps aggregate counts in a de-identified form.
  - 7. The export states the masking rules at the top of the file so numbers are not misread.
- **Data:** export job input and output file.
- **API and events:** events `publisher.export.generated`.
- **UI:** export button with a format note and a delete flow with consequences listed.
- **Repo placement:** worker export route.
- **Dependencies:** MKT-800, MKT-802, MKT-703.
- **Acceptance:**
  - [ ] BOM and ISO dates.
  - [ ] Masking rules stated in the file.
  - [ ] Reviewer names only when opted in.
  - [ ] Deletion leaves installs working.
- **Test plan:** unit (CSV writer with Arabic text), handler (export and delete flows).
- **Sources:** our design.
- **Baseline:** `[ ]` no publisher export.
- **Arabic and RTL:** Arabic theme names round trip through CSV; the file header states the direction handling.
