# 08.305 Ambient focus: the phone's own alarm at the same minute as the timer

**Status:** reachable - `packages/core/src/focus-timer.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A timer alarm the user silences before it rings is AMB-25800, a session whose end the user cannot hear is AMB-26300, and the timer lives in `packages/core/src/focus-timer.ts`.

### AMB-30500 The phone's own alarm at the same minute as the timer

- **Parent / sub-features:** child of AMB-25800, children AMB-30500.1 (the clash), AMB-30500.2 (the listener), AMB-30500.3 (limits)
- **What it does:** Says plainly when the phone's own alarm and the timer end in the same minute, and never changes either one.
- **Rules and edge cases:**
  - 1. A user who sets a timer that ends in the same minute as the phone's own alarm sees one plain line, on the rule in AMB-25800.
  - 2. The app never changes the phone's own alarm, on the rule in AMB-30504.
  - 3. A user who sees the line can move either the timer or the alarm, on the rule in AMB-30500.
  - 4. The app never moves the timer on its own to avoid the alarm, on the rule in AMB-30500.
  - 5. A user who keeps both sees the timer end as set, on the rule in AMB-30502.
  - 6. The app never counts the clash as a missed session, on the rule in AMB-30504.
  - 7. A user who moves the timer by a minute sees the line go, on the rule in AMB-30501.
- **Data:** the timer's own end time.
- **API and events:** none.
- **UI:** the timer; states: clash with an alarm.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the timer's own end.
- **Dependencies:** AMB-25800.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Alarm untouched.
  - [ ] Either can be moved.
  - [ ] Timer not moved for them.
  - [ ] Line gone after a move.
- **Test plan:** unit (clash path), manual script (set an alarm and a timer for the same minute).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-timer.ts` holds the timer's own end at commit 37105ab and no rule covers a clash with the phone's own alarm.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-30501 A timer end the alarm's own screen hides

- **Parent / sub-features:** child of AMB-30500, children AMB-30501.1 (the hidden end), AMB-30501.2 (the listener), AMB-30501.3 (limits)
- **What it does:** Keeps a session's own end recorded when the phone's alarm takes the screen, and never leaves the user unsure whether it ended.
- **Rules and edge cases:**
  - 1. A session that ends while the alarm's own screen is up records its end, on the rule in AMB-30500.
  - 2. The app never leaves the user unsure whether the session ended, on the rule in AMB-30504.
  - 3. A user who dismisses the alarm sees the session's own end on screen, on the rule in AMB-30501.
  - 4. The app never silences the phone's own alarm for the session's end, on the rule in AMB-30501.
  - 5. A user who set a spoken notice hears it after the alarm, on the rule in AMB-9500.
  - 6. The app never counts the alarm as a break, on the rule in AMB-30504.
  - 7. A user who opens the record sees the session's own length as set, on the rule in AMB-30501.
- **Data:** the session's own end.
- **API and events:** none.
- **UI:** the player; states: alarm on screen.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the timer's own end.
- **Dependencies:** AMB-30500.
- **Acceptance:**
  - [ ] End recorded.
  - [ ] Alarm untouched.
  - [ ] End shown after dismissal.
  - [ ] Notice after the alarm.
  - [ ] Length as set.
