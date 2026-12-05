# 24.64 Classroom display mode depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-492+). Anchors: offline classroom ARE-207, live sessions ARE-221, board ARE-216.

### ARE-492 Projector question mode

- **Parent / sub-features:** ARE-207.
- **What it does:** a display mode projects one question at a time for classroom answering, driven by the teacher's device.
- **Rules and edge cases:**
  1. The mode hides answers and stats until the teacher reveals, step by step.
  2. The display scales text for distance viewing with a high-contrast theme preset (THM block).
  3. Advancing works by keyboard, remote clicker keys, or tap, listed in the mode's help.
  4. The mode runs fully offline from the local pack (ARE-055).
  5. Learner devices never need to join for this mode; it is display-only, stated in the picker.
- **Data:** Session state on teacher device.
- **API and events:** Exam routes.
- **UI:** Projector mode.
- **Repo placement:** Classroom surfaces.
- **Dependencies:** ARE-055, ARE-207, THM-001.
- **Acceptance:**
  - [ ] Offline operation (integration test).
  - [ ] Stepwise reveal (UI test).
- **Test plan:** Integration; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Display renders RTL per question language (ARE-480).

### ARE-493 Live response collection

- **Parent / sub-features:** ARE-492.
- **What it does:** optionally, learners answer projected questions on their devices in the same local network session (ARE-221); results aggregate live.
- **Rules and edge cases:**
  1. Joining uses the session code flow (ARE-221), stated on the projected screen.
  2. Aggregate counts show after the teacher closes answering, never live per-person answers.
  3. Late answers after close are rejected with an on-device notice.
  4. The teacher sees participation count, not per-learner answers, during collection.
  5. Collected answers may attach to attempts only where the session was set up as graded, stated at session start.
- **Data:** Response rows per session.
- **API and events:** Exam routes; local session routes.
- **UI:** Collection displays.
- **Repo placement:** Classroom surfaces.
- **Dependencies:** ARE-221, ARE-492.
- **Acceptance:**
  - [ ] Post-close rejection (handler test).
  - [ ] Aggregate-only display (UI test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-494 Pace and timer display

- **Parent / sub-features:** ARE-492.
- **What it does:** the projected screen shows optional per-question timers with the same warning conventions as exam timers.
- **Rules and edge cases:**
  1. The timer is per question, teacher-set, and never carries exam weight unless the session is graded, stated.
  2. Warnings use large visual changes suitable for projection, not sound by default.
  3. Timer state survives teacher-device sleep via the session's timing log.
  4. The projected timer matches learner-device timers in joined sessions within one second, verified by test.
  5. Hiding the timer is a per-session toggle.
- **Data:** Timer config per session.
- **API and events:** Exam routes; local session routes.
- **UI:** Projected timer.
- **Repo placement:** Classroom surfaces.
- **Dependencies:** ARE-450, ARE-492, ARE-493.
- **Acceptance:**
  - [ ] Cross-device drift under one second (integration test).
  - [ ] Sleep survival (integration test).
- **Test plan:** Integration.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Timer numerals localize per RTL-003.

### ARE-495 Anonymous mode for classroom sessions

- **Parent / sub-features:** ARE-493.
- **What it does:** classroom sessions default to anonymous aggregation; named mode is an explicit session choice with a stated purpose.
- **Rules and edge cases:**
  1. Anonymous mode collects no names; joins identify by session-assigned codes only.
  2. Named mode states why names are needed (graded attempt attachment) before learners join.
  3. The mode shows on the projected join screen.
  4. Anonymous session data deletes at session end unless the teacher exports aggregates first, stated.
  5. Mode cannot change mid-session.
- **Data:** Session mode flag.
- **API and events:** Local session routes.
- **UI:** Join screen; mode picker.
- **Repo placement:** Classroom surfaces.
- **Dependencies:** ARE-221, ARE-493.
- **Acceptance:**
  - [ ] No names in anonymous rows (unit test).
  - [ ] End-of-session deletion (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-496 Classroom session reports

- **Parent / sub-features:** ARE-493.
- **What it does:** after a session, the teacher gets an aggregate report: per-question distribution, participation, timing, exportable.
- **Rules and edge cases:**
  1. The report contains aggregates only in anonymous mode; named mode reports per-learner rows, labeled.
  2. Exports follow the standard export set (ARE-370).
  3. The report states the session mode and code for records.
  4. Reports store locally on the teacher device with a retention note.
  5. No report leaves the device without an explicit export action.
- **Data:** Report rows per session.
- **API and events:** Local session routes; export paths.
- **UI:** Session report view.
- **Repo placement:** Classroom surfaces; workspaces.
- **Dependencies:** ARE-370, ARE-493, ARE-495.
- **Acceptance:**
  - [ ] Aggregate-only in anonymous (unit test).
  - [ ] Export works (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-497 Display mode accessibility

- **Parent / sub-features:** ARE-492.
- **What it does:** projected content meets the same accessibility bar: contrast presets, scalable text, and read-aloud of the projected question by the teacher's device on request.
- **Rules and edge cases:**
  1. The high-contrast preset passes the design-token AA checks (verified assertAA) at projection sizes.
  2. Read-aloud uses the speech module (verified) with the question's tagged language (ARE-480).
  3. Learners needing equivalents use their own device views (ARE-449) in joined sessions.
  4. The mode states that projection alone is not an accessible format for all learners, linking alternatives.
  5. Timer warnings include non-color signals.
- **Data:** None beyond session config.
- **API and events:** Exam routes; speech module.
- **UI:** Accessibility options.
- **Repo placement:** Classroom surfaces.
- **Dependencies:** ARE-242, ARE-449, ARE-480, ARE-492.
- **Acceptance:**
  - [ ] AA pass at projection scale (unit test via tokens).
  - [ ] Read-aloud language correct (unit test).
- **Test plan:** Unit.
- **Sources:** Repo code (design tokens, speech verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Read-aloud renders Arabic where voices exist (PLY-002).
