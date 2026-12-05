# 08.282 Ambient focus: a session the user starts from a widget on the phone's home screen

**Status:** reachable - `packages/core/src/focus-timer.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Starting a session from the app is AMB-5000, the plugin surface is `packages/core/src/plugin.ts`, and the timer is `packages/core/src/focus-timer.ts`.

### AMB-28200 A session the user starts from a widget on the phone's home screen

- **Parent / sub-features:** child of AMB-5000, children AMB-28200.1 (the widget), AMB-28200.2 (the user), AMB-28200.3 (limits)
- **What it does:** Starts the user's own last scene and length from a widget without opening the app, and never starts a different session from the one the widget shows.
- **Rules and edge cases:**
  - 1. A widget starts the user's own last scene and length, on the rule in AMB-5000.
  - 2. The app never starts a session the widget did not show, on the rule in AMB-28204.
  - 3. A user who taps the widget hears the scene start within a moment, on the rule in `packages/core/src/focus-timer.ts`.
  - 4. The app never asks a question in the widget before starting, on the rule in AMB-28200.
  - 5. A user who taps twice does not start two sessions, on the rule in AMB-28204.
  - 6. The app never counts a widget start as a different kind of session, on the rule in AMB-15603.
  - 7. A user who opens the app after a widget start sees the session running, on the rule in AMB-28200.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the widget; states: tapped.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own start.
- **Dependencies:** AMB-5000.
- **Acceptance:**
  - [ ] Last scene and length.
  - [ ] Nothing else started.
  - [ ] Starts within a moment.
  - [ ] No question asked.
  - [ ] Two taps, one session.
- **Test plan:** unit (widget path), manual script (tap the widget with the app closed).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-timer.ts` holds the session's own start at commit 37105ab and no rule covers a start from a home screen widget.
- **Arabic and RTL:** The widget's own label reads in the user's own direction, and the scene's name in its own.

### AMB-28201 A widget the phone has not refreshed

- **Parent / sub-features:** child of AMB-28201, children AMB-28201.1 (the stale widget), AMB-28201.2 (the user), AMB-28201.3 (limits)
- **What it does:** Starts a session from a widget that still shows an older scene, and never starts one the user has since changed.
- **Rules and edge cases:**
  - 1. A widget that has not refreshed says what it will start, on the rule in AMB-28200.
  - 2. The app never starts the older scene a stale widget shows, on the rule in AMB-28204.
  - 3. A user who changed their scene sees the widget catch up before it starts, on the rule in AMB-28201.
  - 4. The app never starts a session with a length the user no longer uses, on the rule in AMB-28201.
  - 5. A user who taps a stale widget hears the app's own current scene and knows it, on the rule in AMB-21000.
  - 6. The app never counts a refreshed widget as a changed setting, on the rule in AMB-28204.
  - 7. A user whose phone was off overnight sees the widget correct on wake, on the rule in AMB-28201.
- **Data:** the user's own settings.
- **API and events:** none.
- **UI:** the widget; states: stale.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own start.
- **Dependencies:** AMB-28200.
- **Acceptance:**
  - [ ] Says what it starts.
  - [ ] Nothing older started.
  - [ ] Widget catches up.
  - [ ] No old length.
  - [ ] Current scene named.
- **Test plan:** unit (stale path), manual script (change the scene, then tap the widget before it refreshes).
- **Sources:** our design.
- **Baseline:** no rule covers a widget the phone has not refreshed at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-28202 A widget on a phone with no session allowed

