# 24.96 Offline paper hybrid workflow depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-684+). Anchors: print packages (69-file), grading ARE-360, windows ARE-226, audit ARE-170.

### ARE-684 Paper sitting model

- **Parent / sub-features:** ARE-226.
- **What it does:** an exam can run on paper: the teacher prints packages, learners sit offline, and answers enter the app afterward; the sitting records as a paper session.
- **Rules and edge cases:**
  1. The paper session links to the window and the print package version used.
  2. The model states what the app does not do during a paper sitting (no timing enforcement, no integrity signals), plainly.
  3. The session records attendance per learner (present, absent) feeding ARE-576.
  4. Paper sittings never create attempt records until answers enter.
  5. The session states its proctoring reality: in-room only, per the teacher's own process.
- **Data:** Paper session rows.
- **API and events:** Exam routes.
- **UI:** Paper session surfaces.
- **Repo placement:** Workspaces; exam management.
- **Dependencies:** ARE-226, ARE-347, ARE-576.
- **Acceptance:**
  - [ ] No premature attempts (unit test).
  - [ ] Honesty copy (copy check).
- **Test plan:** Unit; copy check.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-685 Answer entry workflow

- **Parent / sub-features:** ARE-684.
- **What it does:** answers enter per learner from the paper sheets: manual entry by the teacher or assisted entry where answer sheets use the printed grid.
- **Rules and edge cases:**
  1. Entry happens against the exam version printed; version mismatch blocks with a message (ARE-378).
  2. Manual entry supports keyboard-optimized flows with per-question confirmation.
  3. Assisted entry (grid sheets) validates per learner with an ambiguity queue for unclear marks; the queue resolves manually, never auto-guessed.
  4. Entry logs per question (entered value, editor, time) in the attempt log.
  5. The learner reviews entered answers before grading where the workspace enables learner verification.
- **Data:** Entry rows per question per learner.
- **API and events:** Exam routes.
- **UI:** Entry surfaces.
- **Repo placement:** Workspaces.
- **Dependencies:** ARE-378, ARE-570, ARE-684.
- **Acceptance:**
  - [ ] Version-mismatch block (handler test).
  - [ ] No auto-guess (code review check).
- **Test plan:** Handler; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Entry surfaces render RTL per ARE-033.

### ARE-686 Learner verification of entered answers

- **Parent / sub-features:** ARE-685.
- **What it does:** where enabled, learners review a rendering of their entered answers and confirm or flag mismatches within a stated window.
- **Rules and edge cases:**
  1. The review shows entered values per question, never the key.
  2. Mismatches flag to the teacher with the learner's note; flags do not change answers directly.
  3. The verification window states its deadline (ARE-606 contract).
  4. Unverified entries after the deadline proceed as entered, stated.
  5. The review works on mobile per the mobile-taking rules (71-file).
- **Data:** Verification flags.
- **API and events:** Exam routes.
- **UI:** Verification surface.
- **Repo placement:** Results; notifications.
- **Dependencies:** ARE-606, ARE-685.
- **Acceptance:**
  - [ ] Flag-not-change (handler test).
  - [ ] Deadline rendering (UI test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales ship.

### ARE-687 Hybrid grading rules

- **Parent / sub-features:** ARE-684.
- **What it does:** paper-entered attempts grade through the same pipeline (ARE-360); manual questions route to graders with the entered answers.
- **Rules and edge cases:**
  1. Auto-scored questions grade on entry confirmation; manual questions queue for grading like digital attempts.
  2. The attempt record marks its paper origin; analytics can segment paper versus digital under ARE-585 rules.
  3. Rubrics apply identically; annotations (ARE-660) work on entered answers.
  4. Regrades (ARE-618) cover paper attempts; entry corrections are not regrades and log separately as entry amendments.
  5. The grading timeline states paper-entry delays honestly in learner-facing views.
- **Data:** Attempt rows with origin marker.
- **API and events:** Exam routes.
- **UI:** Grading surfaces.
- **Repo placement:** Workspaces; results.
- **Dependencies:** ARE-360, ARE-618, ARE-660, ARE-684.
- **Acceptance:**
  - [ ] Origin marking (unit test).
  - [ ] Amendment logging (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-688 Sheet reconciliation and missing sheets

- **Parent / sub-features:** ARE-684.
- **What it does:** the session reconciles sheets: present learners without entered sheets list as missing, with documented handling paths.
- **Rules and edge cases:**
  1. The reconciliation board lists expected versus entered per learner.
  2. Missing-sheet paths: enter late (with a late-entry marker), mark absent (ARE-576), or record lost-sheet per workspace policy; each path states its consequence.
  3. Lost-sheet records notify the learner with the workspace's stated next step.
  4. The board exports for the workspace's records (ARE-476 scoping).
  5. Reconciliation closes with a teacher confirmation summarizing the outcomes.
- **Data:** Reconciliation rows.
- **API and events:** Exam routes; workspace routes.
- **UI:** Reconciliation board.
- **Repo placement:** Workspaces.
- **Dependencies:** ARE-476, ARE-576, ARE-684, ARE-685.
- **Acceptance:**
  - [ ] Path consequences stated (UI test).
  - [ ] Close confirmation (handler test).
- **Test plan:** UI; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-689 Paper session audit package

- **Parent / sub-features:** ARE-684.
- **What it does:** a paper session produces an audit package: package version, attendance, entry logs, verification outcomes, reconciliation close; exportable per session.
- **Rules and edge cases:**
  1. The package composes per ARE-623 rules with paper-specific sections.
  2. Entry amendments (ARE-687) list with their reasons.
  3. The package access follows workspace roles (ARE-289).
  4. Retention follows ARE-472.
  5. The package states what it does not contain (no room video, no proctoring signals), plainly.
- **Data:** Session audit rows.
- **API and events:** Exam routes; export paths.
- **UI:** Audit package surfaces.
- **Repo placement:** Workspaces.
- **Dependencies:** ARE-289, ARE-472, ARE-623, ARE-684.
- **Acceptance:**
  - [ ] Section completeness (unit test).
  - [ ] Scope honesty (copy check).
- **Test plan:** Unit; copy check.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
