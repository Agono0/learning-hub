# 24.32 Exam privacy depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-288+). Anchors: privacy dashboard PER-006, share rules ARE-008, audit trail ARE-170.

### ARE-288 Per-exam dashboard visibility

- **Parent / sub-features:** ARE-203.
- **What it does:** a learner hides specific exams from the exams home and dashboard widget without archiving them.
- **Rules and edge cases:**
  1. Hidden exams stay reachable through search (ARE-206) and the all-exams list behind a show-hidden toggle.
  2. Countdown notifications (ARE-158) keep firing unless turned off separately; the hide screen says so.
  3. Hidden state syncs per account.
  4. The dashboard widget (ARE-204) never shows hidden exams.
- **Data:** Visibility flag per exam.
- **API and events:** Exams routes.
- **UI:** Hide action; show-hidden toggle.
- **Repo placement:** Exams area.
- **Dependencies:** ARE-158, ARE-203, ARE-204, ARE-206.
- **Acceptance:**
  - [ ] Hidden exams absent from home and widget (UI test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-289 Attempt visibility to teachers, precise scope

- **Parent / sub-features:** ARE-218.
- **What it does:** the share scope for teacher exams states exactly which attempt fields the teacher sees, and the learner reviews it before joining.
- **Rules and edge cases:**
  1. The scope list names fields: scores, section marks, timing, answers where manual grading applies; it states what is never shared (notes, journal ARE-284, other exams).
  2. Changes to scope apply to future attempts only and announce to members (ARE-192 mechanics).
  3. The learner exports the same view the teacher sees (ARE-218) to verify it.
  4. Leaving the workspace stops new visibility; past attempts follow the share terms shown at the time.
- **Data:** Scope rows per share.
- **API and events:** Share routes.
- **UI:** Scope screen; preview.
- **Repo placement:** Share area; exams area.
- **Dependencies:** ARE-008, ARE-192, ARE-218, ARE-284.
- **Acceptance:**
  - [ ] The teacher response contains only scoped fields (handler test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Scope strings are catalog entries.

### ARE-290 Screenshot and copy behavior statement

- **Parent / sub-features:** ARE-196.
- **What it does:** exam screens state honestly what the app does about screenshots: nothing technical; integrity relies on policy, not blocking.
- **Rules and edge cases:**
  1. Where a platform offers screenshot detection, the attempt logs the event (ARE-170); the app never claims to prevent capture.
  2. The pre-start screen includes this statement where the teacher enabled integrity options (ARE-196).
  3. The statement is fixed product copy, not per-exam editable.
  4. No fake protection UI exists anywhere.
- **Data:** Detection events where supported.
- **API and events:** Attempt routes.
- **UI:** Statement on pre-start.
- **Repo placement:** Exam-sim.
- **Dependencies:** ARE-170, ARE-196.
- **Acceptance:**
  - [ ] A detection event writes to the trail where the platform supports it (manual check).
- **Test plan:** Manual; unit (copy).
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Statement translates through TWF.

### ARE-291 Anonymized exports for research or portfolios

- **Parent / sub-features:** ARE-149.
- **What it does:** the learner exports results without identifying fields: no name, no email, alias optional.
- **Rules and edge cases:**
  1. The export strips identifiers and marks itself anonymized in the header.
  2. The alias appears only by explicit choice (PFL-001).
  3. Anonymized exports never include audit-trail details that identify devices or locations.
  4. The file states what was stripped.
- **Data:** Export rendering.
- **API and events:** Export route.
- **UI:** Anonymized export action.
- **Repo placement:** Stats area; export route.
- **Dependencies:** ARE-149, ARE-170, PFL-001.
- **Acceptance:**
  - [ ] The export contains no identifier fields (snapshot test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Header strings are catalog entries.

### ARE-292 Teacher data access on workspace end

- **Parent / sub-features:** ARE-194.
- **What it does:** when a workspace closes or a teacher is removed, their access to member data ends with a defined retention for records.
- **Rules and edge cases:**
  1. Access ends immediately for live data; collected records stay readable to the teacher for 90 days (`proposal`) read-only, then delete.
  2. Members see the retention window in the closure notice.
  3. The member's own copies are untouched (ARE-194 rules).
  4. The audit trail records the access end.
- **Data:** Retention rows per workspace closure.
- **API and events:** Workspace routes; share routes.
- **UI:** Closure notices.
- **Repo placement:** Workspaces; share area.
- **Dependencies:** ARE-008, ARE-170, ARE-194.
- **Acceptance:**
  - [ ] Post-window requests return gone (handler test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Notice strings are catalog entries.

### ARE-293 Exam privacy section in the dashboard

- **Parent / sub-features:** PER-006.
- **What it does:** the privacy dashboard gains an exams section: active exam shares, who sees attempts, peer features state, and links to each control.
- **Rules and edge cases:**
  1. The section lists shares with their scopes (ARE-289) and one-tap revoke per ARE-194 rules.
  2. Peer practice state (ARE-255 block) summarizes here with its settings link.
  3. The section composes from live data like the rest of PER-006.
  4. Everything renders in the UI locale.
- **Data:** Computed from share and attempt rows.
- **API and events:** Status aggregation.
- **UI:** Exam privacy section.
- **Repo placement:** Settings; privacy dashboard.
- **Dependencies:** ARE-194, ARE-255, ARE-289, PER-006.
- **Acceptance:**
  - [ ] Each listed share matches the share routes' data (handler test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
