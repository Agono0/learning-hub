# 08.201 Ambient focus: a session while the user walks

**Status:** reachable - `apps/web/src/lib/audio-graph.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The session's clock is `packages/core/src/focus-timer.ts`, the scene's layers are `packages/core/src/focus-soundscape.ts`, and the session's record is stored through `packages/db/src/repos/focus-extras.ts`.

### AMB-20100 A session while the user walks

- **Parent / sub-features:** child of AMB-2000, children AMB-20100.1 (the walk), AMB-20100.2 (the session), AMB-20100.3 (limits)
- **What it does:** Keeps a session's clock and its scene right while the user carries the device, and never counts the walk as a break.
- **Rules and edge cases:**
  - 1. A session keeps counting while the user walks and the app never pauses it because the device moved.
  - 2. The app never counts a walk as a break and never marks the session shorter because the user was moving.
  - 3. The app never reads the device's motion to decide anything about the session.
  - 4. The app never shows a step count or a distance beside the session, and never stores one.
  - 5. A walk that takes the user out of the app's own screens leaves the session running and the app never ends it, on the rule in AMB-11500.
  - 6. The scene keeps playing through the walk and the app never changes it because the device moved.
  - 7. The session's own record says the user focused and never how they moved, on the rule in AMB-20103.
- **Data:** the session's own spent time.
- **API and events:** none.
- **UI:** the session screen; states: still, moving.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the clock; `packages/core/src/focus-soundscape.ts` for the scene.
- **Dependencies:** AMB-2000.
- **Acceptance:**
  - [ ] Clock keeps running.
  - [ ] Not counted as a break.
  - [ ] No motion reading.
  - [ ] No step count.
  - [ ] Scene unchanged.
- **Test plan:** unit (clock while moving), manual script (run a session while walking and read the record).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-timer.ts` holds the session clock at commit 37105ab and no rule covers a user who walks during a session.
- **Arabic and RTL:** Direction independent.

### AMB-20101 A step that changes the sound

- **Parent / sub-features:** child of AMB-20100, children AMB-20101.1 (the sound), AMB-20101.2 (the listener), AMB-20101.3 (limits)
- **What it does:** Keeps a scene's sound steady through a user's steps, so the walk does not change what they hear.
- **Rules and edge cases:**
  - 1. A scene's layers keep their own volume while the user walks and the app never raises the volume to cover the street.
  - 2. The app never applies a loudness change that follows the device's motion.
  - 3. A step that shakes the device leaves the scene playing and the app never skips a layer.
  - 4. The app never uses the device's own sensors to change the mix.
  - 5. Headphones that move in the user's ears are the device's own matter and the app never corrects for them.
  - 6. A scene that sounds different outdoors plays as the scene was made and the app never adapts it to the street.
  - 7. The app never records what the user heard or where they walked.
- **Data:** none.
- **API and events:** none.
- **UI:** none; the scene plays.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the mix; `packages/core/src/focus-soundscape.ts` for the layers.
- **Dependencies:** AMB-20100.
- **Acceptance:**
  - [ ] Volume kept.
  - [ ] No motion adaption.
  - [ ] No skipped layer.
  - [ ] No sensor use.
  - [ ] Nothing recorded.
- **Test plan:** unit (mix during motion), manual script (walk with a session running and listen for a change).
- **Sources:** our design.
- **Baseline:** `apps/web/src/lib/audio-graph.ts` mixes the scene at commit 37105ab and no rule covers a user who walks.
- **Arabic and RTL:** Direction independent.

### AMB-20102 A session the user carries without moving

- **Parent / sub-features:** child of AMB-20100, children AMB-20102.1 (the still device), AMB-20102.2 (the session), AMB-20102.3 (limits)
- **What it does:** Keeps a session right when the user stands still with the device in a pocket, and never ends it for lack of movement.
- **Rules and edge cases:**
  - 1. A session keeps running while the device is still and the app never ends it because nothing moved.
  - 2. The app never asks the user to confirm they are still there.
  - 3. The app never starts a break because the device did not move, on the rule in AMB-8600.
  - 4. The app never treats a still device as a sign the user left.
  - 5. The scene keeps playing at its own volume while the device is still, on the rule in AMB-9600.
  - 6. The app never reads the device's sensors to check the user is present.
  - 7. A session that ends while the device is still ends at its own time and the app never ends it early.
