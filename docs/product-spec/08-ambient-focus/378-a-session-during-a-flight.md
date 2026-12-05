# 08.378 Ambient focus: a session during a flight

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session the user runs on a train is AMB-34900, a session run while another app plays audio is AMB-36500, and sound output lives in `apps/web/src/lib/audio-engine.ts`.

### AMB-37800 A session during a flight

- **Parent / sub-features:** child of AMB-34900, children AMB-37800.1 (the cabin), AMB-37800.2 (the user), AMB-37800.3 (limits)
- **What it does:** Runs a session with no connection at all, and never stops because the phone has no network.
- **Rules and edge cases:**
  - 1. A session runs with no connection, on the rule in AMB-34900.
  - 2. The app never stops a session because the phone has no network, on the rule in AMB-37804.
  - 3. A user who starts one sees it named as offline, on the rule in AMB-37800.
  - 4. The app never changes the scene's own layers for the flight, on the rule in AMB-37800.
  - 5. A user who listens hears the scene without a break, on the rule in AMB-37802.
  - 6. The app never counts the flight as a lost session, on the rule in AMB-37804.
  - 7. A user who lands sees the session's own time kept, on the rule in AMB-37801.
- **Data:** the session's own sound.
- **API and events:** none.
- **UI:** the session screen; states: no connection.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for sound output.
- **Dependencies:** AMB-34900.
- **Acceptance:**
  - [ ] Runs offline.
  - [ ] Nothing stops.
  - [ ] Offline named.
  - [ ] Layers kept.
  - [ ] Time kept.
- **Test plan:** unit (offline path), manual script (start a session in flight mode).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` handles sound output at commit 37105ab and no rule covers a session with no connection.
- **Arabic and RTL:** Direction independent.

### AMB-37801 A scene the user never downloaded before the flight

- **Parent / sub-features:** child of AMB-37800, children AMB-37801.1 (the gap), AMB-37801.2 (the user), AMB-37801.3 (limits)
- **What it does:** Says plainly which scenes the user can play offline, and never plays half a scene that never finished downloading.
- **Rules and edge cases:**
  - 1. A scene the user can play offline is named, on the rule in AMB-34900.
  - 2. The app never plays half a scene that never finished downloading, on the rule in AMB-37804.
  - 3. A user who looks sees which scenes are ready, on the rule in AMB-37801.
  - 4. The app never changes the scene's own file for the list, on the rule in AMB-37801.
  - 5. A user who plays one hears it whole, on the rule in AMB-37800.
  - 6. The app never counts a missing scene as a fault in the user, on the rule in AMB-37804.
  - 7. A user who downloads before the flight sees it ready, on the rule in AMB-37801.
- **Data:** the scene's own file.
- **API and events:** none.
- **UI:** the scene list; states: ready offline.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for scenes.
- **Dependencies:** AMB-37800.
- **Acceptance:**
  - [ ] Ready scenes named.
  - [ ] Nothing half played.
  - [ ] List shown.
  - [ ] Files kept.
  - [ ] Downloading before works.
- **Test plan:** unit (gap path), manual script (open the scene list in flight mode).
- **Sources:** our design.
- **Baseline:** no rule covers a scene never downloaded before a flight at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-37802 A cabin announcement the user wants to hear

- **Parent / sub-features:** child of AMB-37800, children AMB-37802.1 (the announcement), AMB-37802.2 (the user), AMB-37802.3 (limits)
- **What it does:** Lowers a session when the cabin makes an announcement, and never blocks the announcement out.
- **Rules and edge cases:**
  - 1. A cabin announcement lowers the session, on the rule in AMB-34900.
  - 2. The app never blocks an announcement out, on the rule in AMB-37804.
  - 3. A user who hears it sees the session lowered in plain words, on the rule in AMB-37802.
  - 4. The app never changes the session's own clock for the lowering, on the rule in AMB-37802.
  - 5. A user who listens hears the announcement, on the rule in AMB-37800.
  - 6. The app never counts the lowering as a pause, on the rule in AMB-37804.
  - 7. A user who turns the rule off hears the session steady, on the rule in AMB-37802.
- **Data:** the session's own sound.
- **API and events:** none.
- **UI:** the session screen; states: lowered for an announcement.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for sound output.
- **Dependencies:** AMB-37800.
- **Acceptance:**
  - [ ] Lowers.
  - [ ] Nothing blocked.
  - [ ] Lowering named.
  - [ ] Clock kept.
  - [ ] Turning it off works.
- **Test plan:** unit (announcement path), manual script (play an announcement over a session).
- **Sources:** our design.
- **Baseline:** no rule covers a cabin announcement over a session at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-37803 A session on a plane that has no seat power

- **Parent / sub-features:** child of AMB-37800, children AMB-37803.1 (the battery), AMB-37803.2 (the user), AMB-37803.3 (limits)
- **What it does:** Says plainly how long a session can run on the battery the user has left, and never starts one it cannot finish.
- **Rules and edge cases:**
  - 1. A user sees how long a session can run on the battery left, on the rule in AMB-34900.
  - 2. The app never starts a session it cannot finish on the battery, on the rule in AMB-37804.
  - 3. A user who looks sees the time named before starting, on the rule in AMB-37803.
  - 4. The app never changes the session's own sound for the battery, on the rule in AMB-37803.
  - 5. A user who starts it hears the sound as set, on the rule in AMB-37800.
  - 6. The app never counts the battery as a fault in the user, on the rule in AMB-37804.
  - 7. A user who shortens the session sees it fit the battery, on the rule in AMB-37803.
- **Data:** the session's own length.
- **API and events:** none.
- **UI:** the session screen; states: battery left.
- **Repo placement:** `packages/core/src/focus-timer.ts` for session time.
- **Dependencies:** AMB-37800.
- **Acceptance:**
  - [ ] Time named.
  - [ ] Nothing started unfinishable.
  - [ ] Before starting.
  - [ ] Sound kept.
  - [ ] Shortening works.
- **Test plan:** unit (battery path), manual script (start a two hour session on a low battery).
- **Sources:** our design.
- **Baseline:** no rule covers a flight with no seat power at commit 37105ab.
- **Arabic and RTL:** The time reads in the user's own direction.

### AMB-37804 What a flight never changes

- **Parent / sub-features:** child of AMB-37800, children AMB-37804.1 (the limits), AMB-37804.2 (the user), AMB-37804.3 (limits)
- **What it does:** Keeps a flight a place with no connection, and never a change to the session, the user's scenes or their history.
- **Rules and edge cases:**
  - 1. A flight never changes the session's own length, on the rule in AMB-37804.
  - 2. A flight never changes the scene's own layers, on the rule in AMB-37804.
  - 3. A flight never changes the user's own history of sessions, on the rule in AMB-37804.
  - 4. A flight never changes the user's own volume, on the rule in AMB-37804.
  - 5. A flight never changes another device's own session, on the rule in AMB-37804.
  - 6. A flight never changes the phone's own sound settings, on the rule in AMB-37804.
  - 7. A flight never changes the user's own reminders, on the rule in AMB-37804.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen; states: any flight.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for sound output.
- **Dependencies:** AMB-37800.
- **Acceptance:**
  - [ ] Length kept.
  - [ ] Layers kept.
  - [ ] History kept.
  - [ ] Volume kept.
  - [ ] Reminders kept.
- **Test plan:** unit (no stored change), manual script (run a session offline and compare the settings).
- **Sources:** our design.
- **Baseline:** no rule covers what a flight never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
