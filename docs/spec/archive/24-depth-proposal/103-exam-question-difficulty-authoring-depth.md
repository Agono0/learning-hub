# 24.103 Exam question difficulty authoring aids depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-726+). Anchors: item bank ARE-642, statistics ARE-645, editor ARE-419, competency ARE-708.

### ARE-726 Difficulty label model

- **Parent / sub-features:** ARE-642.
- **What it does:** authors label question difficulty from the workspace's own scale (for example, foundation, intermediate, advanced); scales are workspace content.
- **Rules and edge cases:**
  1. Scales are ordered named levels, workspace-authored, versioned with the bank.
  2. Labels are relative markers within the workspace, never cross-workspace claims, stated (ARE-642 rule).
  3. The editor requires a label where the workspace policy requires one; otherwise labels are optional, stated.
  4. Labels render to learners only where the exam's weighting-display choice (ARE-598) allows, per that rule.
  5. Label changes version with the question (ARE-378).
- **Data:** Scale rows per workspace; label per question version.
- **API and events:** Workspace routes; exam routes.
- **UI:** Label editor.
- **Repo placement:** Exam editor; workspaces.
- **Dependencies:** ARE-378, ARE-598, ARE-642.
- **Acceptance:**
  - [ ] Workspace-relative framing (copy check).
  - [ ] Version coupling (unit test).
- **Test plan:** Copy check; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Scale names author in the workspace locale.

### ARE-727 Observed-difficulty feedback

- **Parent / sub-features:** ARE-726.
- **What it does:** after attempts accumulate, the editor shows observed difficulty (correct-rate bands from ARE-645 statistics) next to the author's label.
- **Rules and edge cases:**
  1. Observed data renders only past the sample threshold (ARE-645), labeled with the sample size.
  2. Label-versus-observed mismatches flag as review suggestions, never auto-changes.
  3. The display states observed data is descriptive and context-dependent, plainly.
  4. Aggregates suppress per ARE-585.
  5. The author updates labels manually; updates log.
- **Data:** Aggregate statistics per item.
- **API and events:** Workspace routes.
- **UI:** Editor feedback displays.
- **Repo placement:** Exam editor; workspaces.
- **Dependencies:** ARE-585, ARE-645, ARE-726.
- **Acceptance:**
  - [ ] Threshold gating (unit test).
  - [ ] No auto-change (code review check).
- **Test plan:** Unit; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-728 Difficulty distribution planner

- **Parent / sub-features:** ARE-726.
- **What it does:** the exam editor shows the exam's difficulty distribution (counts per label per section) as an authoring aid, with the workspace's target distribution where set.
- **Rules and edge cases:**
  1. The planner renders counts per label per section from current question assignments.
  2. Target distributions are workspace-defined percentages per label, optional; targets display as guides, never enforcements.
  3. The planner updates live as the author assigns questions.
  4. The planner exports with the exam's readiness report (ARE-419).
  5. The display states targets are workspace choices, not pedagogical norms.
- **Data:** Target rows per workspace; live computation.
- **API and events:** Exam routes.
- **UI:** Planner surface.
- **Repo placement:** Exam editor.
- **Dependencies:** ARE-419, ARE-726.
- **Acceptance:**
  - [ ] Live update (UI test).
  - [ ] Guide-not-enforcement (code review check).
- **Test plan:** UI; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-729 Difficulty and competency cross-view

- **Parent / sub-features:** ARE-726.
- **What it does:** where a competency framework (ARE-708) exists, the editor shows difficulty labels per competency node, exposing coverage gaps (hard nodes with only easy questions).
- **Rules and edge cases:**
  1. The cross-view renders a matrix of nodes by labels with counts, suppressed cells marked.
  2. The matrix informs authoring; it never scores or blocks, stated.
  3. The view respects framework versioning (current version only, with historical view available).
  4. The matrix exports with the readiness report.
  5. The display documents that label balance per node is a workspace judgment.
- **Data:** Computed from mapping and label rows.
- **API and events:** Exam routes.
- **UI:** Cross-view matrix.
- **Repo placement:** Exam editor; workspaces.
- **Dependencies:** ARE-708, ARE-713, ARE-726.
- **Acceptance:**
  - [ ] Matrix accuracy (unit test).
  - [ ] Version scoping (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Matrix renders RTL with localized labels.

### ARE-730 Authoring guidance for difficulty

- **Parent / sub-features:** ARE-726.
- **What it does:** the editor links difficulty authoring guidance: what the scale levels mean in the workspace's own words, with examples authored per workspace.
- **Rules and edge cases:**
  1. Guidance text is workspace-authored per level; empty guidance falls back to the app's neutral placeholder text, marked as generic.
  2. Guidance renders beside the label picker.
  3. Guidance versions with the scale.
  4. The guidance exists in the workspace's locale or locales.
  5. The docs state guidance quality is a workspace responsibility; the app provides structure only.
- **Data:** Guidance rows per level.
- **API and events:** Workspace routes.
- **UI:** Guidance panel.
- **Repo placement:** Exam editor.
- **Dependencies:** ARE-726, HLP-003.
- **Acceptance:**
  - [ ] Fallback marking (UI test).
  - [ ] Version coupling (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic guidance authors natively.

### ARE-731 Difficulty labels in learner-facing contexts

- **Parent / sub-features:** ARE-726.
- **What it does:** where labels show to learners (practice sessions, post-exam review per ARE-598), they render with a plain explanation of the workspace's scale.
- **Rules and edge cases:**
  1. The explanation links from every learner-facing label, rendering the workspace's level descriptions.
  2. Labels never render as judgments (no color-coded alarm styling); presentation follows the accent rules (PLT block).
  3. Practice sessions (ARE-632) can filter by label where the lead chooses; the filter states its source (author labels).
  4. Labels in learner analytics (ARE-710 surfaces) mark as workspace-relative.
  5. The docs state labels differ between workspaces and are not comparable across them.
- **Data:** None beyond label rows.
- **API and events:** Exam routes.
- **UI:** Learner label displays.
- **Repo placement:** Results; practice surfaces.
- **Dependencies:** ARE-585, ARE-598, ARE-632, ARE-726, PLT-004.
- **Acceptance:**
  - [ ] Explanation linkage (UI test).
  - [ ] Neutral presentation (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
