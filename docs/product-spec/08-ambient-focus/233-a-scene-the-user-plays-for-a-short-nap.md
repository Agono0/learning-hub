# 08.233 Ambient focus: a scene the user plays for a short nap

**Status:** reachable - `packages/core/src/focus-timer.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A break is AMB-19900, a long break is AMB-9700, and the timer is `packages/core/src/focus-timer.ts`.

### AMB-23300 A scene the user plays for a short nap

- **Parent / sub-features:** child of AMB-19900, children AMB-23300.1 (the nap), AMB-23300.2 (the user), AMB-23300.3 (limits)
- **What it does:** Lets a user set a short stretch of time for a nap with a scene, and never counts it as work.
- **Rules and edge cases:**
  - 1. A nap runs for its own short length with the scene playing and the app never counts it as work in the user's own record, on the rule in AMB-11100.
  - 2. The app never keeps a nap running past its own length, on the rule in AMB-23301.
  - 3. A nap's own end fades the scene out, on the rule in AMB-11104.
  - 4. The app never starts a nap the user did not set, on the rule in AMB-10600.
  - 5. A nap keeps the scene's own layers and their own volumes, on the rule in AMB-10700.
  - 6. The app never shows a nap as a break, on the rule in AMB-19903.
  - 7. A user who starts a nap on a locked phone hears it start, on the rule in AMB-22502.
- **Data:** the user's own nap and its scene.
- **API and events:** none.
- **UI:** the app; states: nap running.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the nap's time; `packages/db/src/repos/audio.ts` for the scene.
- **Dependencies:** AMB-19900.
- **Acceptance:**
  - [ ] Runs its length.
  - [ ] Not counted as work.
  - [ ] Fades out at the end.
  - [ ] Never started alone.
  - [ ] Not a break.
- **Test plan:** unit (nap recorded apart from work), manual script (start a nap and let it end).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-timer.ts` holds a session's time at commit 37105ab and no rule covers a nap.
- **Arabic and RTL:** Direction independent.

### AMB-23301 A nap that runs past its own length

- **Parent / sub-features:** child of AMB-23300, children AMB-23301.1 (the end), AMB-23301.2 (the user), AMB-23301.3 (limits)
- **What it does:** Ends a nap at its own length even when the phone slept through it, and never leaves a scene playing for hours.
- **Rules and edge cases:**
  - 1. A nap whose end passed while the phone slept ends when the phone wakes and the app never keeps it running, on the rule in AMB-23300.
  - 2. The app never counts the time past the end in the user's own record, on the rule in AMB-11100.
  - 3. A user who wakes to a phone that slept hears silence, on the rule in AMB-11401.
  - 4. The app never restarts a nap that already ended.
  - 5. A nap that ended while the phone slept shows its own end time, on the rule in AMB-19701.
  - 6. The app never shows the user a line about the phone sleeping.
  - 7. A scene the phone stopped for the nap's end is not resumed on wake, on the rule in AMB-23001.
- **Data:** the user's own nap.
- **API and events:** none.
- **UI:** the app; states: nap ended while asleep.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the nap's time.
- **Dependencies:** AMB-23300.
- **Acceptance:**
  - [ ] Ends at its time.
  - [ ] Record honest.
  - [ ] Silence on wake.
  - [ ] No restart.
  - [ ] End time shown.
- **Test plan:** unit (end computed from stored time), manual script (start a nap and lock the phone).
- **Sources:** our design.
- **Baseline:** no rule covers a nap that runs past its own length at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-23302 A nap and the phone's own alarm

