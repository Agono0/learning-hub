# 24.81 Exam section navigation rules depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-594+). Anchors: sections ARE-450, taking UX ARE-247, editor ARE-419, lifecycle ARE-017.

### ARE-594 Navigation models per exam

- **Parent / sub-features:** ARE-450.
- **What it does:** an exam declares its navigation model: linear (no back), free (jump anywhere) or sectioned (free within section); the pre-start screen states it.
- **Rules and edge cases:**
  1. The model displays with a one-line explanation before the attempt begins.
  2. Linear exams show progress as position-of-total without a jump map.
  3. Free and sectioned exams show the question map with per-question state (answered, flagged).
  4. The model never changes mid-attempt.
  5. The player enforces the model at the routing layer, tested.
- **Data:** Navigation model flag per exam.
- **API and events:** Exam routes.
- **UI:** Navigation surfaces.
- **Repo placement:** Exam player; exam editor.
- **Dependencies:** ARE-017, ARE-247, ARE-248, ARE-450.
- **Acceptance:**
  - [ ] Model enforced (UI test set).
  - [ ] Pre-start display (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-595 Section submission gates

- **Parent / sub-features:** ARE-594.
- **What it does:** sectioned exams define whether sections submit separately (locked after) or all at the end; gates state before each section.
- **Rules and edge cases:**
  1. The gate screen lists unanswered and flagged questions before section lock.
  2. Locked sections render read-only in review where the exam allows review.
  3. The gate states the lock is final, per exam policy, in plain words.
  4. Timing (ARE-450) interacts per the documented matrix (section timer expiry equals submit).
  5. The gate renders in both locales.
- **Data:** Section gate state per attempt.
- **API and events:** Exam routes.
- **UI:** Section gates.
- **Repo placement:** Exam player.
- **Dependencies:** ARE-450, ARE-594.
- **Acceptance:**
  - [ ] Lock finality (handler test).
  - [ ] Gate content accurate (UI test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales ship.

### ARE-596 Review-order constraints

- **Parent / sub-features:** ARE-594.
- **What it does:** where an exam constrains review (answers visible only after full submit, or per section), the constraints state in the pre-start screen.
- **Rules and edge cases:**
  1. The constraint list renders as plain bullets with their consequences.
  2. Post-submit review follows the exam's feedback-release rules (ARE-174) regardless of navigation model.
  3. The player never reveals answers during the attempt in any model, stated.
  4. Constraints apply identically on all platforms (DEV-005).
  5. The constraints record with the attempt for dispute context (ARE-468).
- **Data:** Constraint config per exam.
- **API and events:** Exam routes.
- **UI:** Pre-start and review surfaces.
- **Repo placement:** Exam player; results.
- **Dependencies:** ARE-174, ARE-468, ARE-594, DEV-005.
- **Acceptance:**
  - [ ] No mid-attempt reveal (code review check).
  - [ ] Constraints recorded (unit test).
- **Test plan:** Code review; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-597 Flagging and return workflow

- **Parent / sub-features:** ARE-594.
- **What it does:** flagging works in every navigation model; the return flow after submit-review lists flagged questions with jump actions.
- **Rules and edge cases:**
  1. Flags are per attempt, visible in the map and the review sheet (ARE-539).
  2. In linear exams, flags queue for the post-section or post-exam review step, stated.
  3. Flag data syncs with the attempt (ARE-570 log).
  4. The review sheet groups flagged by section.
  5. Flags clear on final submit with a note in the attempt log.
- **Data:** Flag rows per attempt.
- **API and events:** Exam routes.
- **UI:** Flag and review surfaces.
- **Repo placement:** Exam player.
- **Dependencies:** ARE-539, ARE-570, ARE-594.
- **Acceptance:**
  - [ ] Flag persistence (handler test).
  - [ ] Linear queuing (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-598 Question weighting display

- **Parent / sub-features:** ARE-594.
- **What it does:** where questions carry different weights, the exam chooses whether weights show during the attempt; the choice states on the pre-start screen.
- **Rules and edge cases:**
  1. Shown weights render per question and in the map.
  2. Hidden weights never leak through progress math; progress shows counts, not weighted percent, stated.
  3. The choice applies to review surfaces equally.
  4. Analytics always use true weights; display choice never affects grading (ARE-360).
  5. The choice is per exam, set at authoring.
- **Data:** Weight display flag per exam.
- **API and events:** Exam routes.
- **UI:** Weight displays.
- **Repo placement:** Exam player; exam editor.
- **Dependencies:** ARE-360, ARE-462, ARE-594.
- **Acceptance:**
  - [ ] No weighted progress leak (unit test).
  - [ ] Grading unaffected (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-599 Navigation accessibility contract

- **Parent / sub-features:** ARE-594.
- **What it does:** all navigation models operate by keyboard and screen reader: map grids navigate by arrows, section state announces.
- **Rules and edge cases:**
  1. The question map exposes row and column context per cell.
  2. Linear models announce position changes on advance.
  3. Section gates announce their consequences before activation (DLG-002).
  4. The contract documents per model with scripted manual tests.
  5. Shortcuts list in KBD-004.
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Navigation surfaces.
- **Repo placement:** Exam player.
- **Dependencies:** ACC-002, ARE-594, ARE-595, DLG-002, KBD-004.
- **Acceptance:**
  - [ ] Map grid navigation (manual scripted pass).
  - [ ] Announcements correct (manual pass).
- **Test plan:** Manual.
- **Sources:** WCAG knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic announcements localize.
