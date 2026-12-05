# 24.100 Exam competency mapping depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-708+). Anchors: analytics ARE-462, item banks ARE-642, report cards ARE-564, weakness radar (weakness.ts).

### ARE-708 Competency framework model

- **Parent / sub-features:** ARE-642.
- **What it does:** workspaces define competency frameworks: named skill trees that questions map to; frameworks are workspace content.
- **Rules and edge cases:**
  1. Frameworks are trees of named nodes with descriptions, workspace-authored in the workspace locale.
  2. A question maps to one or more nodes with a weight; mapping is authoring metadata.
  3. Frameworks version like exams (ARE-378); attempts record the framework version.
  4. The app ships no curriculum frameworks; community imports are `[unverified]` with a review step (ARE-610 pattern).
  5. The docs state frameworks are organizational tools, not standardized measurements.
- **Data:** Framework rows with versions.
- **API and events:** Workspace routes; exam routes.
- **UI:** Framework editor.
- **Repo placement:** Workspaces; exam editor.
- **Dependencies:** ARE-378, ARE-610, ARE-642.
- **Acceptance:**
  - [ ] Version recording (unit test).
  - [ ] Review step on import (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design; no external curriculum data used.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Framework nodes author in Arabic or any language.

### ARE-709 Competency scores per attempt

- **Parent / sub-features:** ARE-708.
- **What it does:** graded attempts compute per-node scores from mapped questions; the computation method documents with its limits.
- **Rules and edge cases:**
  1. Node scores aggregate mapped question scores weighted per the mapping; the formula documents in help.
  2. Nodes with few mapped questions mark low-coverage; their scores render with the coverage flag.
  3. Scores are descriptive, never pass/fail judgments unless the workspace defines bands (ARE-624).
  4. The learner sees their own node scores after feedback release (ARE-174).
  5. Regrades recompute node scores with the delta shown (ARE-619).
- **Data:** Computed per-attempt node scores.
- **API and events:** Exam routes.
- **UI:** Competency result views.
- **Repo placement:** Results; workspaces.
- **Dependencies:** ARE-174, ARE-619, ARE-624, ARE-708.
- **Acceptance:**
  - [ ] Coverage flag (unit test).
  - [ ] Regrade recompute (unit test).
- **Test plan:** Unit.
- **Sources:** Our design; weakness.ts anchor for radar patterns.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-710 Competency progress across exams

- **Parent / sub-features:** ARE-708.
- **What it does:** learners track node scores across exams over time on a progress surface; the surface states its descriptive nature.
- **Rules and edge cases:**
  1. The surface plots per-node history from the learner's own attempts only.
  2. Trends render with attempt dates (DTM rules) and exam titles.
  3. Low-coverage nodes mark on the trend equally.
  4. The surface never compares to other learners (ARE-585).
  5. The surface exports with the learner's own export (ARE-476).
- **Data:** Read from attempt records.
- **API and events:** Exam routes.
- **UI:** Progress surface.
- **Repo placement:** Results; stats.
- **Dependencies:** ARE-476, ARE-585, ARE-709, DTM-001.
- **Acceptance:**
  - [ ] Own-data only (handler test).
  - [ ] Trend accuracy (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Surface renders RTL with localized labels.

### ARE-711 Workspace competency analytics

- **Parent / sub-features:** ARE-708.
- **What it does:** workspaces see competency distributions per exam and per term as aggregates under suppression rules.
- **Rules and edge cases:**
  1. Distributions render per node as counts and averages with sample sizes, suppressed per ARE-585.
  2. Analytics inform coverage gaps (nodes rarely mapped) with a coverage report per exam.
  3. No per-learner rows appear in any workspace view, enforced.
  4. Analytics export as aggregates only (ARE-639 pattern).
  5. The surfaces state their descriptive, non-psychometric nature (ARE-645 pattern).
- **Data:** Aggregate computations.
- **API and events:** Workspace routes.
- **UI:** Analytics surfaces.
- **Repo placement:** Workspaces; stats.
- **Dependencies:** ARE-585, ARE-639, ARE-645, ARE-708.
- **Acceptance:**
  - [ ] Suppression enforced (handler test).
  - [ ] Aggregate-only export (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-712 Study recommendations from competency data

- **Parent / sub-features:** ARE-708.
- **What it does:** the learner's progress surface can suggest study focus from weak nodes; suggestions link to library content the author mapped, labeled as heuristic.
- **Rules and edge cases:**
  1. Suggestions require the learner's opt-in (BMR-004 pattern).
  2. Suggestions rank by node score and coverage; the ordering rule documents.
  3. Suggestions link only to content the learner can access; unmapped nodes suggest creating cards, never external content.
  4. The suggestion card states it is a heuristic from recent attempts, not a diagnosis.
  5. Dismissal is per node and local.
- **Data:** Suggestion state, local.
- **API and events:** Exam routes; library routes.
- **UI:** Suggestion cards.
- **Repo placement:** Results; stats.
- **Dependencies:** ARE-709, ARE-710, BMR-004.
- **Acceptance:**
  - [ ] Opt-in default (unit test).
  - [ ] Access-filtered links (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-713 Framework mapping audit

- **Parent / sub-features:** ARE-708.
- **What it does:** the workspace audits mapping coverage per exam: which questions map, which do not, and node distribution; the audit is a readiness tool.
- **Rules and edge cases:**
  1. The audit lists unmapped questions and over-mapped nodes (weight concentration), with counts.
  2. The audit informs; it never blocks publishing, stated.
  3. The audit exports with the exam's readiness report.
  4. Mapping changes log in the audit trail (ARE-170).
  5. The audit renders per framework version with historical views.
- **Data:** Mapping rows.
- **API and events:** Workspace routes; exam routes.
- **UI:** Mapping audit surface.
- **Repo placement:** Workspaces; exam editor.
- **Dependencies:** ARE-170, ARE-419, ARE-708.
- **Acceptance:**
  - [ ] Coverage accuracy (unit test).
  - [ ] Non-blocking (code review check).
- **Test plan:** Unit; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
