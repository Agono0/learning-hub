# 24.80 Exam check-in depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-588+). Anchors: live sessions ARE-221, windows ARE-226, classroom ARE-492, integrity ARE-347.

### ARE-588 Check-in codes for live windows

- **Parent / sub-features:** ARE-221.
- **What it does:** a live exam window can require check-in: the teacher displays a short code and learners enter it before the attempt unlocks.
- **Rules and edge cases:**
  1. The code is per window, generated at window open, and rotates on a stated interval (default 5 minutes `proposal`).
  2. The pre-start screen states check-in is required before the learner commits.
  3. Wrong-code attempts show remaining tries without lockout theatrics; the code simply rotates.
  4. The code is a presence signal, not identity proof; the docs say so plainly.
  5. Check-in state syncs with the attempt row.
- **Data:** Check-in rows per window per learner.
- **API and events:** Exam routes; local session routes.
- **UI:** Check-in flow.
- **Repo placement:** Exam player; classroom surfaces.
- **Dependencies:** ARE-221, ARE-226, ARE-248.
- **Acceptance:**
  - [ ] Rotation honored (unit test).
  - [ ] Unlock only after check-in (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-589 Roster reconciliation

- **Parent / sub-features:** ARE-588.
- **What it does:** the teacher's board reconciles check-ins against the roster: present, absent, checked-in-late, with export.
- **Rules and edge cases:**
  1. Late check-ins mark with their minutes-late from the window start.
  2. Reconciliation feeds absence recording (ARE-576) as suggestions, never auto-marks.
  3. The export lists check-in times per learner.
  4. Rosters come from the workspace member list (ARE-289).
  5. The board updates live during the window from local session data.
- **Data:** Reconciliation rows.
- **API and events:** Exam routes; workspace routes.
- **UI:** Roster board.
- **Repo placement:** Workspaces; classroom surfaces.
- **Dependencies:** ARE-216, ARE-289, ARE-576, ARE-588.
- **Acceptance:**
  - [ ] Suggestion not auto-mark (unit test).
  - [ ] Export accurate (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-590 Remote check-in honesty

- **Parent / sub-features:** ARE-588.
- **What it does:** for remote exams, check-in codes prove only that the learner received the code; the docs state what remote check-in cannot prove.
- **Rules and edge cases:**
  1. The window states its check-in model (in-room code display versus distributed code) to learners.
  2. Distributed codes note they can be forwarded; the copy says so without accusation framing.
  3. Proctoring features (ARE-347) list separately with their own consent flow (ARE-540).
  4. Teachers see check-in source (local session versus remote entry) per learner where distinguishable.
  5. The docs state check-in is one signal among several, never sole evidence.
- **Data:** Check-in source flags.
- **API and events:** Exam routes.
- **UI:** Check-in displays.
- **Repo placement:** Exam player; workspaces.
- **Dependencies:** ARE-347, ARE-540, ARE-588.
- **Acceptance:**
  - [ ] Source flagged (handler test).
  - [ ] Honesty copy present (copy check).
- **Test plan:** Handler; copy check.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales ship.

### ARE-591 Check-in failure paths

- **Parent / sub-features:** ARE-588.
- **What it does:** learners who cannot check in (code unseen, device offline) get documented fallback paths per window policy.
- **Rules and edge cases:**
  1. The fallback (teacher manual check-in) states on the failure screen where the window allows it.
  2. Manual check-ins mark as manual in reconciliation (ARE-589).
  3. Windows without fallback state so before the window starts.
  4. Offline devices check in on reconnect with the attempt marked pre-check-in-started where the exam allows, stated.
  5. The failure screen never counts against attempts.
- **Data:** Manual check-in rows.
- **API and events:** Exam routes.
- **UI:** Check-in failure screens.
- **Repo placement:** Exam player; workspaces.
- **Dependencies:** ARE-141, ARE-588, ARE-589.
- **Acceptance:**
  - [ ] Manual marking (handler test).
  - [ ] No attempt consumption (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-592 Check-in privacy

- **Parent / sub-features:** ARE-588.
- **What it does:** check-in data (times, sources) is workspace-scoped; learners see their own check-in records in history.
- **Rules and edge cases:**
  1. The learner's record shows check-in time and source per window.
  2. Check-in data exports with the learner's own export (ARE-476 rules).
  3. No check-in data feeds cross-workspace analytics (ARE-585 rule).
  4. Retention follows ARE-472 windows.
  5. The records state what check-in proves (ARE-590) wherever they render.
- **Data:** Check-in rows.
- **API and events:** Exam routes; export paths.
- **UI:** Learner check-in records.
- **Repo placement:** Results; workspaces.
- **Dependencies:** ARE-472, ARE-476, ARE-585, ARE-588.
- **Acceptance:**
  - [ ] Learner view accurate (handler test).
  - [ ] Export inclusion (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-593 Check-in accessibility

- **Parent / sub-features:** ARE-588.
- **What it does:** check-in works by large-type display of the code, teacher read-aloud, and accessible input, per accessibility settings.
- **Rules and edge cases:**
  1. The projected code (ARE-492) renders at high contrast with generous size.
  2. The input accepts the code by typing or dictation where available (PLY-002).
  3. Screen-reader flow for check-in is a scripted manual test case.
  4. The code uses unambiguous characters only (no 0/O, 1/I), documented.
  5. Timing accommodations (ARE-452) extend check-in windows where configured.
- **Data:** None beyond check-in rows.
- **API and events:** Exam routes.
- **UI:** Check-in surfaces.
- **Repo placement:** Exam player; classroom surfaces.
- **Dependencies:** ARE-242, ARE-452, ARE-492, PLY-002.
- **Acceptance:**
  - [ ] Character set constraint (unit test).
  - [ ] Reader flow (manual scripted pass).
- **Test plan:** Unit; manual.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Code entry renders RTL-safe.
