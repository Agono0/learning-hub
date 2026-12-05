# 08.311 Ambient focus: a session with do not disturb on

**Status:** reachable - `packages/core/src/focus-timer.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session the user pauses with the phone's own button is AMB-27000, a session whose end the user cannot hear is AMB-26300, and the timer lives in `packages/core/src/focus-timer.ts`.

### AMB-31100 A session with do not disturb on

- **Parent / sub-features:** child of AMB-27000, children AMB-31100.1 (the setting), AMB-31100.2 (the listener), AMB-31100.3 (limits)
- **What it does:** Plays a scene with the phone's own do not disturb on, and never turns that setting off or changes what it blocks.
- **Rules and edge cases:**
  - 1. A session plays as any other with do not disturb on, on the rule in AMB-27000.
  - 2. The app never turns do not disturb off, on the rule in AMB-31104.
  - 3. A user who starts a session with it on sees one plain line about the end notice, on the rule in AMB-31100.
  - 4. The app never changes what do not disturb blocks, on the rule in AMB-31100.
  - 5. A user who ends the session sees do not disturb still on, on the rule in AMB-31102.
  - 6. The app never counts do not disturb as a muted session, on the rule in AMB-31104.
  - 7. A user who turns it off mid-session sees the end notice play again, on the rule in AMB-31101.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the player; states: do not disturb on.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own end.
- **Dependencies:** AMB-27000.
- **Acceptance:**
  - [ ] Session plays.
  - [ ] Setting untouched.
  - [ ] Line about the end.
  - [ ] Nothing blocked differently.
  - [ ] Notice back when off.
- **Test plan:** unit (setting path), manual script (start a session with do not disturb on).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-timer.ts` holds the session's own end at commit 37105ab and no rule covers a session with do not disturb on.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-31101 An end notice under do not disturb

- **Parent / sub-features:** child of AMB-31100, children AMB-31101.1 (the notice), AMB-31101.2 (the listener), AMB-31101.3 (limits)
- **What it does:** Keeps the session's own end notice playing under do not disturb when the user allows the app, and never assumes it will be heard.
- **Rules and edge cases:**
  - 1. A session's own end notice plays under do not disturb when the user allows the app, on the rule in AMB-31100.
  - 2. The app never assumes a notice will be heard under do not disturb, on the rule in AMB-31104.
  - 3. A user who does not allow the app sees the end on screen only, on the rule in AMB-31101.
  - 4. The app never asks for that allowance more than once, on the rule in AMB-31101.
  - 5. A user who set a spoken notice hears it only when allowed, on the rule in AMB-9500.
  - 6. The app never counts an unheard notice as a missed session, on the rule in AMB-31104.
  - 7. A user who allows the app later hears the next notice, on the rule in AMB-31101.
- **Data:** the session's own end notice.
- **API and events:** none.
- **UI:** the player; states: notice allowed.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own end.
- **Dependencies:** AMB-31100.
- **Acceptance:**
  - [ ] Notice plays when allowed.
  - [ ] Nothing assumed.
  - [ ] Screen-only when not.
  - [ ] Asked once.
  - [ ] Next notice after allowing.
- **Test plan:** unit (allowance path), manual script (end a session under do not disturb with and without the allowance).
- **Sources:** our design.
- **Baseline:** no rule covers an end notice under do not disturb at commit 37105ab.
- **Arabic and RTL:** The screen's own words read in the user's direction.

### AMB-31102 Do not disturb the user turns off mid-session

- **Parent / sub-features:** child of AMB-31100, children AMB-31102.1 (the change), AMB-31102.2 (the listener), AMB-31102.3 (limits)
- **What it does:** Leaves the scene and the timer as they were when the user turns do not disturb off, and never restarts anything.
- **Rules and edge cases:**
  - 1. A scene plays on when do not disturb goes off, on the rule in AMB-31100.
  - 2. The app never restarts a scene for the change, on the rule in AMB-31104.
  - 3. A user who turns it off sees the timer where it was, on the rule in AMB-31102.
  - 4. The app never changes the volume for the change, on the rule in AMB-31102.
  - 5. A user who gets a message after the change hears no app sound, on the rule in AMB-31100.
  - 6. The app never counts the change as a new session, on the rule in AMB-31104.
  - 7. A user who turns it back on sees the session as before, on the rule in AMB-31102.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the player; states: setting changed.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own end.
