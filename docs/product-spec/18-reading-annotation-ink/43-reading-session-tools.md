# 18.43 Reading session tools

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover timers, goals, session summaries and focus aids in the reader. Core reading is 18.4.

### FCL-001 Reading session timer
- **Parent / sub-features:** FCL-000 reading sessions. Children FCL-002 to FCL-008.
- **What it does:** A session timer counts active reading time and ignores idle gaps.
- **Rules and edge cases:**
  1. Idle after 2 minutes (proposal).
  2. Pause on leave.
  3. Shown on request only.
  4. Stored per document.
  5. No streak pressure.
  6. Can be off.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/sessions/timer.ts` (new), tests `packages/core/tests/timer.test.ts` (new)
- **Dependencies:** PRG-001
- **Acceptance:**
  - [ ] Behavior matches the rules.
  - [ ] State is shown in text.
  - [ ] Works with keyboard.
  - [ ] Both languages.
- **Test plan:** unit and UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### FCL-002 Session goal
- **Parent / sub-features:** FCL-001.
- **What it does:** The user sets a goal in pages or minutes and sees progress in text.
- **Rules and edge cases:**
  1. Optional.
  2. Edit anytime.
  3. No penalty text.
  4. Reached state is a quiet message.
  5. Stored locally and synced.
  6. Both units.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/sessions/goal.ts` (new), tests `packages/core/tests/goal.test.ts` (new)
- **Dependencies:** FCL-001
- **Acceptance:**
  - [ ] Behavior matches the rules.
  - [ ] State is shown in text.
  - [ ] Works with keyboard.
  - [ ] Both languages.
- **Test plan:** unit and UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### FCL-003 Session summary
- **Parent / sub-features:** FCL-001.
- **What it does:** Ending a session shows pages read, time and notes made.
- **Rules and edge cases:**
  1. Skippable.
  2. One screen.
  3. Link to new notes.
  4. Export as text.
  5. No sharing by default.
  6. Arabic numerals option.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/sessions/summary.ts` (new), tests `packages/core/tests/summary.test.ts` (new)
- **Dependencies:** FCL-001
- **Acceptance:**
  - [ ] Behavior matches the rules.
  - [ ] State is shown in text.
  - [ ] Works with keyboard.
  - [ ] Both languages.
- **Test plan:** unit and UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### FCL-004 Focus mode in the reader
- **Parent / sub-features:** FCL-001.
- **What it does:** Focus mode hides chrome and notifications for the session.
- **Rules and edge cases:**
  1. Respect system settings.
  2. Exit visible.
  3. Reminders held until end.
  4. Not in conflict with PTN-007.
  5. Remembered per course.
  6. State in text.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/sessions/focus.ts` (new), tests `packages/core/tests/focus.test.ts` (new)
- **Dependencies:** PTN-007
- **Acceptance:**
  - [ ] Behavior matches the rules.
  - [ ] State is shown in text.
  - [ ] Works with keyboard.
  - [ ] Both languages.
- **Test plan:** unit and UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### FCL-005 Reading speed estimate
- **Parent / sub-features:** FCL-001.
- **What it does:** An estimate of time left uses the user's own pace.
- **Rules and edge cases:**
  1. Computed locally.
  2. Shown as a range.
  3. Off option.
  4. Not shown for ink pages.
  5. Resets with large pace change.
  6. Formula documented.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/sessions/pace.ts` (new), tests `packages/core/tests/pace.test.ts` (new)
- **Dependencies:** FCL-002
- **Acceptance:**
  - [ ] Behavior matches the rules.
  - [ ] State is shown in text.
  - [ ] Works with keyboard.
  - [ ] Both languages.
- **Test plan:** unit and UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### FCL-006 Break reminders
- **Parent / sub-features:** FCL-001.
- **What it does:** Optional gentle break prompts after set time.
- **Rules and edge cases:**
  1. Off by default.
  2. Interval 20 to 90 minutes.
  3. Prompt is a banner.
  4. Snooze.
  5. Quiet hours respected.
  6. No sound by default.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/sessions/breaks.ts` (new), tests `packages/core/tests/breaks.test.ts` (new)
- **Dependencies:** FCL-001
- **Acceptance:**
  - [ ] Behavior matches the rules.
  - [ ] State is shown in text.
  - [ ] Works with keyboard.
  - [ ] Both languages.
- **Test plan:** unit and UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### FCL-007 Session history view
- **Parent / sub-features:** FCL-001.
- **What it does:** A list of past sessions per document with filters.
- **Rules and edge cases:**
  1. Date filter.
  2. Totals.
  3. Delete history.
  4. Export.
  5. Local first.
  6. No leaderboard.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/sessions/history.ts` (new), tests `packages/core/tests/history.test.ts` (new)
- **Dependencies:** FCL-003
- **Acceptance:**
  - [ ] Behavior matches the rules.
  - [ ] State is shown in text.
  - [ ] Works with keyboard.
  - [ ] Both languages.
- **Test plan:** unit and UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### FCL-008 Reading session tests
- **Parent / sub-features:** FCL-001.
- **What it does:** Tests for timing, idle and summary.
- **Rules and edge cases:**
  1. Fake clock tests.
  2. Idle edge cases.
  3. Sync of goals.
  4. UI checks.
  5. RTL snapshots.
  6. CI run.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/sessions/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** FCL-001
- **Acceptance:**
  - [ ] Behavior matches the rules.
  - [ ] State is shown in text.
  - [ ] Works with keyboard.
  - [ ] Both languages.
- **Test plan:** unit and UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
