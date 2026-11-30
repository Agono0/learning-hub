# 24.35 Exam analytics depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-307+). Anchors: exam stats ARE-226 block, insights and metrics modules (verified `insights.ts`, `metrics.ts`), weakness radar (verified `weakness.ts`).

### ARE-307 Per-question difficulty index

- **Parent / sub-features:** ARE-226.
- **What it does:** each question in a teacher exam shows a difficulty index: percent of graded attempts that earned full marks.
- **Rules and edge cases:**
  1. The index uses published attempts only (ARE-217 states).
  2. Questions with fewer than 5 graded attempts (`proposal`) show insufficient data, not a misleading number.
  3. The index recomputes on publish, not live during grading.
  4. Manual-graded questions weight by rubric max (ARE-177).
- **Data:** Computed from attempt rows.
- **API and events:** Stats route.
- **UI:** Question row index.
- **Repo placement:** Teacher exams; stats.
- **Dependencies:** ARE-177, ARE-217, ARE-226.
- **Acceptance:**
  - [ ] The index matches a hand-computed fixture (unit test).
- **Test plan:** Unit.
- **Sources:** Repo code (metrics verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Numbers follow locale digit rules (FMT block).

### ARE-308 Distractor analysis for multiple choice

- **Parent / sub-features:** ARE-307.
- **What it does:** each option of a multiple-choice question shows its pick rate across published attempts.
- **Rules and edge cases:**
  1. Pick rates show as percentages with attempt counts, never percentages alone.
  2. Options never picked flag as possible dead distractors, wording kept neutral.
  3. The analysis is teacher-facing only; members never see it.
  4. Questions under the minimum attempt count (ARE-307) show the insufficient-data state.
- **Data:** Computed from attempt answer rows.
- **API and events:** Stats route.
- **UI:** Option breakdown.
- **Repo placement:** Teacher exams; stats.
- **Dependencies:** ARE-217, ARE-307.
- **Acceptance:**
  - [ ] Pick rates sum to 100 within rounding on fixtures (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-309 Score distribution view

- **Parent / sub-features:** ARE-226.
- **What it does:** teachers see the score distribution of a published exam as a histogram with quartiles, count and mean.
- **Rules and edge cases:**
  1. The histogram bin count adapts to the attempt count; under 10 attempts the view shows individual scores instead.
  2. All stats state the attempt count they cover.
  3. The view renders offline from synced data.
  4. Exporting the distribution follows the anonymized export rules (ARE-291) when shared outside the workspace.
- **Data:** Computed from published attempts.
- **API and events:** Stats route.
- **UI:** Histogram card.
- **Repo placement:** Teacher exams; stats.
- **Dependencies:** ARE-217, ARE-226, ARE-291.
- **Acceptance:**
  - [ ] Quartiles match a reference computation on fixtures (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Axis labels and digits follow locale rules.

### ARE-310 Learner weakness mapping from exams

- **Parent / sub-features:** ARE-226.
- **What it does:** the learner's exam misses feed the same weakness radar as reviews, tagged by topic where the exam has topics.
- **Rules and edge cases:**
  1. Misses map through the existing weakness module (verified `weakness.ts`), not a parallel exam-only model.
  2. The learner sees which misses came from exams versus reviews, filterable.
  3. Confusion pairs (verified `detectConfusionPairs`) include exam answers as evidence.
  4. Nothing maps without published results (ARE-217).
- **Data:** Weakness rows with source tags.
- **API and events:** Weakness module.
- **UI:** Radar with source filter.
- **Repo placement:** Stats area.
- **Dependencies:** ARE-217, ARE-226, INS-001.
- **Acceptance:**
  - [ ] An exam miss appears in the radar with its source tag (unit test).
- **Test plan:** Unit.
- **Sources:** Repo code (weakness verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Radar labels are catalog entries.

### ARE-311 Teacher cohort trends

- **Parent / sub-features:** ARE-309.
- **What it does:** over successive exams, the teacher sees cohort-level trends: mean, spread and completion rate per exam, as a simple line view.
- **Rules and edge cases:**
  1. Trends are cohort aggregates only; no per-member ranking views exist outside the member list (ARE-218 scope).
  2. Exams with unpublished attempts contribute only published data.
  3. The view states that small cohorts swing easily, in plain copy.
  4. Date axis follows the teacher's calendar preference (CAL block).
- **Data:** Computed from published attempts across exams.
- **API and events:** Stats route.
- **UI:** Trend lines.
- **Repo placement:** Teacher exams; stats.
- **Dependencies:** ARE-217, ARE-218, ARE-309, CAL-001.
- **Acceptance:**
  - [ ] Aggregates exclude unpublished attempts (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings and dates localize.

### ARE-312 Analytics freshness statement

- **Parent / sub-features:** ARE-226.
- **What it does:** every exam analytics view states when its data was last computed and recomputes on demand.
- **Rules and edge cases:**
  1. A recompute action sits on each stats view with its last-computed time.
  2. Cached stats older than the current grading session recompute automatically on open.
  3. The statement uses relative times that follow locale rules (FMT block).
  4. Recompute never blocks the view; stale data shows with its timestamp while recomputing.
- **Data:** Stats cache rows with computed-at.
- **API and events:** Stats route.
- **UI:** Freshness line; recompute action.
- **Repo placement:** Teacher exams; stats; learner stats.
- **Dependencies:** ARE-226, FMT-001.
- **Acceptance:**
  - [ ] Opening after grading recomputes (handler test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Relative times localize.

### ARE-313 Exam analytics export

- **Parent / sub-features:** ARE-252.
- **What it does:** teachers export exam analytics as CSV: per-question difficulty, distractor rates, score rows, matching the on-screen numbers exactly.
- **Rules and edge cases:**
  1. CSV columns are documented in the header comment row and match ARE-307..309 definitions.
  2. The export respects the anonymized rules (ARE-291) when toggled.
  3. Numbers export in machine form (dot decimal, Latin digits) regardless of locale, and the file says so.
  4. Export works offline from cached stats with the freshness timestamp included.
- **Data:** Export rendering.
- **API and events:** Export route.
- **UI:** Export action.
- **Repo placement:** Teacher exams; stats.
- **Dependencies:** ARE-252, ARE-291, ARE-307, ARE-312.
- **Acceptance:**
  - [ ] CSV values equal fixture stats (snapshot test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Column headers are English machine keys with a localized documentation row.