- **Data:** the session's own spent time.
- **API and events:** none.
- **UI:** the session screen; states: still, moving.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the clock; `apps/web/src/lib/use-global-timer.tsx` for the running timer.
- **Dependencies:** AMB-20100.
- **Acceptance:**
  - [ ] Session keeps running.
  - [ ] Nothing asked.
  - [ ] No break started.
  - [ ] No sensors read.
  - [ ] Ends on its own time.
- **Test plan:** unit (still device), manual script (leave a session running with the phone on a desk).
- **Sources:** our design.
- **Baseline:** no rule covers a still device during a session at commit 37105ab; the timer is in `apps/web/src/lib/use-global-timer.tsx`.
- **Arabic and RTL:** Direction independent.

### AMB-20103 The record of a session with movement

- **Parent / sub-features:** child of AMB-20100, children AMB-20103.1 (the record), AMB-20103.2 (the user), AMB-20103.3 (limits)
- **What it does:** Writes a session's record with the time the user focused and nothing about how they moved.
- **Rules and edge cases:**
  - 1. The record holds the session's own focused time and the app never adds a note about walking.
  - 2. The app never stores a step count, a distance or a speed with a session.
  - 3. The record is the same whether the user sat or walked, and the app never marks one as better.
  - 4. The app never shows movement in the day's totals, on the rule in AMB-19802.
  - 5. An exported record carries the focused time and the app never carries a movement figure.
  - 6. A habit marked by a walked session is marked the same way as one marked while sitting, on the rule in AMB-16900.
  - 7. The app never uses a walked session to suggest a different scene, on the rule in AMB-4200.
- **Data:** the session's own focused time.
- **API and events:** none.
- **UI:** the record view; states: one session.
- **Repo placement:** db repo `packages/db/src/repos/focus-extras.ts` for the record.
- **Dependencies:** AMB-20100.
- **Acceptance:**
  - [ ] Focused time only.
  - [ ] No movement stored.
  - [ ] Same record either way.
  - [ ] Nothing in totals.
  - [ ] No suggestion.
- **Test plan:** unit (record fields), manual script (run one session sitting and one walking and compare the records).
- **Sources:** our design.
- **Baseline:** `packages/db/src/repos/focus-extras.ts` holds the record at commit 37105ab and no rule covers movement in it.
- **Arabic and RTL:** Direction independent.

### AMB-20104 A session the user starts while carrying the device

- **Parent / sub-features:** child of AMB-20100, children AMB-20104.1 (the start), AMB-20104.2 (the scene), AMB-20104.3 (limits)
- **What it does:** Starts a session from a device the user is holding or has in a pocket, and never needs the device to be still first.
- **Rules and edge cases:**
  - 1. A session starts while the device is moving and the app never waits for it to settle.
  - 2. The app never asks the user to put the device down before starting.
  - 3. The scene starts on the session's own clock even when the device is in a pocket, on the rule in AMB-19501.
  - 4. The app never turns the screen on to start a session and never needs the user to look at it.
  - 5. A start that fails while the device is moving is reported the same way as any other failed start.
  - 6. The app never shows a longer start because the device was moving.
  - 7. The app never starts a session on its own because the device moved.
- **Data:** the session's own start moment.
- **API and events:** none.
- **UI:** the start screen; states: still, moving.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the start; `packages/core/src/focus-soundscape.ts` for the scene.
- **Dependencies:** AMB-20100, AMB-19501.
- **Acceptance:**
  - [ ] Starts while moving.
  - [ ] Nothing asked.
  - [ ] Same clock.
  - [ ] Screen need not be on.
  - [ ] Never starts on its own.
- **Test plan:** unit (start while moving), manual script (start a session with the phone in a pocket).
- **Sources:** our design.
- **Baseline:** no rule covers starting a session on a moving device at commit 37105ab; the start is in `packages/core/src/focus-timer.ts`.
- **Arabic and RTL:** Direction independent.
