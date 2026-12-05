# 08.271 Ambient focus: a scene the user hears with one earphone out

**Status:** reachable - `apps/web/src/lib/audio-graph.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. What a headphone button does is AMB-5500, a device with no speaker is AMB-17300, and routing lives in `apps/web/src/lib/audio-graph.ts`.

### AMB-27100 A scene the user hears with one earphone out

- **Parent / sub-features:** child of AMB-5500, children AMB-27100.1 (the one ear), AMB-27100.2 (the user), AMB-27100.3 (limits)
- **What it does:** Keeps a scene playing in the earphone the user has in, and never raises the other side to make up for it.
- **Rules and edge cases:**
  - 1. A scene plays in the earphone still in the user's ear, on the rule in `apps/web/src/lib/audio-graph.ts`.
  - 2. The app never raises the sound in one ear to make up for the other, on the rule in AMB-27104.
  - 3. A user who takes one earphone out hears the scene unchanged in the other, on the rule in AMB-27100.
  - 4. The app never moves the sound to the phone's own speaker when one earphone comes out, on the rule in AMB-27104.
  - 5. A user who puts the earphone back hears both sides again, on the rule in AMB-27100.
  - 6. The app never counts one earphone as a disconnected device, on the rule in AMB-27100.
  - 7. A user who takes both out hears the scene stop as any disconnection does, on the rule in AMB-27103.
- **Data:** the session's own output.
- **API and events:** none.
- **UI:** the session; states: one earphone out.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the session's own routing.
- **Dependencies:** AMB-5500.
- **Acceptance:**
  - [ ] One ear keeps playing.
  - [ ] Nothing raised.
  - [ ] No move to the phone speaker.
  - [ ] Both sides back.
  - [ ] Both out stops.
- **Test plan:** unit (one ear path), manual script (take one earphone out during a session).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-graph.ts` holds the session's own routing at commit 37105ab and no rule covers one earphone out.
- **Arabic and RTL:** Direction independent.

### AMB-27101 An earphone that comes out mid session

- **Parent / sub-features:** child of AMB-27100, children AMB-27101.1 (the pull), AMB-27101.2 (the user), AMB-27101.3 (limits)
- **What it does:** Keeps a session running when an earphone is pulled out, and never restarts the scene from its beginning.
- **Rules and edge cases:**
  - 1. A pulled earphone leaves the session running, on the rule in AMB-27100.
  - 2. The app never restarts the scene because an earphone came out, on the rule in AMB-27104.
  - 3. A user who pulls an earphone hears the scene continue where it was, on the rule in AMB-27101.
  - 4. The app never plays the scene's own first seconds again, on the rule in AMB-27101.
  - 5. A user who plugs the earphone back in hears the same stretch continue, on the rule in AMB-27100.
  - 6. The app never counts a pull as a pause, on the rule in AMB-27101.
  - 7. A user who pulls an earphone during a break hears the break continue, on the rule in AMB-8600.
- **Data:** the session's own output and position.
- **API and events:** none.
- **UI:** the session; states: earphone pulled.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the session's own routing.
- **Dependencies:** AMB-27100.
- **Acceptance:**
  - [ ] Session keeps running.
  - [ ] No restart.
  - [ ] Position kept.
  - [ ] Same stretch after replug.
  - [ ] Not a pause.
- **Test plan:** unit (pull path), manual script (pull an earphone mid scene and plug it back).
- **Sources:** our design.
- **Baseline:** no rule covers an earphone that comes out mid session at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-27102 A scene heard in one ear on purpose

- **Parent / sub-features:** child of AMB-27100, children AMB-27102.1 (the choice), AMB-27102.2 (the user), AMB-27102.3 (limits)
- **What it does:** Lets a user keep a scene in one ear on purpose, and never treats their own choice as a broken earphone.
- **Rules and edge cases:**
  - 1. A user who chooses one side hears the scene in that side only, on the rule in AMB-27100.
  - 2. The app never moves a chosen side back to both when the phone changes, on the rule in AMB-27104.
  - 3. A user who chooses one side sees that choice on the session screen, on the rule in AMB-27102.
  - 4. The app never keeps the choice for the next session without the user's word, on the rule in AMB-27102.
  - 5. A user who chooses the other side hears it there at once, on the rule in AMB-27100.
  - 6. The app never counts a chosen side as a device fault, on the rule in AMB-27102.
  - 7. A user who chooses one side and takes that earphone out hears nothing until they choose again, on the rule in AMB-27102.
