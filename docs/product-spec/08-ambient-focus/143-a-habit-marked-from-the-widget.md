# 08.143 Ambient focus: a habit marked from the widget

**Status:** reachable - `apps/web/src/components/dashboard/widgets.tsx` exists and the import graph reaches it; `packages/core/tests/habits.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Habits and their counts live in `packages/core/src/habits.ts` and a habit's mark is AMB-11300. The widget grid is `apps/web/src/components/dashboard/widgets.tsx` and a session from the widget is AMB-12800.

### AMB-14300 A habit marked from the widget

- **Parent / sub-features:** child of AMB-11300, children AMB-14300.1 (the mark), AMB-14300.2 (the widget), AMB-14300.3 (limits)
- **What it does:** Lets the user mark a habit on the widget without opening the habit's own screen.
- **Rules and edge cases:**
  - 1. A mark made on the widget counts as a mark made on the habit's screen and the app never keeps two kinds of mark.
  - 2. The widget shows the habit as marked at once and the app never waits for a save.
  - 3. A mark on the widget while the app is offline is kept and sent when the app is back online.
  - 4. The app never marks a habit on the widget without a press and never marks one on a timer.
  - 5. A second press on the same day does nothing and the app never counts it twice, on the rule in AMB-11900.
  - 6. The app never shows a line after a mark from the widget.
  - 7. A mark from the widget lands on the day the press was made and the app never moves it to the day the app saw it.
- **Data:** habit marks table, one row per habit and day, written from the widget path.
- **API and events:** PATCH `/api/habits/:id/mark`; emits `habit.marked`.
- **UI:** the widget grid; states: unmarked, marked, queued offline.
- **Repo placement:** core habits module `packages/core/src/habits.ts`, db repo `packages/db/src/repos/habits.ts`, web component `apps/web/src/components/dashboard/widgets.tsx`.
- **Dependencies:** AMB-11300, AMB-11900, AMB-12800.
- **Acceptance:**
  - [ ] One kind of mark.
  - [ ] Shows at once.
  - [ ] Offline mark kept.
  - [ ] No mark without a press.
  - [ ] Second press does nothing.
- **Test plan:** unit (mark from the widget path), UI (widget press), manual script (mark offline, then go online).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/components/dashboard/widgets.tsx` draws habit widgets at commit 37105ab and carries no mark control.
- **Arabic and RTL:** The widget's habit name follows the page's direction and its day uses the device's own calendar.

### AMB-14301 A habit marked from the widget while a session runs

- **Parent / sub-features:** child of AMB-14300, children AMB-14301.1 (the session), AMB-14301.2 (the mark), AMB-14301.3 (limits)
- **What it does:** Keeps a session running when the user marks a habit on the widget beside it.
- **Rules and edge cases:**
  - 1. A mark made while a session runs leaves the session running and the app never ends it.
  - 2. The app never adds the session's minutes to the habit's own count.
  - 3. The app never pauses the session for a mark and never restarts the scene.
  - 4. The mark lands on the day the session runs on and the app never moves it at midnight, on the rule in AMB-13603.
  - 5. The app never shows the session's length on the habit's widget.
  - 6. The app never shows a line about a mark made during a session.
  - 7. A mark made while the session is paused counts the same way.
- **Data:** habit marks row plus the running session's day.
- **API and events:** PATCH `/api/habits/:id/mark`.
- **UI:** the widget grid beside the session screen; states: mark during a session, mark while paused.
- **Repo placement:** core habits module, web component `apps/web/src/components/dashboard/widgets.tsx`.
- **Dependencies:** AMB-14300, AMB-13603, AMB-13800.
- **Acceptance:**
  - [ ] Session keeps running.
  - [ ] Minutes not added to the habit.
  - [ ] Scene not restarted.
  - [ ] Mark on the session's day.
  - [ ] No line shown.
- **Test plan:** unit (mark during a session), manual script (start a session, mark a habit, watch both).
- **Sources:** our design.
- **Baseline:** `[ ]` no mark control exists on a widget at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-14302 A widget with many habits

