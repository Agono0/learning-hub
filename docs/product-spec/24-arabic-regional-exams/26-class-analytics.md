# 24.26 Class analytics for teachers (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-248+). Anchors: aggregates ARE-038 thresholds, weakness module (verified), statistics entries ARE-142..149.

### ARE-248 Item analysis per exam

- **Parent / sub-features:** ARE-219.
- **What it does:** per question: percent correct, average time, and skip rate across the class, with attempt counts always shown.
- **Rules and edge cases:**
  1. Every figure shows its attempt count; figures under the ARE-038 threshold render suppressed.
  2. Sorting by percent correct surfaces the hardest and easiest questions; the view states the sort.
  3. Teacher's own practice attempts never enter class figures (ARE-177 rule).
  4. The analysis exports with ARE-149's class statement.
- **Data:** Attempt answer rows (existing concept).
- **API and events:** Analytics routes.
- **UI:** Item analysis table.
- **Repo placement:** Grading area; stats area.
- **Dependencies:** ARE-038, ARE-149, ARE-177, ARE-219.
- **Acceptance:**
  - [ ] Suppression holds under the threshold (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Percent formatting per FMT-001.

### ARE-249 Distractor analysis for MCQ

- **Parent / sub-features:** ARE-248.
- **What it does:** per MCQ: how the class split across options, so weak distractors and common misconceptions show.
- **Rules and edge cases:**
  1. Each option shows its pick rate; the key option is marked.
  2. A distractor nobody picked is flagged as dead with an edit link (ARE-187).
  3. The most-picked wrong option links the confusion data (ARE-144) when it exists.
  4. Rates show counts alongside percentages.
- **Data:** Attempt answer rows.
- **API and events:** Analytics routes.
- **UI:** Distractor view per question.
- **Repo placement:** Grading area; exam authoring.
- **Dependencies:** ARE-144, ARE-187, ARE-248.
- **Acceptance:**
  - [ ] Option rates sum to the attempt count (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Option text renders bidi-safe (ARB-003).

### ARE-250 Class time analytics

- **Parent / sub-features:** ARE-145.
- **What it does:** the teacher sees per-section average completion times and the spread, to calibrate future exam timing.
- **Rules and edge cases:**
  1. Figures show average, median and the 10th to 90th percentile band (`proposal`).
  2. Rushed and stalled rates per section reuse the ARE-145 thresholds.
  3. Untimed exams show a plain not-applicable state.
  4. All figures respect ARE-038 suppression.
- **Data:** Timing fields on attempts.
- **API and events:** Analytics routes.
- **UI:** Time analytics screen.
- **Repo placement:** Grading area; stats area.
- **Dependencies:** ARE-038, ARE-145, ARE-248.
- **Acceptance:**
  - [ ] Percentiles compute from fixture timing data (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Durations per FMT-003.

### ARE-251 Longitudinal class trends

- **Parent / sub-features:** ARE-219.
- **What it does:** across a term's exams, the teacher sees aggregate score trends per section and per exam.
- **Rules and edge cases:**
  1. Trends need 2+ exams (ARE-146 rule) and respect suppression per point.
  2. Section trends use section identity (ARE-211) so renamed sections stay linked.
  3. The view states that trends mix different exams and are not ability measures.
  4. Exports follow ARE-149 rules.
- **Data:** Aggregate rows over time.
- **API and events:** Analytics routes.
- **UI:** Trend screen with table twin.
- **Repo placement:** Stats area.
- **Dependencies:** ARE-038, ARE-146, ARE-149, ARE-211, ARE-219.
- **Acceptance:**
  - [ ] Renamed sections keep their trend line (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Charts follow ARB-003 direction; table twins per ACC-003.

### ARE-252 Class data export for teachers

- **Parent / sub-features:** ARE-149.
- **What it does:** teachers export class-level data: per-member scores, item analysis, and time analytics as CSV or PDF.
- **Rules and edge cases:**
  1. Per-member exports include only members who accepted the share scope naming this (ARE-008).
  2. CSV uses UTF-8 BOM (I18N-001) so Arabic names open correctly.
  3. The export header names the exam set, generation time and the teacher's alias (PFL-001).
  4. Suppressed cells (ARE-038) export as suppressed markers, never interpolated values.
- **Data:** Export files.
- **API and events:** Export route.
- **UI:** Class export sheet.
- **Repo placement:** Grading area; export route.
- **Dependencies:** ARE-008, ARE-038, ARE-149, I18N-001, PFL-001.
- **Acceptance:**
  - [ ] Suppressed cells export as markers (unit test).
- **Test plan:** Unit; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Encoding rule is the Arabic-specific part.

### ARE-253 Reliability and consistency notes

- **Parent / sub-features:** ARE-248.
- **What it does:** where the data supports it, the app shows simple consistency hints (for example wildly split per-question variance) as review prompts, never as test-theory claims.
- **Rules and edge cases:**
  1. Hints are heuristic and labeled as such (`proposal`); no psychometric scores are claimed without a sourced method.
  2. Each hint links the affected questions and the item analysis.
  3. Hints respect suppression thresholds.
  4. The screen states the hints' limits in plain words.
- **Data:** Computed hints.
- **API and events:** Analytics routes.
- **UI:** Hints panel.
- **Repo placement:** Grading area.
- **Dependencies:** ARE-038, ARE-248.
- **Acceptance:**
  - [ ] Every hint renders its limits text (UI test).
- **Test plan:** UI; unit.
- **Sources:** Our design (heuristic, unverified by source).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-254 At-risk member signals

- **Parent / sub-features:** ARE-161.
- **What it does:** the teacher sees which members drift: missed exams, falling adherence, or repeated low scores, as signals to reach out.
- **Rules and edge cases:**
  1. Signals are rule-based and listed with their rule (for example adherence under 70 percent for 14 days, `proposal`).
  2. Members are never ranked against each other; the view lists signals per member privately to the teacher.
  3. Signals never notify the member automatically; the teacher acts (ARE-161 nudges or personal contact).
  4. All signals respect ARE-038 thresholds.
- **Data:** Signal rows computed per member.
- **API and events:** Analytics routes.
- **UI:** Signals list.
- **Repo placement:** Teacher board.
- **Dependencies:** ARE-038, ARE-138, ARE-161, ARE-216.
- **Acceptance:**
  - [ ] Each signal carries its rule text (UI test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Signal strings are catalog entries.