- **Data:** the session's own routing.
- **API and events:** none.
- **UI:** the session; states: one side chosen.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the session's own routing.
- **Dependencies:** AMB-27100.
- **Acceptance:**
  - [ ] Chosen side only.
  - [ ] Choice kept across a device change.
  - [ ] Choice visible.
  - [ ] Not kept for the next session.
  - [ ] Nothing until chosen again.
- **Test plan:** unit (choice path), manual script (choose the left side and play a scene).
- **Sources:** our design.
- **Baseline:** no rule covers a scene heard in one ear on purpose at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-27103 An earphone that stops working

- **Parent / sub-features:** child of AMB-27100, children AMB-27103.1 (the fault), AMB-27103.2 (the user), AMB-27103.3 (limits)
- **What it does:** Tells a user when one side of their earphones has gone quiet, and never plays on into a dead side without a word.
- **Rules and edge cases:**
  - 1. A side that goes quiet while the other plays is named plainly, on the rule in AMB-27100.
  - 2. The app never plays on into a dead side without saying so, on the rule in AMB-27104.
  - 3. A user who hears the line can move the scene to the working side, on the rule in AMB-27102.
  - 4. The app never moves the scene to the phone's own speaker on its own, on the rule in AMB-27103.
  - 5. A user whose earphones come back see both sides play again, on the rule in AMB-27100.
  - 6. The app never counts a dead side as a stopped session, on the rule in AMB-27103.
  - 7. A user on a device with no earphones hears the phone's own speaker as any session does, on the rule in AMB-17300.
- **Data:** the session's own routing.
- **API and events:** none.
- **UI:** the session; states: one side dead.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the session's own routing.
- **Dependencies:** AMB-27100.
- **Acceptance:**
  - [ ] Dead side named.
  - [ ] Nothing played silently into it.
  - [ ] Move to one side works.
  - [ ] Both sides back.
  - [ ] Session not counted as stopped.
- **Test plan:** unit (fault path), manual script (use earphones with one dead side).
- **Sources:** our design.
- **Baseline:** no rule covers an earphone that stops working at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-27104 What one earphone never changes

- **Parent / sub-features:** child of AMB-27100, children AMB-27104.1 (the limits), AMB-27104.2 (the user), AMB-27104.3 (limits)
- **What it does:** Keeps one earphone a routing fact, and never a change to the scene, the session's own length, or the user's record.
- **Rules and edge cases:**
  - 1. One earphone never changes the scene or its layers, on the rule in AMB-200.
  - 2. One earphone never changes the session's own length or timer, on the rule in `packages/core/src/focus-timer.ts`.
  - 3. One earphone never changes the user's own record beyond the stretch listened to, on the rule in AMB-15603.
  - 4. One earphone never changes the phone's own volume, on the rule in AMB-9600.
  - 5. One earphone never changes the user's own choice of side for later, on the rule in AMB-27102.
  - 6. One earphone never changes another person's own session in the room, on the rule in AMB-22300.
  - 7. One earphone never changes the app's own default scene, on the rule in AMB-21000.
- **Data:** none.
- **API and events:** none.
- **UI:** the session; states: any one earphone.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the session's own routing.
- **Dependencies:** AMB-27100.
- **Acceptance:**
  - [ ] Scene kept.
  - [ ] Timer kept.
  - [ ] Record honest.
  - [ ] Volume kept.
  - [ ] Default kept.
- **Test plan:** unit (no stored change), manual script (take one earphone out and read the session and the settings).
- **Sources:** our design.
- **Baseline:** no rule covers what one earphone never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
