# 24.79 Exam benchmark comparison depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-582+). Anchors: analytics ARE-308, history trends ARE-432, report cards ARE-564, normalization ARE-510.

### ARE-582 Cross-term trend views

- **Parent / sub-features:** ARE-432.
- **What it does:** teacher analytics compare terms: same-exam trends across terms with cohort-size and content-change caveats attached.
- **Rules and edge cases:**
  1. Each comparison lists what changed between terms (exam version, cohort size, aggregation rule).
  2. The view states trends across changed exams are indicative, not precise.
  3. Comparisons require both terms' data present locally; missing data states plainly.
  4. The view is teacher-scope (ARE-289).
  5. Exports carry the caveat text (ARE-370).
- **Data:** Computed comparisons.
- **API and events:** Analytics routes.
- **UI:** Trend views.
- **Repo placement:** Workspaces; analytics.
- **Dependencies:** ARE-289, ARE-308, ARE-432.
- **Acceptance:**
  - [ ] Caveat attachment (UI test).
  - [ ] Missing-data statement (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-583 Benchmark exam definition

- **Parent / sub-features:** ARE-582.
- **What it does:** a workspace can designate an exam as a benchmark (same exam re-run per term); benchmark series show per-term distributions.
- **Rules and edge cases:**
  1. Designation states the exam version pins; content edits fork the series (ARE-177 rules), stated.
  2. Series views show per-term median and spread with cohort sizes.
  3. The series states no learning-gain claim is made; it is a distribution record.
  4. Benchmark data exports per term.
  5. Learners never see cross-term benchmark comparisons of their cohorts.
- **Data:** Benchmark designation rows.
- **API and events:** Analytics routes.
- **UI:** Benchmark series view.
- **Repo placement:** Workspaces; analytics.
- **Dependencies:** ARE-177, ARE-308, ARE-582.
- **Acceptance:**
  - [ ] Version pin enforced (unit test).
  - [ ] No learner-facing cohort view (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-584 Learner self-trend honesty

- **Parent / sub-features:** ARE-582.
- **What it does:** the learner's own trend views compare their scores over time with the same caveats: different exams are different measurements.
- **Rules and edge cases:**
  1. The view labels same-exam retake trends separately from cross-exam sequences.
  2. Normalized figures label with their model (ARE-510).
  3. Sparse history states point counts instead of trend lines (CRT-004 rules).
  4. The view avoids improvement pressure framing; wording reviewed.
  5. The view exists in both locales.
- **Data:** Computed learner trends.
- **API and events:** Analytics routes.
- **UI:** Self-trend view.
- **Repo placement:** Results; stats.
- **Dependencies:** ARE-432, ARE-510, ARE-582, CRT-004.
- **Acceptance:**
  - [ ] Separation of trend types (UI test).
  - [ ] No pressure framing (copy review).
- **Test plan:** UI; copy review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales ship.

### ARE-585 Cross-workspace comparison absence

- **Parent / sub-features:** ARE-582.
- **What it does:** no feature compares workspaces or schools against each other; the docs state this as a design decision.
- **Rules and edge cases:**
  1. The absence states in the analytics docs with the reason (privacy and comparability).
  2. Channel-published exams (ARE-441) show their own stats only, never leaderboards of workspaces.
  3. Any future aggregate research feature would be opt-in per workspace; the docs mark this as policy.
  4. Export data carries workspace identity; combining exports is the workspace's own action outside the app, stated.
  5. The decision record links from the analytics screens' info.
- **Data:** None.
- **API and events:** None.
- **UI:** Docs statements.
- **Repo placement:** Docs; analytics.
- **Dependencies:** ARE-308, ARE-441, ARE-582.
- **Acceptance:**
  - [ ] Statement present (copy check).
  - [ ] No comparison code path (code review check).
- **Test plan:** Copy check; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales ship.

### ARE-586 Benchmark data quality flags

- **Parent / sub-features:** ARE-583.
- **What it does:** benchmark series flag data-quality issues: small cohorts, high absence rates, grading-rule changes, each listed per term.
- **Rules and edge cases:**
  1. Flags compute from stated thresholds (workspace-configurable, defaults `proposal`).
  2. Each flag explains itself in plain words on tap.
  3. Flags never hide data; they annotate.
  4. The flag set documents in the analytics docs.
  5. Flags export with the series data.
- **Data:** Flag rows per term per series.
- **API and events:** Analytics routes.
- **UI:** Quality flags.
- **Repo placement:** Workspaces; analytics.
- **Dependencies:** ARE-576, ARE-579, ARE-583.
- **Acceptance:**
  - [ ] Flag computation (unit test).
  - [ ] Annotation not hiding (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-587 Trend export methodology note

- **Parent / sub-features:** ARE-582.
- **What it does:** every trend export embeds a methodology note: what was computed, from what rows, with which rules and caveats.
- **Rules and edge cases:**
  1. The note lists the aggregation rule, absence policy (ARE-579) and normalization model (ARE-510) in effect.
  2. The note versions with the analytics code; drift fails CI.
  3. The note renders in the export's locale.
  4. The note states the export's generation time and data completeness.
  5. The note links the in-app analytics docs by topic, not by fragile URLs.
- **Data:** Methodology text per export.
- **API and events:** Export paths.
- **UI:** Export notes.
- **Repo placement:** Workspaces; analytics.
- **Dependencies:** ARE-370, ARE-510, ARE-579, ARE-582.
- **Acceptance:**
  - [ ] Note completeness (unit test).
  - [ ] Drift check (CI test).
- **Test plan:** Unit; CI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Notes localize.
