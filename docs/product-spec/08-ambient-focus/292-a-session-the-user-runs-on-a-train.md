# 08.292 Ambient focus: a session the user runs on a train

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene the user hears in a car is AMB-21300, a session that crosses a time zone is AMB-28600, and the audio engine is `apps/web/src/lib/audio-engine.ts`.

### AMB-29200 A session the user runs on a train

- **Parent / sub-features:** child of AMB-21300, children AMB-29200.1 (the train), AMB-29200.2 (the user), AMB-29200.3 (limits)
- **What it does:** Keeps a scene steady through a train's own rumble and tunnels, and never raises its level at every noise.
- **Rules and edge cases:**
  - 1. A scene plays at the level the user set on a train, on the rule in AMB-21300.
  - 2. The app never raises the level at every tunnel or joint in the track, on the rule in AMB-29204.
  - 3. A user in a tunnel hears the scene keep playing from the phone, on the rule in AMB-29200.
  - 4. The app never stops a session when the signal drops in a tunnel, on the rule in AMB-17200.
  - 5. A user who wears earphones hears the scene as any other, on the rule in AMB-29200.
  - 6. The app never counts a tunnel as a pause, on the rule in AMB-29204.
  - 7. A user whose train changes direction hears no change in the scene, on the rule in AMB-29202.
- **Data:** the session's own output.
- **API and events:** none.
- **UI:** the session; states: on a train.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-21300.
- **Acceptance:**
  - [ ] Level as set.
  - [ ] Nothing raised per noise.
  - [ ] Plays in a tunnel.
  - [ ] Nothing stopped by the signal.
  - [ ] Not a pause.
- **Test plan:** unit (train path), manual script (run a session through a tunnel on a train).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` holds the session's own output at commit 37105ab and no rule covers a session on a train.
- **Arabic and RTL:** Direction independent.

### AMB-29201 A scene that could be heard in the next seat

- **Parent / sub-features:** child of AMB-29200, children AMB-29201.1 (the next seat), AMB-29201.2 (the user), AMB-29201.3 (limits)
- **What it does:** Says when a scene at the user's level could reach the person in the next seat, and never turns it down for them.
- **Rules and edge cases:**
  - 1. A scene at a level that could reach the next seat says so in one line, on the rule in AMB-20000.
  - 2. The app never turns the level down on the user's own behalf, on the rule in AMB-29204.
  - 3. A user who sees the line can lower it or put earphones in, on the rule in AMB-29201.
  - 4. The app never shows the line with earphones in, on the rule in AMB-29200.
  - 5. A user who lowers the level sees the line go, on the rule in AMB-29201.
  - 6. The app never tells the user the carriage is quiet as a fact, on the rule in AMB-29204.
  - 7. A user whose train empties out sees the line go as the level allows, on the rule in AMB-29201.
- **Data:** the session's own output.
- **API and events:** none.
- **UI:** the session; states: level could carry.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-29200.
- **Acceptance:**
  - [ ] Line at a high level.
  - [ ] Nothing turned down.
  - [ ] Earphones offered.
  - [ ] No line with earphones.
  - [ ] Line goes at a lower level.
- **Test plan:** unit (level path), manual script (raise the level on a quiet carriage).
- **Sources:** our design.
- **Baseline:** no rule covers a scene that could reach the next seat at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-29202 A session that runs across a long tunnel

- **Parent / sub-features:** child of AMB-29200, children AMB-29202.1 (the long tunnel), AMB-29202.2 (the user), AMB-29202.3 (limits)
- **What it does:** Keeps a session's own time through a long tunnel with no signal, and never loses the stretch when the signal returns.
- **Rules and edge cases:**
  - 1. A session's own time keeps running through a tunnel, on the rule in `packages/core/src/focus-timer.ts`.
  - 2. The app never loses a stretch heard in a tunnel, on the rule in AMB-29204.
  - 3. A user whose signal returns sees the stretch counted, on the rule in AMB-15603.
  - 4. The app never counts the tunnel twice on return, on the rule in AMB-29202.
  - 5. A user who ends a session in a tunnel sees the end kept, on the rule in AMB-29200.
  - 6. The app never asks the user to reconnect before the record shows, on the rule in AMB-29204.
  - 7. A user whose phone was in a tunnel for an hour sees one session, not two, on the rule in AMB-29202.
- **Data:** the session's own state and record.
- **API and events:** none.
- **UI:** the record; states: long tunnel.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the user's own record.
- **Dependencies:** AMB-29200.
- **Acceptance:**
  - [ ] Time keeps running.
  - [ ] Stretch kept.
  - [ ] Counted on return.
  - [ ] Not counted twice.
  - [ ] One session.
- **Test plan:** unit (tunnel path), manual script (run a session through a tunnel with the network off).
- **Sources:** our design.
- **Baseline:** no rule covers a session across a long tunnel at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-29203 A session the user starts before boarding

- **Parent / sub-features:** child of AMB-29200, children AMB-29203.1 (the boarding), AMB-29203.2 (the user), AMB-29203.3 (limits)
- **What it does:** Keeps a session running as the user boards and sits, and never stops it because the phone changed networks.
- **Rules and edge cases:**
  - 1. A session keeps running as the user boards, on the rule in AMB-29200.
  - 2. The app never stops a session because the phone changed networks, on the rule in AMB-29204.
  - 3. A user who sits down hears the scene as it was, on the rule in AMB-29203.
  - 4. The app never restarts the scene from its beginning after boarding, on the rule in `packages/core/src/focus-timer.ts`.
  - 5. A user whose session ends while boarding sees the stretch it ran kept, on the rule in AMB-15603.
  - 6. The app never counts boarding as a new session, on the rule in AMB-29204.
  - 7. A user who starts a scene once seated hears it begin as any other, on the rule in AMB-5000.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: boarding.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-29200.
- **Acceptance:**
  - [ ] Keeps running.
  - [ ] Nothing stopped by a network change.
  - [ ] Scene as it was.
  - [ ] Not restarted.
  - [ ] Not a new session.
- **Test plan:** unit (boarding path), manual script (start a session, walk onto a train and sit).
- **Sources:** our design.
- **Baseline:** no rule covers a session started before boarding at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-29204 What a train never changes

- **Parent / sub-features:** child of AMB-29200, children AMB-29204.1 (the limits), AMB-29204.2 (the user), AMB-29204.3 (limits)
- **What it does:** Keeps a train a place the user listens, and never a change to their scenes, their record, or the app's own settings.
- **Rules and edge cases:**
  - 1. A train never changes the user's own scenes or their layers, on the rule in AMB-200.
  - 2. A train never changes the user's own record beyond the stretch heard, on the rule in AMB-15603.
  - 3. A train never changes the phone's own volume, on the rule in AMB-9600.
  - 4. A train never changes the app's own default scene, on the rule in AMB-21000.
  - 5. A train never changes another person's own session, on the rule in AMB-23600.
  - 6. A train never changes a scene's own files on the phone, on the rule in AMB-18000.
  - 7. A train never changes what the app stores about the user, on the rule in AMB-29204.
- **Data:** none.
- **API and events:** none.
- **UI:** the app; states: any train.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-29200.
- **Acceptance:**
  - [ ] Scenes kept.
  - [ ] Record honest.
  - [ ] Volume kept.
  - [ ] Default kept.
  - [ ] Files kept.
- **Test plan:** unit (no stored change), manual script (run a session on a train and read the settings).
- **Sources:** our design.
- **Baseline:** no rule covers what a train never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
