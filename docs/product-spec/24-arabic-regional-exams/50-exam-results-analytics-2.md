# 24.50 Exam results analytics 2 (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-407+). Anchors: ARE-226 stats block, ARE-307 analytics block, metrics module (verified `metrics.ts`).

### ARE-407 Time-per-question analytics

- **Parent / sub-features:** ARE-226.
- **What it does:** per-question response times aggregate per exam: median, spread, outliers, for teachers and for the learner's own attempts.
- **Rules and edge cases:**
  1. Timing uses the same recorded timing as ARE-155 enforcement.
  2. Outliers mark with their actual values, never a computed suspicion score (ARE-351 honesty rules).
  3. The learner sees their own per-question times on the result page.
  4. Teacher views show distributions, with per-member times only inside the ARE-289 scope.
  5. Insufficient data thresholds follow ARE-307.
- **Data:** Timing rows on answers.
- **API and events:** Stats routes.
- **UI:** Timing views.
- **Repo placement:** Exams area; stats.
- **Dependencies:** ARE-155, ARE-226, ARE-289, ARE-307, ARE-351.
- **Acceptance:**
  - [ ] Medians match fixtures (unit test).
  - [ ] Scope limits member times (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Numbers localize.

### ARE-408 Section-level mastery trend

- **Parent / sub-features:** ARE-407.
- **What it does:** across repeated exams on the same subject, section scores trend per section, showing which sections improve.
- **Rules and edge cases:**
  1. Sections align by the teacher's section ids, so renamed sections keep their history.
  2. The trend requires 2+ exams and states the count it covers.
  3. The learner's view shows their own trend; the teacher's view shows cohort aggregates (ARE-311 rules).
  4. Practice replays (ARE-315) never enter this trend.
  5. The view renders offline from synced data.
- **Data:** Computed from attempt rows.
- **API and events:** Stats routes.
- **UI:** Section trend.
- **Repo placement:** Exams area; stats.
- **Dependencies:** ARE-311, ARE-315, ARE-407.
- **Acceptance:**
  - [ ] Renamed section keeps history (unit test).
  - [ ] Practice excluded (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-409 Answer-change analysis

- **Parent / sub-features:** ARE-407.
- **What it does:** the attempt records answer changes (first answer, final answer, time of change) and the analysis shows whether changes helped.
- **Rules and edge cases:**
  1. The learner's review shows their changes with right-to-wrong and wrong-to-right outcomes.
  2. Teachers see aggregate change statistics only, per ARE-289 scope.
  3. The analysis states sample size and avoids causal claims in copy.
  4. Recording happens locally in the attempt and syncs with it (ARE-400).
  5. The feature toggles off per learner; off means no recording, stated plainly.
- **Data:** Change rows on answers.
- **API and events:** Attempt routes; stats.
- **UI:** Change analysis.
- **Repo placement:** Exams area; stats.
- **Dependencies:** ARE-289, ARE-400, ARE-407.
- **Acceptance:**
  - [ ] Toggle stops recording (handler test).
  - [ ] Outcome math matches fixtures (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-410 Guessing-pattern display

- **Parent / sub-features:** ARE-407.
- **What it does:** where patterns suggest guessing (very fast answers with low accuracy), the learner's own analytics show it as a study suggestion.
- **Rules and edge cases:**
  1. The display addresses the learner only; teachers never see a guessing flag (ARE-351 limits).
  2. Copy is supportive and factual: it suggests slowing down, with the numbers shown.
  3. Thresholds are fixed and documented, marked `proposal`.
  4. The display links practice targeting (ARE-316).
  5. No flag writes to shared or synced surfaces.
- **Data:** Computed locally from timing and outcomes.
- **API and events:** Stats module.
- **UI:** Suggestion card.
- **Repo placement:** Stats; exams area.
- **Dependencies:** ARE-316, ARE-351, ARE-407.
- **Acceptance:**
  - [ ] No teacher surface shows the flag (handler test).
  - [ ] Threshold documented in help (manual check).
- **Test plan:** Handler; manual.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-411 Export analytics to sheets

- **Parent / sub-features:** ARE-313.
- **What it does:** exam analytics export as CSV shaped for direct sheet import: one header row, one row per entity, UTF-8.
- **Rules and edge cases:**
  1. Arabic text exports correctly with BOM handling noted in help.
  2. Column sets follow ARE-313 definitions and add per-question timing columns (ARE-407).
  3. The export names its schema version in a header comment.
  4. Export respects anonymization (ARE-291) when toggled.
  5. The flow shows a preview of the first 5 rows.
- **Data:** CSV render.
- **API and events:** Export route.
- **UI:** Export preview.
- **Repo placement:** Exams area; stats.
- **Dependencies:** ARE-291, ARE-313, ARE-407.
- **Acceptance:**
  - [ ] Preview matches file content (unit test).
  - [ ] UTF-8 Arabic round-trips (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic content verified in export.

### ARE-412 Analytics empty states

- **Parent / sub-features:** ARE-407.
- **What it does:** every analytics view has a designed empty state: what data it needs and the first action to get it.
- **Rules and edge cases:**
  1. Empty states never show zero-filled charts as if data existed.
  2. The first action links the relevant screen (first attempt, first publish).
  3. Teacher and learner empty states differ appropriately and are both designed.
  4. The states render offline.
  5. Copy exists in both locales from day one.
- **Data:** None.
- **API and events:** Local.
- **UI:** Empty states.
- **Repo placement:** Exams area; stats.
- **Dependencies:** ARE-226, ARE-407.
- **Acceptance:**
  - [ ] No zero-filled charts (UI test).
  - [ ] Actions link correctly (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales ship together.
