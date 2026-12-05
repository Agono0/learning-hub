# 08.382 Ambient focus: a session in a waiting room

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene that masks noise from outside is AMB-36800, a session that ends when a meeting starts is AMB-37200, and output levels live in `apps/web/src/lib/audio-engine.ts`.

### AMB-38200 A session in a waiting room

- **Parent / sub-features:** child of AMB-36800, children AMB-38200.1 (the room), AMB-38200.2 (the user), AMB-38200.3 (limits)
- **What it does:** Keeps a session low and steady in a shared waiting room, and never plays loud enough for the people nearby to hear it.
- **Rules and edge cases:**
  - 1. A session in a waiting room starts at a low level, on the rule in AMB-36800.
  - 2. The app never plays loud enough for others to hear, on the rule in AMB-38204.
  - 3. A user who starts one sees the low level named, on the rule in AMB-38200.
  - 4. The app never changes the scene's own layers for the room, on the rule in AMB-38200.
  - 5. A user who listens hears the scene steady, on the rule in AMB-38202.
  - 6. The app never counts the low level as a fault, on the rule in AMB-38204.
  - 7. A user who raises the level keeps the new level, on the rule in AMB-38201.
- **Data:** the session's own level.
- **API and events:** none.
- **UI:** the session screen; states: waiting room.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for output levels.
- **Dependencies:** AMB-36800.
- **Acceptance:**
  - [ ] Low start.
  - [ ] Nobody else hears it.
  - [ ] Level named.
  - [ ] Layers kept.
  - [ ] Raising works.
- **Test plan:** unit (room level path), manual script (start a session in a waiting room).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` holds output levels at commit 37105ab and no rule covers a shared room.
- **Arabic and RTL:** Direction independent.

### AMB-38201 A name called aloud in the room

- **Parent / sub-features:** child of AMB-38200, children AMB-38201.1 (the call), AMB-38201.2 (the user), AMB-38201.3 (limits)
- **What it does:** Lets the user turn the scene down in one touch when they listen for their name, and never leaves them missing the call.
- **Rules and edge cases:**
  - 1. A user listening for a name turns the scene down in one touch, on the rule in AMB-36800.
  - 2. The app never leaves the user missing the call, on the rule in AMB-38204.
  - 3. A user who turns it down sees the lower level named, on the rule in AMB-38201.
  - 4. The app never ends the session by turning it down, on the rule in AMB-38201.
  - 5. A user who turns it back up returns to the old level, on the rule in AMB-38202.
  - 6. The app never counts the pause as a break in the session, on the rule in AMB-38204.
  - 7. A user who forgets it hears the level return after a minute, on the rule in AMB-38200.
- **Data:** the session's own level.
- **API and events:** none.
- **UI:** the session screen; states: turned down.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for output levels.
- **Dependencies:** AMB-38200.
- **Acceptance:**
  - [ ] One touch.
  - [ ] Call heard.
  - [ ] Level named.
  - [ ] Session kept.
  - [ ] Level returns.
- **Test plan:** unit (turn down path), manual script (turn a session down and back up).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` holds output levels at commit 37105ab and no rule covers a one-touch turn down.
- **Arabic and RTL:** Direction independent.

### AMB-38202 A television playing in the room

- **Parent / sub-features:** child of AMB-38200, children AMB-38202.1 (the television), AMB-38202.2 (the user), AMB-38202.3 (limits)
- **What it does:** Suggests a masking scene when a television plays nearby, and never claims it removes the speech.
- **Rules and edge cases:**
  - 1. A user near a television is offered a masking scene, on the rule in AMB-36800.
  - 2. The app never claims it removes the speech, on the rule in AMB-38204.
  - 3. A user who takes the offer sees the scene named, on the rule in AMB-38202.
  - 4. The app never raises the level to beat the television, on the rule in AMB-38200.
  - 5. A user who declines keeps the scene they had, on the rule in AMB-38203.
  - 6. The app never asks again in the same session, on the rule in AMB-38204.
  - 7. A user who changes the scene later keeps the new one, on the rule in AMB-38201.
- **Data:** the session's own scene.
- **API and events:** none.
- **UI:** the session screen; states: offer shown.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for scenes.
- **Dependencies:** AMB-38200.
- **Acceptance:**
  - [ ] Offer shown.
  - [ ] No false claim.
  - [ ] Level kept.
  - [ ] Declining works.
  - [ ] Asked once.
- **Test plan:** unit (offer path), manual script (decline the offer and finish the session).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-soundscape.ts` holds scenes at commit 37105ab and no rule covers a nearby television.
- **Arabic and RTL:** Direction independent.

### AMB-38203 A wait that ends sooner than planned

- **Parent / sub-features:** child of AMB-38200, children AMB-38203.1 (the early end), AMB-38203.2 (the user), AMB-38203.3 (limits)
- **What it does:** Ends the session in one touch when the user is called early, and never keeps the timer counting after it ends.
- **Rules and edge cases:**
  - 1. A user called early ends the session in one touch, on the rule in AMB-37200.
  - 2. The app never keeps counting after it ends, on the rule in AMB-38204.
  - 3. A user who ends it sees the time spent named, on the rule in AMB-38203.
  - 4. The app never records the short session as failed, on the rule in AMB-38203.
  - 5. A user who ends it hears the scene fade, on the rule in AMB-38202.
  - 6. The app never leaves the scene playing after the end, on the rule in AMB-38204.
  - 7. A user who restarts later begins a new session, on the rule in AMB-38200.
- **Data:** the session's own time.
- **API and events:** none.
- **UI:** the session screen; states: ended early.
- **Repo placement:** `packages/core/src/focus-timer.ts` for session time.
- **Dependencies:** AMB-38200.
- **Acceptance:**
  - [ ] One touch.
  - [ ] Timer stops.
  - [ ] Time named.
  - [ ] Not failed.
  - [ ] Scene fades.
- **Test plan:** unit (early end path), manual script (end a session after two minutes).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-timer.ts` holds session time at commit 37105ab and no rule covers an early end in a waiting room.
- **Arabic and RTL:** Direction independent.

### AMB-38204 Limits of a session in a waiting room

- **Parent / sub-features:** child of AMB-38200, children AMB-38204.1 (the limits), AMB-38204.2 (the user), AMB-38204.3 (checks)
- **What it does:** Holds the limits for a shared room, and never lets one case widen what the app promises.
- **Rules and edge cases:**
  - 1. A session in a waiting room follows the limits here, on the rule in AMB-36800.
  - 2. The app never promises silence around the user, on the rule in AMB-38204.
  - 3. A user who reads the limits finds them in plain words, on the rule in AMB-38204.
  - 4. The app never changes a limit for one room, on the rule in AMB-38200.
  - 5. A user who hits a limit sees which one, on the rule in AMB-38201.
  - 6. The app never counts a limit hit as a fault, on the rule in AMB-38203.
  - 7. A user who reports a limit finds it logged, on the rule in AMB-38202.
- **Data:** the session's own limits.
- **API and events:** none.
- **UI:** the session screen; states: limit shown.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for output levels.
- **Dependencies:** AMB-38200.
- **Acceptance:**
  - [ ] Plain words.
  - [ ] No silence promise.
  - [ ] Limit named.
  - [ ] Not a fault.
  - [ ] Report logged.
- **Test plan:** unit (limit path), manual script (hit a level limit in a session).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` holds output levels at commit 37105ab and no rule covers waiting room limits.
- **Arabic and RTL:** Direction independent.
