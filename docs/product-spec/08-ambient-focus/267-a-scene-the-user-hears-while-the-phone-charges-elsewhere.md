# 08.267 Ambient focus: a scene the user hears while the phone charges elsewhere

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session while the phone charges is AMB-18000, a session that ends while the phone is away is AMB-26303, and audio output lives in `apps/web/src/lib/audio-engine.ts`.

### AMB-26700 A scene the user hears while the phone charges elsewhere

- **Parent / sub-features:** child of AMB-18000, children AMB-26700.1 (the elsewhere), AMB-26700.2 (the user), AMB-26700.3 (limits)
- **What it does:** Keeps a scene playing in the room where the user left the phone charging, and never stops it because the phone is out of reach.
- **Rules and edge cases:**
  - 1. A scene keeps playing where the phone charges, on the rule in AMB-18000.
  - 2. The app never stops a session because the phone is out of the user's own reach, on the rule in AMB-26704.
  - 3. A user who walks away from the charging phone still hears the scene from that room, on the rule in AMB-26700.
  - 4. The app never raises the phone's own volume to be heard further away, on the rule in AMB-26704.
  - 5. A user who comes back to the charging phone finds the session as they left it, on the rule in AMB-26700.
  - 6. The app never counts the time away as a pause, on the rule in AMB-15603.
  - 7. A user who ends the session from another device ends it on the charging phone, on the rule in AMB-26703.
- **Data:** the session's own output.
- **API and events:** none.
- **UI:** the session; states: phone charging elsewhere.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-18000.
- **Acceptance:**
  - [ ] Playing continues.
  - [ ] Nothing stopped.
  - [ ] Volume untouched.
  - [ ] Session as left.
  - [ ] End from elsewhere works.
