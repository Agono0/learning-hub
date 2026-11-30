# 08.350 Ambient focus: a session the user runs while walking

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session in a parked car is AMB-30800, a session on a train is AMB-34900, and the sound engine is `apps/web/src/lib/audio-engine.ts`.

### AMB-35000 A session the user runs while walking

- **Parent / sub-features:** child of AMB-33000, children AMB-35000.1 (the walk), AMB-35000.2 (the user), AMB-35000.3 (limits)
- **What it does:** Keeps a session running while the user walks, and never pauses it each time the phone moves.
- **Rules and edge cases:**
  - 1. A session keeps running while the user walks, on the rule in AMB-33000.
  - 2. The app never pauses a session each time the phone moves, on the rule in AMB-35004.
  - 3. A user who walks sees the timer carry on, on the rule in AMB-35000.
  - 4. The app never changes the session's own length for the walking, on the rule in AMB-35000.
  - 5. A user who listens hears the scene without a gap, on the rule in AMB-35002.
  - 6. The app never counts steps as session time, on the rule in AMB-35004.
  - 7. A user who stops to sit sees the session as it was, on the rule in AMB-35001.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: walking.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the sound engine.
- **Dependencies:** AMB-33000.
- **Acceptance:**
  - [ ] Session carries on.
  - [ ] No pause on movement.
  - [ ] Timer shown.
  - [ ] Length kept.
  - [ ] Sitting changes nothing.
- **Test plan:** unit (walk path), manual script (run a session while walking).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` plays a scene at commit 37105ab and no rule covers a session while walking.
- **Arabic and RTL:** Direction independent.

### AMB-35001 A user who stops walking mid session

- **Parent / sub-features:** child of AMB-35000, children AMB-35001.1 (the stop), AMB-35001.2 (the user), AMB-35001.3 (limits)
- **What it does:** Keeps a session going when the user stops walking, and never ends it because they sat down.
- **Rules and edge cases:**
  - 1. A session keeps going when the user stops, on the rule in AMB-33000.
  - 2. The app never ends a session because the user sat down, on the rule in AMB-35004.
  - 3. A user who sits sees one plain line that the session runs on, on the rule in AMB-35001.
  - 4. The app never changes the scene's own sounds for the stop, on the rule in AMB-35001.
  - 5. A user who walks on sees the timer where it should be, on the rule in AMB-35000.
  - 6. The app never counts the sitting as a break, on the rule in AMB-35004.
  - 7. A user who ends it while sitting sees the time sat counted, on the rule in AMB-35001.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: stopped walking.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the sound engine.
- **Dependencies:** AMB-35000.
- **Acceptance:**
  - [ ] Session runs on.
  - [ ] Nothing ended.
  - [ ] Line shown.
  - [ ] Sounds kept.
  - [ ] Time counted.
- **Test plan:** unit (stop path), manual script (stop walking mid session).
- **Sources:** our design.
- **Baseline:** no rule covers a user who stops walking mid session at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-35002 A walk where the traffic drowns the scene

- **Parent / sub-features:** child of AMB-35000, children AMB-35002.1 (the traffic), AMB-35002.2 (the user), AMB-35002.3 (limits)
- **What it does:** Lets a user raise the scene beside a busy road, and never raises it past the level the phone plays cleanly.
- **Rules and edge cases:**
  - 1. A user raises the scene beside traffic, on the rule in AMB-33000.
  - 2. The app never raises a sound past what the phone plays cleanly, on the rule in AMB-35004.
  - 3. A user who raises it sees where the limit is, on the rule in AMB-35002.
  - 4. The app never changes the scene's own sound files for the traffic, on the rule in AMB-35002.
  - 5. A user who crosses the road hears the scene without a gap, on the rule in AMB-35000.
  - 6. The app never counts the raised level as a new scene, on the rule in AMB-35004.
  - 7. A user who reaches a quiet street sees the level they had, on the rule in AMB-35002.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: raised beside traffic.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the sound engine.
- **Dependencies:** AMB-35000.
- **Acceptance:**
  - [ ] Raise works.
  - [ ] Clean limit held.
  - [ ] Limit shown.
  - [ ] Files kept.
  - [ ] Quiet street restores.
- **Test plan:** unit (traffic path), manual script (raise the level beside a busy road).
- **Sources:** our design.
- **Baseline:** no rule covers traffic drowning a scene at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-35003 A walk where the user crosses into a tunnel

- **Parent / sub-features:** child of AMB-35000, children AMB-35003.1 (the tunnel), AMB-35003.2 (the user), AMB-35003.3 (limits)
- **What it does:** Keeps a downloaded scene playing through a tunnel, and never leaves a silent stretch when the signal goes.
- **Rules and edge cases:**
  - 1. A downloaded scene plays through a tunnel, on the rule in AMB-34900.
  - 2. The app never leaves a silent stretch when the signal goes, on the rule in AMB-35004.
  - 3. A user who comes out sees the timer where it should be, on the rule in AMB-35003.
  - 4. The app never changes the session's own length for the tunnel, on the rule in AMB-35003.
  - 5. A user whose scene was not downloaded sees one plain line, on the rule in AMB-35000.
  - 6. The app never counts the tunnel as a session stop, on the rule in AMB-35004.
  - 7. A user who walks on hears the scene as before, on the rule in AMB-35003.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: in a tunnel.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the sound engine.
- **Dependencies:** AMB-35000.
- **Acceptance:**
  - [ ] Plays through.
  - [ ] No silent stretch.
  - [ ] Timer right.
  - [ ] Length kept.
  - [ ] Line when not downloaded.
- **Test plan:** unit (tunnel path), manual script (walk through a tunnel mid session).
- **Sources:** our design.
- **Baseline:** no rule covers a walk into a tunnel at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-35004 What a walk never changes

- **Parent / sub-features:** child of AMB-35000, children AMB-35004.1 (the limits), AMB-35004.2 (the user), AMB-35004.3 (limits)
- **What it does:** Keeps a walk a session that survives the street, and never a change to the scene, its timer or the user's own settings.
- **Rules and edge cases:**
  - 1. A walk never changes the scene's own sounds, on the rule in AMB-35004.
  - 2. A walk never changes the session's own length, on the rule in AMB-32700.
  - 3. A walk never changes the user's own volume setting, on the rule in AMB-35004.
  - 4. A walk never changes the user's own downloaded scenes, on the rule in AMB-35004.
  - 5. A walk never changes another session's own state, on the rule in AMB-35004.
  - 6. A walk never changes the user's own device settings, on the rule in AMB-35004.
  - 7. A walk never changes a scene the user shared with someone else, on the rule in AMB-35004.
- **Data:** none.
- **API and events:** none.
- **UI:** the session; states: any walk.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the sound engine.
- **Dependencies:** AMB-35000.
- **Acceptance:**
  - [ ] Sounds kept.
  - [ ] Length kept.
  - [ ] Volume kept.
  - [ ] Downloads kept.
  - [ ] Shared scenes kept.
- **Test plan:** unit (no stored change), manual script (walk with a session and compare the scene).
- **Sources:** our design.
- **Baseline:** no rule covers what a walk never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
