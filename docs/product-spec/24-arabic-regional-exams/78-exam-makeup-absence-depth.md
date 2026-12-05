# 24.78 Exam makeup and absence handling depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-576+). Anchors: windows ARE-226, scheduling ARE-504, retakes ARE-456, report cards ARE-564.

### ARE-576 Absence recording

- **Parent / sub-features:** ARE-226.
- **What it does:** teachers mark absences per window with a reason category; the learner sees the absence mark and what it means for their record.
- **Rules and edge cases:**
  1. Categories are fixed (excused, unexcused, pending-review) plus free-text note.
  2. Pending-review absences convert to a final category; the conversion notifies the learner (ARE-429 pattern).
  3. Absence marks show in the learner's history distinct from scores.
  4. Report cards (ARE-564) render absences as stated marks, never as zero scores.
  5. Bulk absence marking exists for whole-class events with per-learner review.
- **Data:** Absence rows.
- **API and events:** Exam routes; workspace routes.
- **UI:** Absence marking; learner view.
- **Repo placement:** Workspaces; results.
- **Dependencies:** ARE-226, ARE-429, ARE-564.
- **Acceptance:**
  - [ ] Category flow (handler test).
  - [ ] Not-zero rendering (UI test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-577 Makeup window scheduling

- **Parent / sub-features:** ARE-576.
- **What it does:** excused absences offer a makeup window; the teacher creates it linked to the original exam with its own dates.
- **Rules and edge cases:**
  1. The makeup window shows to the affected learners only, stated.
  2. Makeup attempts use the same exam version or a fresh variant (ARE-458) per the teacher's stated choice.
  3. The makeup window follows all window rules (ARE-453 timezones, ARE-509 bands).
  4. Makeup results aggregate with the original per the exam's retake policy (ARE-457).
  5. The board (ARE-216) shows makeup completion per learner.
- **Data:** Makeup window rows.
- **API and events:** Exam routes.
- **UI:** Makeup scheduling.
- **Repo placement:** Workspaces; exam library.
- **Dependencies:** ARE-216, ARE-453, ARE-457, ARE-458, ARE-576.
- **Acceptance:**
  - [ ] Visibility scoped (handler test).
  - [ ] Aggregation per policy (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-578 Learner absence notification flow

- **Parent / sub-features:** ARE-576.
- **What it does:** learners can notify expected absence before a window with a reason; the notification routes to teachers as information, not approval requests.
- **Rules and edge cases:**
  1. The flow states the app carries the notice; acceptance is the workspace's human process.
  2. The notice lists in the teacher's board with the window.
  3. Learners see their notice status (delivered, seen where read state exists) honestly.
  4. The flow works offline with queued delivery (QUE-001).
  5. The notice never changes any mark by itself; marking stays teacher action (ARE-576).
- **Data:** Absence notice rows.
- **API and events:** Exam routes; sync engine.
- **UI:** Absence notice flow.
- **Repo placement:** Exam library; workspaces.
- **Dependencies:** ARE-216, ARE-576, QUE-001.
- **Acceptance:**
  - [ ] Delivery state honest (handler test).
  - [ ] No auto-marking (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-579 Absence effect on aggregates

- **Parent / sub-features:** ARE-576.
- **What it does:** class analytics define absence handling: excused absences exclude from averages by default, with the rule stated wherever aggregates show.
- **Rules and edge cases:**
  1. The rule states on the analytics screen and in exports.
  2. Unexcused absences count per the workspace's stated policy (as absence, not zero).
  3. Changing the rule applies to future computations; historical exports keep their rule note.
  4. Learner-facing stats show the same rule for their own rows.
  5. The policy is workspace-configurable with the options listed.
- **Data:** Aggregate policy per workspace.
- **API and events:** Analytics routes.
- **UI:** Aggregate displays.
- **Repo placement:** Workspaces; analytics; results.
- **Dependencies:** ARE-308, ARE-564, ARE-576.
- **Acceptance:**
  - [ ] Rule applied correctly (unit test).
  - [ ] Rule shown (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-580 Extended absence and plan adjustment

- **Parent / sub-features:** ARE-576.
- **What it does:** learners with extended absences (self-reported date ranges) see plan and goal surfaces adapt: prep plans shift, pace recalculates.
- **Rules and edge cases:**
  1. The date range is learner-entered with start and expected return.
  2. Exam-prep plans (ARE-071) recalc with the shift shown before applying.
  3. Streak surfaces follow STK-002 planned-break rules.
  4. Workspace windows inside the range list with their makeup options on return.
  5. The feature frames nothing as penalty; copy reviewed.
- **Data:** Absence range rows.
- **API and events:** Exam routes; exam-prep module.
- **UI:** Absence range flow.
- **Repo placement:** Study; exam library.
- **Dependencies:** ARE-071, ARE-577, STK-002, VCB-005.
- **Acceptance:**
  - [ ] Plan recalc shown (UI test).
  - [ ] No penalty framing (copy review).
- **Test plan:** UI; copy review.
- **Sources:** Repo code (exam-prep verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-581 Absence records in exports

- **Parent / sub-features:** ARE-576.
- **What it does:** absence records include in report cards and retention exports with their categories and notes.
- **Rules and edge cases:**
  1. Exports mark absence rows distinctly from attempts.
  2. Teacher notes on absences include only where the workspace policy states members see notes.
  3. The learner's own export always includes their full absence records.
  4. Retention follows ARE-479 windows.
  5. The export documents the absence category vocabulary.
- **Data:** Absence rows in exports.
- **API and events:** Export paths.
- **UI:** Export contents.
- **Repo placement:** Results; workspaces.
- **Dependencies:** ARE-476, ARE-479, ARE-564, ARE-576.
- **Acceptance:**
  - [ ] Distinct marking (unit test).
  - [ ] Vocabulary documented (copy check).
- **Test plan:** Unit; copy check.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