- **Test plan:** unit (hidden end path), manual script (let an alarm ring at the timer's own end).
- **Sources:** our design.
- **Baseline:** no rule covers a timer end the alarm's screen hides at commit 37105ab.
- **Arabic and RTL:** Direction follows the screen's own text.

### AMB-30502 A session the user starts while an alarm is due

- **Parent / sub-features:** child of AMB-30500, children AMB-30502.1 (the start), AMB-30502.2 (the listener), AMB-30502.3 (limits)
- **What it does:** Starts a session before an alarm is due without a warning it does not need, and never pauses the session when the alarm rings.
- **Rules and edge cases:**
  - 1. A session started before an alarm plays as any other, on the rule in AMB-30500.
  - 2. The app never pauses a session when an alarm rings, on the rule in AMB-30504.
  - 3. A user who hears the alarm over the scene sees the session carry on, on the rule in AMB-30502.
  - 4. The app never raises the volume when an alarm rings, on the rule in AMB-30502.
  - 5. A user who dismisses the alarm hears the scene as before, on the rule in AMB-30500.
  - 6. The app never counts an alarm as an interruption in the record, on the rule in AMB-30504.
  - 7. A user who ends the session after the alarm sees the timer's own time kept, on the rule in AMB-30502.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the player; states: alarm rings.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the timer's own end.
- **Dependencies:** AMB-30500.
- **Acceptance:**
  - [ ] Session keeps playing.
  - [ ] No pause.
  - [ ] No volume raise.
  - [ ] Nothing recorded as an interruption.
  - [ ] Timer kept.
- **Test plan:** unit (alarm path), manual script (let an alarm ring during a session).
- **Sources:** our design.
- **Baseline:** no rule covers a session started while an alarm is due at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-30503 An alarm the user sets after a session ends

- **Parent / sub-features:** child of AMB-30500, children AMB-30503.1 (the new alarm), AMB-30503.2 (the listener), AMB-30503.3 (limits)
- **What it does:** Offers to set the phone's own alarm for the time a session ends, and never sets one without the user's own yes.
- **Rules and edge cases:**
  - 1. A user can ask the app to open the phone's own alarm for the session's own end time, on the rule in AMB-30500.
  - 2. The app never sets an alarm without the user's own yes in the phone's own screen, on the rule in AMB-30504.
  - 3. A user who asks sees the end time filled in, on the rule in AMB-30503.
  - 4. The app never changes an alarm the user already set, on the rule in AMB-30503.
  - 5. A user who cancels in the phone's own screen sees no alarm set, on the rule in AMB-30500.
  - 6. The app never counts an offered alarm as a set one, on the rule in AMB-30504.
  - 7. A user who sets it sees the alarm ring at the session's own end, on the rule in AMB-30503.
- **Data:** the session's own end time.
- **API and events:** none.
- **UI:** the player; states: alarm offered.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the timer's own end.
- **Dependencies:** AMB-30500.
- **Acceptance:**
  - [ ] End time filled.
  - [ ] Nothing set without a yes.
  - [ ] Existing alarms kept.
  - [ ] Cancel leaves nothing.
  - [ ] Alarm rings at the end.
- **Test plan:** unit (offer path), manual script (offer an alarm and cancel it).
- **Sources:** our design.
- **Baseline:** no rule covers an alarm the user sets after a session ends at commit 37105ab.
- **Arabic and RTL:** The time reads in the user's own direction.

### AMB-30504 What the phone's own alarm never changes

- **Parent / sub-features:** child of AMB-30500, children AMB-30504.1 (the limits), AMB-30504.2 (the listener), AMB-30504.3 (limits)
- **What it does:** Keeps the phone's own alarm the phone's business, and never a change to the session, the scene or the record.
- **Rules and edge cases:**
  - 1. An alarm never changes the scene's own layers, on the rule in AMB-30504.
  - 2. An alarm never changes the timer's own length, on the rule in `packages/core/src/focus-timer.ts`.
  - 3. An alarm never changes the volume the user set, on the rule in AMB-30303.
  - 4. An alarm never changes the session's own record, on the rule in AMB-30504.
  - 5. An alarm never changes the phone's own other alarms, on the rule in AMB-30504.
  - 6. An alarm never changes the scene's own order of layers, on the rule in AMB-29900.
  - 7. An alarm never changes what the app stores about the user, on the rule in AMB-30504.
- **Data:** none.
- **API and events:** none.
- **UI:** the player; states: any alarm.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the timer's own end.
- **Dependencies:** AMB-30500.
- **Acceptance:**
  - [ ] Layers kept.
  - [ ] Timer kept.
  - [ ] Volume kept.
  - [ ] Record kept.
  - [ ] Other alarms kept.
- **Test plan:** unit (no stored change), manual script (let an alarm ring and compare the session's own record).
- **Sources:** our design.
- **Baseline:** no rule covers what the phone's own alarm never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