- **Dependencies:** AMB-31100.
- **Acceptance:**
  - [ ] Scene plays on.
  - [ ] Nothing restarted.
  - [ ] Timer kept.
  - [ ] Volume kept.
  - [ ] Back on works.
- **Test plan:** unit (change path), manual script (turn do not disturb off during a session).
- **Sources:** our design.
- **Baseline:** no rule covers do not disturb turned off mid-session at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-31103 A session that ends while do not disturb is on

- **Parent / sub-features:** child of AMB-31100, children AMB-31103.1 (the end), AMB-31103.2 (the listener), AMB-31103.3 (limits)
- **What it does:** Records the end of a session under do not disturb, and never leaves the timer running because a notice was not heard.
- **Rules and edge cases:**
  - 1. A session that ends under do not disturb records its end, on the rule in AMB-31100.
  - 2. The app never leaves the timer running because a notice was not heard, on the rule in AMB-31104.
  - 3. A user who opens the phone later sees the end on screen, on the rule in AMB-31103.
  - 4. The app never keeps playing after the end, on the rule in AMB-31103.
  - 5. A user who set a spoken notice hears nothing and sees the end on screen, on the rule in AMB-31100.
  - 6. The app never counts a silent end as a missed session, on the rule in AMB-31104.
  - 7. A user who ends early sees the length so far kept, on the rule in AMB-31103.
- **Data:** the session's own end.
- **API and events:** none.
- **UI:** the player; states: ended quietly.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own end.
- **Dependencies:** AMB-31100.
- **Acceptance:**
  - [ ] End recorded.
  - [ ] Timer stopped.
  - [ ] End on screen.
  - [ ] Nothing playing after.
  - [ ] Length kept.
- **Test plan:** unit (end path), manual script (let a session end under do not disturb and open the phone).
- **Sources:** our design.
- **Baseline:** no rule covers a session that ends while do not disturb is on at commit 37105ab.
- **Arabic and RTL:** The end's own words read in the user's direction.

### AMB-31104 What do not disturb never changes

- **Parent / sub-features:** child of AMB-31100, children AMB-31104.1 (the limits), AMB-31104.2 (the listener), AMB-31104.3 (limits)
- **What it does:** Keeps do not disturb the phone's own setting, and never a change to the scene, the timer or the record.
- **Rules and edge cases:**
  - 1. Do not disturb never changes the scene's own layers, on the rule in AMB-31104.
  - 2. Do not disturb never changes the timer's own length, on the rule in `packages/core/src/focus-timer.ts`.
  - 3. Do not disturb never changes the volume the user set, on the rule in AMB-30300.
  - 4. Do not disturb never changes the session's own record, on the rule in AMB-31104.
  - 5. Do not disturb never changes the phone's own other settings, on the rule in AMB-31104.
  - 6. Do not disturb never changes the scene's own order of layers, on the rule in AMB-29900.
  - 7. Do not disturb never changes what the app stores about the user, on the rule in AMB-31104.
- **Data:** none.
- **API and events:** none.
- **UI:** the player; states: any setting.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own end.
- **Dependencies:** AMB-31100.
- **Acceptance:**
  - [ ] Layers kept.
  - [ ] Timer kept.
  - [ ] Volume kept.
  - [ ] Record kept.
  - [ ] Other settings kept.
- **Test plan:** unit (no stored change), manual script (run with and without do not disturb and compare the record).
- **Sources:** our design.
- **Baseline:** no rule covers what do not disturb never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
