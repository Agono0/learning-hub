# 16.39 Study timers and sessions

**Status:** reachable - `packages/core/src/study-plan.ts` exists and the import graph reaches it; `packages/core/tests/study-plan.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover timers, persistence, session log, breaks, timer chips, countdowns and time budgeting. Core mobile is 16.2.

### TMR-001 Study timer

- **Parent / sub-features:** TMR-000 timers. Children TMR-002 to TMR-008.
- **What it does:** A simple timer with focus and break lengths, usable by keyboard and screen reader, with no pressure language.
- **Rules and edge cases:**
  1. Presets 25 and 5, 50 and 10 (proposal), plus custom.
  2. Time left is spoken at start, halfway and end only.
  3. Timer keeps running in the background within OS limits.
  4. End cue is sound, vibration and text, each optional.
  5. Pause and resume are one action.
  6. Timers never run in exam mode.
- **Data:** `timer_state` local.
- **API and events:** event `timer.finished`.
- **UI:** a timer panel.
- **Repo placement:** `packages/core/src/timer/study.ts` (new), tests `packages/core/tests/study.test.ts` (new)
- **Dependencies:** VCT-004, HFB-003
- **Acceptance:**
  - [ ] Presets and custom.
  - [ ] Sparse announcements.
  - [ ] Cues optional.
  - [ ] None in exams.
- **Test plan:** unit with fake clock.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TMR-002 Timer survival across restarts

- **Parent / sub-features:** TMR-001.
- **What it does:** A running timer survives app restart and phone sleep by storing the end instant.
- **Rules and edge cases:**
  1. Store end time, not ticks.
  2. Clock changes handled (ONM-006).
  3. Restart shows the correct remaining time.
  4. Finished while closed shows a gentle note.
  5. Notification follows rules.
  6. Only one timer runs at a time.
- **Data:** end instant.
- **API and events:** none.
- **UI:** a restored timer.
- **Repo placement:** `packages/core/src/timer/persist.ts` (new), tests `packages/core/tests/persist.test.ts` (new)
- **Dependencies:** ONM-006
- **Acceptance:**
  - [ ] End instant stored.
  - [ ] Restart correct.
  - [ ] Note on finish.
  - [ ] One at a time.
- **Test plan:** fake clock test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TMR-003 Session log

- **Parent / sub-features:** TMR-001.
- **What it does:** Finished sessions are logged with subject and length, private to the user.
- **Rules and edge cases:**
  1. Subject is optional.
  2. Log holds 365 days (proposal).
  3. Edit and delete entries.
  4. No sharing from the log.
  5. Export CSV.
  6. Used for pace in PRG-002 only if the user allows.
- **Data:** `study_sessions`, migration `077` (placeholder).
- **API and events:** none.
- **UI:** a log list.
- **Repo placement:** `packages/core/src/timer/log.ts` (new), tests `packages/core/tests/log.test.ts` (new)
- **Dependencies:** PRG-002
- **Acceptance:**
  - [ ] Optional subject.
  - [ ] Edit and delete.
  - [ ] CSV export.
  - [ ] Private.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TMR-004 Break suggestions

- **Parent / sub-features:** TMR-001.
- **What it does:** Breaks suggest stretching or water in plain text, never pushing more work.
- **Rules and edge cases:**
  1. Messages come from a small fixed list.
  2. Can be turned off.
  3. No streak or reward language.
  4. Breaks can be skipped without penalty.
  5. Text is translated.
  6. Reduced motion respected.
- **Data:** strings.
- **API and events:** none.
- **UI:** a break card.
- **Repo placement:** `packages/core/src/timer/breaks.ts` (new), tests `packages/core/tests/breaks.test.ts` (new)
- **Dependencies:** LBL-005
- **Acceptance:**
  - [ ] Fixed list.
  - [ ] Off option.
  - [ ] No reward language.
  - [ ] Skip free.
- **Test plan:** review.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TMR-005 Timer in reading and ink screens

- **Parent / sub-features:** TMR-001.
- **What it does:** A small timer chip shows in reading and ink screens when running, hidden otherwise.
- **Rules and edge cases:**
  1. Chip shows remaining time.
  2. Tap opens the panel.
  3. Keyboard reachable.
  4. Does not cover content.
  5. Hidden in focus mode by option.
  6. Accessible name includes time.
- **Data:** none.
- **API and events:** none.
- **UI:** a chip.
- **Repo placement:** `packages/core/src/timer/chip.ts` (new), tests `packages/core/tests/chip.test.ts` (new)
- **Dependencies:** TMR-001, PRG-006
- **Acceptance:**
  - [ ] Chip shows time.
  - [ ] Reachable.
  - [ ] Does not cover content.
  - [ ] Named.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TMR-006 Countdown to a date

- **Parent / sub-features:** TMR-001.
- **What it does:** A date countdown shows days left to an exam or deadline as a number with text.
- **Rules and edge cases:**
  1. Counts calendar days.
  2. Zone handling per TZN-001.
  3. Can be hidden.
  4. No red pressure colors alone.
  5. Linked to the exams spec date when present.
  6. Past dates show passed.
- **Data:** date field.
- **API and events:** none.
- **UI:** a countdown chip.
- **Repo placement:** `packages/core/src/timer/countdown.ts` (new), tests `packages/core/tests/countdown.test.ts` (new)
- **Dependencies:** TZN-001
- **Acceptance:**
  - [ ] Days counted.
  - [ ] Can be hidden.
  - [ ] Not color alone.
  - [ ] Past handled.
- **Test plan:** unit.
- **Sources:** exams spec link unverified.
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TMR-007 Time budgeting view

- **Parent / sub-features:** TMR-001.
- **What it does:** A weekly view compares planned and logged study time per subject.
- **Rules and edge cases:**
  1. Planned comes from study plan.
  2. Logged from sessions.
  3. Bars carry numbers.
  4. No judgments in copy.
  5. Private.
  6. Works offline.
- **Data:** derived.
- **API and events:** none.
- **UI:** a weekly view.
- **Repo placement:** `packages/core/src/timer/budget.ts` (new), tests `packages/core/tests/budget.test.ts` (new)
- **Dependencies:** TMR-003
- **Acceptance:**
  - [ ] Planned vs logged.
  - [ ] Numbers on bars.
  - [ ] No judgment.
  - [ ] Offline.
- **Test plan:** unit.
- **Sources:** `packages/core/src/study-plan.ts` (verified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TMR-008 Timer evidence table

- **Parent / sub-features:** TMR-001.
- **What it does:** A table lists timer features with state and tests.
- **Rules and edge cases:**
  1. States verified, partial, open.
  2. Tests named.
  3. Updated per batch.
  4. Steps for open.
  5. No state without evidence.
  6. In the folder index.
- **Data:** markdown.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/timer/evidence.ts` (new), tests `packages/core/tests/evidence.test.ts` (new)
- **Dependencies:** TMR-001
- **Acceptance:**
  - [ ] Table.
  - [ ] Tests.
  - [ ] Updated.
  - [ ] Steps.
- **Test plan:** script.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