- **Parent / sub-features:** child of AMB-28202, children AMB-28202.1 (the refusal), AMB-28202.2 (the user), AMB-28202.3 (limits)
- **What it does:** Says why a widget cannot start a session on a phone where the app's own limit stops it, and never starts a silent session.
- **Rules and edge cases:**
  - 1. A widget on a phone that cannot play a scene says so in one line, on the rule in AMB-28200.
  - 2. The app never starts a session that makes no sound without saying why, on the rule in AMB-28204.
  - 3. A user who sees the line can open the app to the reason, on the rule in AMB-28202.
  - 4. The app never keeps the widget's own start button live when it cannot start, on the rule in AMB-28202.
  - 5. A user whose phone can play again sees the button live, on the rule in AMB-28200.
  - 6. The app never counts a refused start as a session, on the rule in AMB-15603.
  - 7. A user who taps a refused widget hears nothing and sees the line, on the rule in AMB-28202.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the widget; states: cannot start.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own start.
- **Dependencies:** AMB-28200.
- **Acceptance:**
  - [ ] Reason in one line.
  - [ ] No silent session.
  - [ ] App opens to the reason.
  - [ ] Button off when it cannot start.
  - [ ] Not counted as a session.
- **Test plan:** unit (refusal path), manual script (tap the widget on a phone where playback is blocked).
- **Sources:** our design.
- **Baseline:** no rule covers a widget on a phone with no session allowed at commit 37105ab.
- **Arabic and RTL:** The reason line reads in the user's own direction.

### AMB-28203 A widget the user removes

- **Parent / sub-features:** child of AMB-28203, children AMB-28203.1 (the removal), AMB-28203.2 (the user), AMB-28203.3 (limits)
- **What it does:** Lets a user take the widget off their home screen, and never changes their session or their record when they do.
- **Rules and edge cases:**
  - 1. A removed widget leaves the user's own scene and length as they were, on the rule in AMB-28200.
  - 2. The app never stops a running session when the widget is removed, on the rule in AMB-28204.
  - 3. A user who removes the widget keeps their own record, on the rule in AMB-15603.
  - 4. The app never counts a removal as turning a feature off, on the rule in AMB-28203.
  - 5. A user who adds the widget back sees it start the same session, on the rule in AMB-28200.
  - 6. The app never asks the user to keep the widget, on the rule in AMB-28203.
  - 7. A user who removes the widget sees no notice about it in the app, on the rule in AMB-28203.
- **Data:** the user's own settings.
- **API and events:** none.
- **UI:** the widget; states: removed.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own start.
- **Dependencies:** AMB-28200.
- **Acceptance:**
  - [ ] Settings kept.
  - [ ] Session not stopped.
  - [ ] Record kept.
  - [ ] Not a feature turned off.
  - [ ] No notice.
- **Test plan:** unit (removal path), manual script (remove the widget during a session).
- **Sources:** our design.
- **Baseline:** no rule covers a widget the user removes at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-28204 What a widget never does

- **Parent / sub-features:** child of AMB-28204, children AMB-28204.1 (the limits), AMB-28204.2 (the user), AMB-28204.3 (limits)
- **What it does:** Keeps the widget a way to start the session the user already chose, and never a second surface with its own settings.
- **Rules and edge cases:**
  - 1. A widget never starts a scene the user did not choose, on the rule in AMB-5000.
  - 2. A widget never changes the user's own length, on the rule in `packages/core/src/focus-timer.ts`.
  - 3. A widget never shows another person's own session, on the rule in AMB-22300.
  - 4. A widget never plays sound on its own, on the rule in AMB-9600.
  - 5. A widget never counts a session before the user hears it, on the rule in AMB-15603.
  - 6. A widget never holds the app's own plugin surface open, on the rule in `packages/core/src/plugin.ts`.
  - 7. A widget never sends the user a notice, on the rule in AMB-28204.
- **Data:** none.
- **API and events:** none.
- **UI:** the widget; states: any.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own start.
- **Dependencies:** AMB-28200.
- **Acceptance:**
  - [ ] Only chosen scenes.
  - [ ] Length kept.
  - [ ] No other person's session.
  - [ ] No sound on its own.
  - [ ] No notice sent.
- **Test plan:** unit (no stored change), manual script (use the widget through a day and read the record).
- **Sources:** our design.
- **Baseline:** no rule covers what a widget never does at commit 37105ab.
- **Arabic and RTL:** Direction independent.