- **Test plan:** unit (elsewhere path), manual script (start a session on a charging phone and walk away).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` holds the session's own output at commit 37105ab and no rule covers a scene heard while the phone charges elsewhere.
- **Arabic and RTL:** Direction independent.

### AMB-26701 A charge that stops mid session

- **Parent / sub-features:** child of AMB-26700, children AMB-26701.1 (the unplug), AMB-26701.2 (the user), AMB-26701.3 (limits)
- **What it does:** Keeps a session running when the phone comes off its charger, and never treats the unplug as a reason to stop.
- **Rules and edge cases:**
  - 1. A session keeps running when the charger comes out, on the rule in AMB-26700.
  - 2. The app never stops a session because the phone is no longer charging, on the rule in AMB-26704.
  - 3. A user who unplugs the phone sees the session's own timer unchanged, on the rule in `packages/core/src/focus-timer.ts`.
  - 4. The app never counts the unplug as a break, on the rule in AMB-26701.
  - 5. A user who unplugs at a low battery sees the low battery behaviour take over, on the rule in AMB-26701.
  - 6. The app never plays a notice for the unplug while a scene plays, on the rule in AMB-26704.
  - 7. A user who plugs the phone back in keeps the same session, on the rule in AMB-26700.
- **Data:** the session's own output and timer.
- **API and events:** none.
- **UI:** the session; states: unplugged.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-26700.
- **Acceptance:**
  - [ ] Session keeps running.
  - [ ] Timer unchanged.
  - [ ] Not counted as a break.
  - [ ] No notice.
  - [ ] Same session after replug.
- **Test plan:** unit (unplug path), manual script (unplug the phone during a session).
- **Sources:** our design.
- **Baseline:** no rule covers a charge that stops mid session at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-26702 A scene the user moves to another device while charging

- **Parent / sub-features:** child of AMB-26700, children AMB-26702.1 (the move), AMB-26702.2 (the user), AMB-26702.3 (limits)
- **What it does:** Lets a user carry a scene to another device while the charging phone keeps its own copy, and never plays two sessions from one start.
- **Rules and edge cases:**
  - 1. A user who starts the scene on another device gets that device's own session, on the rule in AMB-26700.
  - 2. The app never plays one session on two devices from a single start, on the rule in AMB-26704.
  - 3. A user who moves a scene sees the charging phone's own session end or stay as they chose, on the rule in AMB-26702.
  - 4. The app never ends the charging phone's session without the user's word, on the rule in AMB-26704.
  - 5. A user who plays on both devices has two sessions in their own record, on the rule in AMB-26702.
  - 6. The app never adds both sessions into one stretch, on the rule in AMB-15603.
  - 7. A user who ends one device's session leaves the other's running, on the rule in AMB-26703.
- **Data:** each device's own session.
- **API and events:** none.
- **UI:** the session; states: two devices.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-26700.
- **Acceptance:**
  - [ ] Separate sessions.
  - [ ] Nothing played twice from one start.
  - [ ] Nothing ended alone.
  - [ ] Two stretches recorded.
  - [ ] End per device.
- **Test plan:** unit (two device path), manual script (start a scene on a charging phone and on a tablet).
- **Sources:** our design.
- **Baseline:** no rule covers a scene the user moves to another device while charging at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-26703 Ending a session from another device

- **Parent / sub-features:** child of AMB-26700, children AMB-26703.1 (the remote end), AMB-26703.2 (the user), AMB-26703.3 (limits)
- **What it does:** Ends the charging phone's own session from another device the user is signed in on, and never leaves the room playing.
- **Rules and edge cases:**
  - 1. A user ends a session from another signed in device, on the rule in AMB-26700.
  - 2. The app never keeps the charging phone playing after a remote end, on the rule in AMB-26704.
  - 3. A user who ends remotely sees the charging phone's session gone from their own list, on the rule in AMB-26703.
  - 4. The app never counts a remote end as a second session, on the rule in AMB-26703.
  - 5. A user who ends remotely while offline on the other device sees the end applied when it reconnects, on the rule in AMB-26703.
  - 6. The app never ends a session on a device the user is not signed in on, on the rule in AMB-26704.
  - 7. A user who ends remotely keeps the stretch the session ran, on the rule in AMB-15603.
- **Data:** the session's own state per device.
- **API and events:** none.
- **UI:** the session; states: ended from another device.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-26700.
- **Acceptance:**
  - [ ] Room stops.
  - [ ] Nothing keeps playing.
  - [ ] Gone from the list.
  - [ ] Offline end applies later.
  - [ ] Stretch kept.
- **Test plan:** unit (remote path), manual script (end a session from a tablet while the phone plays).
- **Sources:** our design.
- **Baseline:** no rule covers ending a session from another device at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-26704 What charging elsewhere never changes

- **Parent / sub-features:** child of AMB-26700, children AMB-26704.1 (the limits), AMB-26704.2 (the user), AMB-26704.3 (limits)
- **What it does:** Keeps a charging phone's own session where it is, and never a change to the scene, the phone's settings, or the user's own record beyond its stretch.
- **Rules and edge cases:**
  - 1. Charging elsewhere never changes the scene or its layers, on the rule in AMB-200.
  - 2. Charging elsewhere never changes the phone's own volume or its charging behaviour, on the rule in AMB-9600.
  - 3. Charging elsewhere never changes the user's own record beyond the session's stretch, on the rule in AMB-15603.
  - 4. Charging elsewhere never changes another person's own session in the home, on the rule in AMB-22300.
  - 5. Charging elsewhere never changes the app's own default scene, on the rule in AMB-21000.
  - 6. Charging elsewhere never changes the session's own length or timer, on the rule in `packages/core/src/focus-timer.ts`.
  - 7. Charging elsewhere never changes what the user hears on their other device, on the rule in AMB-26702.
- **Data:** none.
- **API and events:** none.
- **UI:** the session; states: any charging phone.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-26700.
- **Acceptance:**
  - [ ] Scene kept.
  - [ ] Volume kept.
  - [ ] Record honest.
  - [ ] Timer kept.
  - [ ] Other device kept.
- **Test plan:** unit (no stored change), manual script (run a session on a charging phone and read the settings).
- **Sources:** our design.
- **Baseline:** no rule covers what charging elsewhere never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
