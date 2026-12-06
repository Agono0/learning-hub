# 18.43 Reading session tools

**Baseline recheck, 2026-12-05, main 02520e002e:** 3 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `packages/core/src/reading.ts` exists and the import graph reaches it; `packages/core/tests/reading-extractor.test.ts` imports it; not driven in a browser.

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
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/sessions/summary.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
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
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/sessions/breaks.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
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
- **What it does:** Named tests for the reading session timer using a fake clock: active time, idle cut off, pause on leave and summary.
- **Rules and edge cases:**
  1. Fake clock starts at 10:00:00; idle limit is 120 seconds (proposal in FCL-001).
  2. Case: activity events at 0, 30 and 60 seconds then none: each gap is under 120 seconds so 60 seconds are counted, and the time after the last event is not counted; expected active time is 60 seconds.
  3. Case: events every 100 seconds for 5 events: gaps are under 120, so active time is 400 seconds.
  4. Case: events at 0 and 121 seconds: the gap of 121 is idle, so active time is 0 for that gap (the second event starts a new active run).
  5. Case: leaving the document at 50 seconds pauses at 50; returning at 500 seconds resumes without counting the 450 away.
  6. Case: a goal of 20 minutes is reached at 1200 active seconds and fires one 'Goal reached' announcement, never again that day.
  7. Case: the timer is off setting: no events are stored, summary shows nothing.
  8. Summary: two sessions of 600 and 300 seconds on one document show '15 min' total and '2 sessions'; no streak text appears anywhere.
- **Data:** Fixtures: three event sequences, one two session day, a goal of 1200 seconds.
- **API and events:** Functions under test: `startSession(clock)`, `recordActivity(state, t)`, `pause`, `resume`, `summarize(sessions)`.
- **UI:** Render tests: the timer is shown only on request, with text 'Reading time 1 min' and no animation; RTL mirror of the summary row.
- **Repo placement:** `packages/core/src/sessions/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** FCL-001
- **Acceptance:**
  - [ ] Events at 0, 30, 60 give 60 seconds.
  - [ ] Five events 100 seconds apart give 400 seconds.
  - [ ] A gap of 121 seconds is not counted.
  - [ ] Away time 450 seconds is not counted.
  - [ ] The goal announcement fires once.
  - [ ] No streak wording exists in any summary string.
- **Test plan:** Vitest `packages/core/tests/reading-session.test.ts`: `active_0_30_60_is_60`, `five_events_100s_apart_400s`, `gap_121s_idle`, `leave_return_not_counted`, `goal_1200s_announces_once`, `timer_off_stores_nothing`, `summary_15min_2_sessions`, `no_streak_words` (scans all summary strings).
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/sessions/summary.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: timer functions do not exist; the closest existing reading logic is in `packages/core/src/reading.ts` (read) which has no timer.
- **Arabic and RTL:** no direction-specific behavior.
