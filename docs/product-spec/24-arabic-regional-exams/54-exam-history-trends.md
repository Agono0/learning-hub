# 24.54 Exam history trends depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-432+). Anchors: history ARE-282 block, analytics ARE-407 block, weakness module (verified `weakness.ts`).

### ARE-432 Long-range score trajectory

- **Parent / sub-features:** ARE-282.
- **What it does:** a per-subject trajectory plots published scores over months with exam dates on the axis.
- **Rules and edge cases:**
  1. The view requires 3+ scored attempts and states the count it covers.
  2. The axis uses real dates, never evenly spaced points.
  3. Expected-date exams (ARE-338) mark their points until confirmed.
  4. The trajectory never fits a prediction line; it shows data only (ARE-383 honesty).
  5. The view exports per ARE-411 rules.
- **Data:** Computed from attempt rows.
- **API and events:** Stats routes.
- **UI:** Trajectory chart.
- **Repo placement:** Stats; exams area.
- **Dependencies:** ARE-282, ARE-338, ARE-383, ARE-411.
- **Acceptance:**
  - [ ] Date-true axis (unit test).
  - [ ] No prediction line (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Axis and digits localize.

### ARE-433 Topic mastery decay view

- **Parent / sub-features:** ARE-432.
- **What it does:** topic retention forecasts (verified calculateTopicRetentionForecast) show per topic with the exam schedule overlaid.
- **Rules and edge cases:**
  1. The overlay marks upcoming exams covering each topic (ARE-381 mapping).
  2. Forecasts state their model inputs (reviews, exam answers) in a footnote.
  3. Topics below a learner-set threshold filter into a review-this list.
  4. The view updates as reviews happen, following ARE-312 freshness.
  5. Numbers show with the FSRS formatting conventions.
- **Data:** Computed from weakness module output.
- **API and events:** Weakness module; exam routes.
- **UI:** Decay view.
- **Repo placement:** Stats; exams area.
- **Dependencies:** ARE-310, ARE-312, ARE-381, ARE-432, SET-039.
- **Acceptance:**
  - [ ] Forecast inputs footnoted (UI test).
  - [ ] Threshold filter works (unit test).
- **Test plan:** UI; unit.
- **Sources:** Repo code (weakness verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-434 Historical attempt comparison detail

- **Parent / sub-features:** ARE-331.
- **What it does:** comparing two attempts shows question-level differences: improved, regressed, unchanged, with per-question jumps.
- **Rules and edge cases:**
  1. The comparison requires the same exam version or states version differences (ARE-378).
  2. Each category counts and lists its questions.
  3. The view never computes a net-improvement score; it lists facts.
  4. Both learners and teachers (in scope) use the same component.
  5. The view renders offline.
- **Data:** Computed from attempt rows.
- **API and events:** Attempt routes.
- **UI:** Comparison detail.
- **Repo placement:** Exams area.
- **Dependencies:** ARE-331, ARE-378, ARE-432.
- **Acceptance:**
  - [ ] Version mismatch stated (UI test).
  - [ ] Categories count correctly (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-435 Year-over-year self comparison

- **Parent / sub-features:** ARE-432.
- **What it does:** where the learner has multiple exam seasons, a year view compares equivalent periods honestly.
- **Rules and edge cases:**
  1. The comparison aligns by weeks-before-exam, not calendar dates, stated on the view.
  2. Sparse periods show as such, never interpolated.
  3. The view needs data in both periods and says when it lacks them.
  4. All numbers localize and follow calendar settings (CAL block).
  5. The view links the underlying weekly reports (WKR-005 archive).
- **Data:** Computed from history rows.
- **API and events:** Stats routes; weekly module.
- **UI:** Year comparison.
- **Repo placement:** Stats.
- **Dependencies:** ARE-432, CAL-001, WKR-005.
- **Acceptance:**
  - [ ] Alignment by weeks-before (unit test).
  - [ ] Sparse marking correct (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (weekly verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings and dates localize.

### ARE-436 History data stewardship

- **Parent / sub-features:** ARE-282.
- **What it does:** exam history retention follows the analytics retention (ANL-002) with exam results exempt from rollup: full results keep forever unless deleted.
- **Rules and edge cases:**
  1. The settings screen states results never roll up, only activity metrics do.
  2. Deleting a result is per-attempt with typed confirmation (ARE-283 rules).
  3. The audit trail (ARE-170) records deletions.
  4. Exports (ARE-411) cover full history regardless of metric rollups.
  5. Teacher-held copies follow ARE-292 retention independently, stated plainly.
- **Data:** Retention policy rows.
- **API and events:** Stats routes; attempt routes.
- **UI:** Retention screen.
- **Repo placement:** Settings; stats; exams.
- **Dependencies:** ANL-002, ARE-170, ARE-282, ARE-283, ARE-292, ARE-411.
- **Acceptance:**
  - [ ] Results exempt from rollup (unit test).
  - [ ] Deletion logged (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-437 History import from external records

- **Parent / sub-features:** ARE-436.
- **What it does:** the learner imports historical scores from CSV (date, subject, score, max) to seed trends before app adoption.
- **Rules and edge cases:**
  1. Imported rows mark as external and never mix with app-measured attempts in averages without a filter note.
  2. The import validates ranges and dates with per-row errors (IMS-003 pattern).
  3. External rows edit and delete individually.
  4. The trajectory (ARE-432) can include or exclude external rows per toggle, default exclude.
  5. The import maps subjects to existing subjects or creates new ones with review.
- **Data:** External score rows with provenance.
- **API and events:** Import routes; stats.
- **UI:** Import flow; toggle.
- **Repo placement:** Stats; import.
- **Dependencies:** ARE-432, IMS-003, MMC-003.
- **Acceptance:**
  - [ ] External excluded by default (unit test).
  - [ ] Row validation errors listed (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
