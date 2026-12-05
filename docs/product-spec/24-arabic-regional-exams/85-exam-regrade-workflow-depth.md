# 24.85 Exam regrade workflow depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-618+). Anchors: grading ARE-360, appeals ARE-468 / 74-file, audit ARE-170, results ARE-174.

### ARE-618 Regrade trigger model

- **Parent / sub-features:** ARE-360.
- **What it does:** regrades trigger from three sources: answer-key correction, accepted appeal, or teacher-initiated review; each records its source.
- **Rules and edge cases:**
  1. The trigger type records with the regrade run: key correction, appeal, or teacher review.
  2. Key corrections list affected questions and the old and new key values.
  3. Regrade runs are workspace-visible events with counts of affected attempts.
  4. A run never changes rubric-scored (manual) grades; those re-open for the grader instead.
  5. Trigger records persist for audit (ARE-170).
- **Data:** Regrade run rows.
- **API and events:** Exam routes.
- **UI:** Regrade surfaces.
- **Repo placement:** Workspaces; exam management.
- **Dependencies:** ARE-170, ARE-360, ARE-468.
- **Acceptance:**
  - [ ] Source recording (handler test).
  - [ ] Manual-grade exclusion (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-619 Regrade computation and scope

- **Parent / sub-features:** ARE-618.
- **What it does:** a regrade recomputes only the affected questions' auto-scored items; all other scores stay byte-identical.
- **Rules and edge cases:**
  1. Scope is per question set, computed from the trigger; the run shows its scope before executing.
  2. Totals, percentages and derived flags recompute from the new question scores.
  3. Attempts in progress are excluded; they grade with the corrected key at submit, stated.
  4. The run produces a per-attempt delta list (old, new, change) available to the teacher.
  5. Computation is deterministic; the same inputs reproduce the same outputs, tested.
- **Data:** Delta rows per attempt per run.
- **API and events:** Exam routes.
- **UI:** Run preview and results.
- **Repo placement:** Workspaces.
- **Dependencies:** ARE-360, ARE-618.
- **Acceptance:**
  - [ ] Scope isolation (unit test with fixtures).
  - [ ] Determinism (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-620 Learner notification of regrades

- **Parent / sub-features:** ARE-618.
- **What it does:** learners whose grades changed receive a regrade notice showing old and new values and the reason category.
- **Rules and edge cases:**
  1. The notice states the trigger category in plain words (key corrected, appeal accepted, review), never internal codes.
  2. Unchanged learners on the same exam receive no notice, documented.
  3. Notices follow ARE-426 rules and learner settings.
  4. The notice links to the updated result view with the change highlighted.
  5. Downward changes use the same factual tone as upward ones, documented in copy guidance.
- **Data:** Notice rows.
- **API and events:** Exam routes; notifications.
- **UI:** Regrade notices.
- **Repo placement:** Notifications; results.
- **Dependencies:** ARE-174, ARE-426, ARE-618, ARE-619, NCH-001.
- **Acceptance:**
  - [ ] Changed-only delivery (handler test).
  - [ ] Highlight rendering (UI test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales ship.

### ARE-621 Regrade and transcript consistency

- **Parent / sub-features:** ARE-618.
- **What it does:** transcripts and report cards (76-file) always render current grades; historical snapshots keep their as-issued values with a superseded marker.
- **Rules and edge cases:**
  1. Live transcript surfaces recompute from current grades, so regrades appear without reissue.
  2. Issued snapshots (PDFs, shared links) keep original values and mark superseded when a regrade affects them, with a link to current.
  3. The superseded marker states the regrade date and reason category.
  4. Verification flows (63-file) resolve to current values with the change noted.
  5. The model documents that snapshots are point-in-time records by design.
- **Data:** Snapshot rows with superseded flags.
- **API and events:** Exam routes; share routes.
- **UI:** Transcript and snapshot surfaces.
- **Repo placement:** Results; sharing.
- **Dependencies:** ARE-476, ARE-564, ARE-618, ARE-619.
- **Acceptance:**
  - [ ] Snapshot immutability (unit test).
  - [ ] Superseded marker (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-622 Bulk regrade safeguards

- **Parent / sub-features:** ARE-618.
- **What it does:** regrades affecting many attempts run with a preview step, explicit confirmation, and a rollback window where the workspace allows it.
- **Rules and edge cases:**
  1. The preview lists per-attempt deltas before anything commits; counts and samples render.
  2. Confirmation requires the teacher to state the trigger source if not already linked (appeal id or key correction id).
  3. Rollback restores the pre-run values within the workspace-configured window (default 7 days `proposal`), logged.
  4. Rollback itself is a logged event with its own notice to affected learners.
  5. Safeguards apply per run, not per workspace session.
- **Data:** Run state rows with rollback window.
- **API and events:** Exam routes.
- **UI:** Preview, confirm and rollback surfaces.
- **Repo placement:** Workspaces.
- **Dependencies:** ARE-170, ARE-618, ARE-619, ARE-620.
- **Acceptance:**
  - [ ] Preview before commit (handler test).
  - [ ] Logged rollback with notices (handler test).
- **Test plan:** Handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-623 Regrade audit package

- **Parent / sub-features:** ARE-618.
- **What it does:** every regrade run produces an audit package: trigger, scope, per-attempt deltas, notices sent, and rollback state, exportable per run.
- **Rules and edge cases:**
  1. The package exports as a structured document with the run id.
  2. Package access follows workspace roles (ARE-289).
  3. Learner-visible portions exclude other learners' data, enforced.
  4. Packages retain per ARE-472 and include in workspace export.
  5. The package format versions with the app.
- **Data:** Run rows and deltas.
- **API and events:** Exam routes; export paths.
- **UI:** Audit package surfaces.
- **Repo placement:** Workspaces.
- **Dependencies:** ARE-170, ARE-289, ARE-472, ARE-618.
- **Acceptance:**
  - [ ] Role-scoped access (handler test).
  - [ ] Learner-portion isolation (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
