# 24.67 Exam score normalization depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-510+). Anchors: grading ARE-360, analytics ARE-308, certificates ARE-332, regional depth ARE-081.

### ARE-510 Normalization models

- **Parent / sub-features:** ARE-360.
- **What it does:** where a workspace normalizes scores (percentile, z-score, scaled bands), the model and its parameters publish on the exam info screen.
- **Rules and edge cases:**
  1. The model states in plain words with a worked example using sample numbers.
  2. Normalized views always sit beside raw scores; raw never hides.
  3. The model version pins per exam; changing it applies to future exams only.
  4. Certificates (ARE-332) state which model produced any normalized figure they show.
  5. No normalization ever applies silently; absence of a model means raw scores, stated.
- **Data:** Normalization config per exam.
- **API and events:** Exam routes.
- **UI:** Model display.
- **Repo placement:** Exam editor; results.
- **Dependencies:** ARE-332, ARE-360.
- **Acceptance:**
  - [ ] Model math correct per fixture (unit test).
  - [ ] Raw always visible (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-511 Cohort definition for normalization

- **Parent / sub-features:** ARE-510.
- **What it does:** normalization computes against a defined cohort (this class, this term, this workspace); the cohort shows with its size.
- **Rules and edge cases:**
  1. Cohort sizes under the privacy threshold (ARE-308 rules) block normalized views entirely, stated.
  2. The cohort definition displays wherever normalized figures show.
  3. Cross-workspace cohorts never exist.
  4. Late attempts update cohort stats; figures show their as-of time.
  5. The learner sees their own position only where the workspace enables position display, stated.
- **Data:** Cohort config per exam.
- **API and events:** Exam routes; analytics.
- **UI:** Cohort display.
- **Repo placement:** Results; workspaces.
- **Dependencies:** ARE-308, ARE-510.
- **Acceptance:**
  - [ ] Small cohort blocked (unit test).
  - [ ] As-of time shown (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-512 Regional grading-scale maps

- **Parent / sub-features:** ARE-081.
- **What it does:** where a workspace states a regional grading scale (letter bands, percentage bands), scores render with that scale's bands.
- **Rules and edge cases:**
  1. Scale definitions are workspace-maintained content marked `proposal`/`[unverified]` unless the workspace cites its source.
  2. The scale map shows beside the score with band boundaries.
  3. Multiple scales can attach (school and national style); the learner toggles views.
  4. Scale maps never alter stored scores; they are display maps, stated.
  5. Certificates showing banded results name the scale used (ARE-510 rules).
- **Data:** Scale map rows per workspace.
- **API and events:** Exam routes.
- **UI:** Scale displays.
- **Repo placement:** Results; workspaces.
- **Dependencies:** ARE-081, ARE-332, ARE-510.
- **Acceptance:**
  - [ ] Band math correct (unit test).
  - [ ] Raw score intact (unit test).
- **Test plan:** Unit.
- **Sources:** Regional scale data [unverified]; our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Scale names localize where translations exist.

### ARE-513 Normalization dispute path

- **Parent / sub-features:** ARE-510.
- **What it does:** learners can question normalized results through the same dispute flow (ARE-469) with the normalization model attached.
- **Rules and edge cases:**
  1. The dispute view shows the model, cohort and the learner's raw and normalized figures.
  2. Resolutions follow ARE-470 rules; model errors void normalized figures, never raw scores.
  3. The flow states normalization disputes address the model's application, not the model's policy, which routes to the workspace.
  4. Outcomes annotate in history (ARE-471 rules).
  5. The path exists in both locales.
- **Data:** Dispute rows with normalization context.
- **API and events:** Exam routes.
- **UI:** Normalization dispute flow.
- **Repo placement:** Results; disputes.
- **Dependencies:** ARE-469, ARE-470, ARE-471, ARE-510.
- **Acceptance:**
  - [ ] Context attached (unit test).
  - [ ] Raw preserved on void (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales ship.

### ARE-514 Normalization analytics for teachers

- **Parent / sub-features:** ARE-510.
- **What it does:** teachers see the effect of a model before publishing: distribution previews on historical data with per-band counts.
- **Rules and edge cases:**
  1. The preview uses the exam's own historical attempts, labeled as retrospective.
  2. The preview never publishes anything; applying the model is a separate action.
  3. Per-band counts show cohort sizes with privacy thresholds enforced (ARE-511).
  4. The preview exports as text for departmental review (ARE-370 rules).
  5. Model parameters change in the preview without saving until applied.
- **Data:** Preview computations, unsaved.
- **API and events:** Exam routes; analytics.
- **UI:** Model preview.
- **Repo placement:** Exam editor; workspaces.
- **Dependencies:** ARE-370, ARE-510, ARE-511.
- **Acceptance:**
  - [ ] Preview math matches model (unit test).
  - [ ] No silent apply (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-515 Fairness and honesty notes

- **Parent / sub-features:** ARE-510.
- **What it does:** the normalization docs state the limits: small cohorts distort, models do not measure learning, and rankings carry uncertainty.
- **Rules and edge cases:**
  1. Every normalized view links the notes.
  2. The notes avoid statistical jargon; a glossary links for terms used.
  3. The notes exist in both locales with equal prominence.
  4. Workspace admins acknowledge the notes when enabling a model, logged (ARE-170).
  5. The notes version with the docs; changes note in release notes (UPG-003).
- **Data:** Acknowledgment rows.
- **API and events:** Exam routes.
- **UI:** Notes screen.
- **Repo placement:** Results; workspaces; docs.
- **Dependencies:** ARE-170, ARE-510, UPG-003.
- **Acceptance:**
  - [ ] Link present on views (UI test).
  - [ ] Acknowledgment logged (handler test).
- **Test plan:** UI; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales ship.