- **Parent / sub-features:** child of AMB-23300, children AMB-23302.1 (the alarm), AMB-23302.2 (the user), AMB-23302.3 (limits)
- **What it does:** Keeps the phone's own alarm louder than a nap's scene, and never lets the scene cover it.
- **Rules and edge cases:**
  - 1. The phone's own alarm rings over a nap's scene and the app never ducks or mutes it, on the rule in AMB-11103.
  - 2. The app never stops the alarm when the nap ends, on the rule in AMB-23300.
  - 3. A user who turns the alarm off hears the scene at its own volume again.
  - 4. The app never sets an alarm of its own for a nap, on the rule in AMB-23300.
  - 5. A nap that ends while the alarm rings fades out under it, on the rule in AMB-11104.
  - 6. The app never shows the user the alarm's own time in the app's own screen.
  - 7. A scene that plays during an alarm keeps its own layers, on the rule in AMB-10700.
- **Data:** the user's own nap and the phone's own alarm.
- **API and events:** none.
- **UI:** the app; states: alarm ringing.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the nap's time.
- **Dependencies:** AMB-23300.
- **Acceptance:**
  - [ ] Alarm not covered.
  - [ ] Not stopped.
  - [ ] Scene returns.
  - [ ] No alarm set.
  - [ ] Fades under it.
- **Test plan:** unit (no interference), manual script (start a nap and let an alarm ring).
- **Sources:** our design.
- **Baseline:** no rule covers a nap and the phone's own alarm at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-23303 A nap the user ends early

- **Parent / sub-features:** child of AMB-23300, children AMB-23303.1 (the end), AMB-23303.2 (the user), AMB-23303.3 (limits)
- **What it does:** Lets a user end a nap before its own length, and never counts the rest as taken.
- **Rules and edge cases:**
  - 1. A user who ends a nap early hears the scene fade out and the app never keeps it playing, on the rule in AMB-23300.
  - 2. The app never counts the part the user did not take in their own record, on the rule in AMB-11100.
  - 3. The app never starts another nap on its own after an early end.
  - 4. A user who ends a nap early can start another one straight away.
  - 5. The app never shows the user how much of the nap was left.
  - 6. A nap ended early leaves the app's own screen as the user left it, on the rule in AMB-9100.
  - 7. A scene ended early by the user's own hand stops at the same place a nap's end would, on the rule in AMB-23301.
- **Data:** the user's own nap.
- **API and events:** none.
- **UI:** the app; states: nap ended early.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the nap's time.
- **Dependencies:** AMB-23300.
- **Acceptance:**
  - [ ] Fades out.
  - [ ] Record honest.
  - [ ] No new nap.
  - [ ] Another can start.
  - [ ] Nothing shown.
- **Test plan:** unit (early end), manual script (end a nap after a minute).
- **Sources:** our design.
- **Baseline:** no rule covers a nap ended early at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-23304 What a nap never changes

- **Parent / sub-features:** child of AMB-23300, children AMB-23304.1 (the limits), AMB-23304.2 (the user), AMB-23304.3 (limits)
- **What it does:** Keeps a nap a short stretch of time the user set, and never a change to the scene, the work record, or anyone else's listening.
- **Rules and edge cases:**
  - 1. A nap never changes a scene's own layers or their own volumes, on the rule in AMB-10700.
  - 2. A nap never changes the user's own saved scenes.
  - 3. A nap never appears in the user's own record as work, on the rule in AMB-11100.
  - 4. A nap never changes the user's own work timer, on the rule in AMB-19700.
  - 5. A nap never reaches another user, on the rule in AMB-13502.
  - 6. A nap never changes the scene list's own order, on the rule in AMB-13300.
  - 7. A nap never changes what the app does when a scene's own timer ends, on the rule in AMB-19702.
- **Data:** none.
- **API and events:** none.
- **UI:** the app; states: any nap.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the nap's time.
- **Dependencies:** AMB-23300.
- **Acceptance:**
  - [ ] Scene untouched.
  - [ ] Saved scenes untouched.
  - [ ] Not in the work record.
  - [ ] Work timer untouched.
  - [ ] List order unchanged.
- **Test plan:** unit (nothing stored as work), manual script (take a nap and read the record).
- **Sources:** our design.
- **Baseline:** no rule covers what a nap never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