- **Parent / sub-features:** child of AMB-14300, children AMB-14302.1 (the rows), AMB-14302.2 (a mark), AMB-14302.3 (limits)
- **What it does:** Keeps a widget with several habits usable, so a mark lands on the habit the user pressed.
- **Rules and edge cases:**
  - 1. A widget with several habits shows them in the habit list's own order and the app never reorders them by the time of day.
  - 2. A press marks the habit under the press and the app never marks the nearest one.
  - 3. The app never shrinks a habit's name to fit a row and never cuts it without a mark.
  - 4. A widget with more habits than fit shows the first few and the app never scrolls inside the widget.
  - 5. The app never shows a count of marked habits on the widget.
  - 6. The app never shows a line about a full widget.
  - 7. A mark on the last visible habit works the same as on the first.
- **Data:** none.
- **API and events:** none.
- **UI:** the widget grid; states: few habits, many habits, press on a row.
- **Repo placement:** core habits module, web component `apps/web/src/components/dashboard/widgets.tsx`.
- **Dependencies:** AMB-14300.
- **Acceptance:**
  - [ ] Habit order kept.
  - [ ] Press marks the right habit.
  - [ ] Names not cut.
  - [ ] No scroll inside the widget.
  - [ ] No line shown.
- **Test plan:** unit (row hit test), UI (widget with four habits), manual script (mark the last row).
- **Sources:** our design.
- **Baseline:** `[ ]` no mark control exists on a widget at commit 37105ab.
- **Arabic and RTL:** Rows follow the widget's direction and a name is cut at the widget's own edge in each direction.

### AMB-14303 A mark from the widget that fails

- **Parent / sub-features:** child of AMB-14300, children AMB-14303.1 (the fail), AMB-14303.2 (the words), AMB-14303.3 (limits)
- **What it does:** Keeps a mark the app could not send from looking like a mark that landed.
- **Rules and edge cases:**
  - 1. A mark the app could not send stays in the app's own holding place and the app never drops it.
  - 2. The widget shows the mark as waiting and the app never shows it as sent.
  - 3. The app never shows an error box on the widget and never shows a code.
  - 4. The app never asks the user to press again while a mark is waiting.
  - 5. A mark that fails twice stays waiting and the app never gives up on it.
  - 6. The app never shows a line about a waiting mark beyond the widget's own state.
  - 7. A waiting mark is sent when the app is back online without a press.
- **Data:** marks held by the app with a waiting flag until the send succeeds.
- **API and events:** PATCH retried by the app's own sync path.
- **UI:** the widget grid; states: waiting, sent, failed twice.
- **Repo placement:** core habits module, web component `apps/web/src/components/dashboard/widgets.tsx`.
- **Dependencies:** AMB-14300.
- **Acceptance:**
  - [ ] Mark held.
  - [ ] Waiting shown.
  - [ ] No error box.
  - [ ] No second press asked.
  - [ ] Sent without a press.
- **Test plan:** unit (mark held and sent), UI (block the request), manual script (mark offline, then go online).
- **Sources:** our design.
- **Baseline:** `[ ]` no mark control exists on a widget at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-14304 What a mark from the widget never does

- **Parent / sub-features:** child of AMB-14300, children AMB-14304.1 (no streak), AMB-14304.2 (no report), AMB-14304.3 (limits)
- **What it does:** Keeps a widget mark a plain mark and never a score, a nudge or a message about the user.
- **Rules and edge cases:**
  - 1. The app never shows a streak or a score on the widget.
  - 2. The app never sends a notification or a sound for an unmarked habit.
  - 3. The app never reports a mark to a service, including the model features.
  - 4. The app never tells another person that the user marked a habit.
  - 5. The app never changes a habit's own order because of how often it is marked.
  - 6. The app never marks a habit for the user and never marks one on a schedule.
  - 7. The help states in one sentence that a mark on the widget is the same as a mark on the habit.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** AMB-14300.
- **Acceptance:**
  - [ ] No streak or score.
  - [ ] No notification.
  - [ ] Nothing reported.
  - [ ] No automatic mark.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no notification path reads a habit, manual script (leave a habit unmarked).
- **Sources:** our design.
- **Baseline:** `[ ]` no mark control exists on a widget at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
