# 08.377 Ambient focus: a session in a hotel room

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene built from a recording of the user's own room is AMB-34300, a session the user runs in a library is AMB-35500, and scenes live in `packages/core/src/focus-soundscape.ts`.

### AMB-37700 A session in a hotel room

- **Parent / sub-features:** child of AMB-35500, children AMB-37700.1 (the room), AMB-37700.2 (the user), AMB-37700.3 (limits)
- **What it does:** Runs a session that covers the noise of a strange room, and never claims the room will be quiet.
- **Rules and edge cases:**
  - 1. A session covers a strange room's own noise, on the rule in AMB-35500.
  - 2. The app never claims a room will be quiet, on the rule in AMB-37704.
  - 3. A user who picks one sees the scene named for it, on the rule in AMB-37700.
  - 4. The app never changes the scene's own layers for the room, on the rule in AMB-37700.
  - 5. A user who listens hears the room's noise less, on the rule in AMB-37702.
  - 6. The app never counts the room as the user's own home, on the rule in AMB-37704.
  - 7. A user who comes home hears their own scene again, on the rule in AMB-37701.
- **Data:** the scene's own layers.
- **API and events:** none.
- **UI:** the session screen; states: a strange room.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for scenes.
- **Dependencies:** AMB-35500.
- **Acceptance:**
  - [ ] Noise covered.
  - [ ] Nothing claimed quiet.
  - [ ] Scene named.
  - [ ] Layers kept.
  - [ ] Home scene returns.
- **Test plan:** unit (room path), manual script (run a session in a hotel room).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-soundscape.ts` holds scenes at commit 37105ab and no rule covers a strange room.
- **Arabic and RTL:** Direction independent.

### AMB-37701 A room whose noise the user cannot name

- **Parent / sub-features:** child of AMB-37700, children AMB-37701.1 (the unknown noise), AMB-37701.2 (the user), AMB-37701.3 (limits)
- **What it does:** Offers scenes for a noise the user cannot name, and never makes them choose a word for it first.
- **Rules and edge cases:**
  - 1. A user picks a scene without naming the noise, on the rule in AMB-35500.
  - 2. The app never makes a user name a noise first, on the rule in AMB-37704.
  - 3. A user who cannot name it sees three scenes offered, on the rule in AMB-37701.
  - 4. The app never changes the scene's own layers for the offer, on the rule in AMB-37701.
  - 5. A user who tries one hears it against the noise, on the rule in AMB-37700.
  - 6. The app never counts the try as a saved choice, on the rule in AMB-37704.
  - 7. A user who finds one sees it saved under their own words, on the rule in AMB-37701.
- **Data:** the scene's own layers.
- **API and events:** none.
- **UI:** the scene list; states: unnamed noise.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for scenes.
- **Dependencies:** AMB-37700.
- **Acceptance:**
  - [ ] No naming needed.
  - [ ] Three offered.
  - [ ] Trying works.
  - [ ] Nothing saved unasked.
  - [ ] Saved with own words.
- **Test plan:** unit (unnamed path), manual script (open the scene list with no noise chosen).
- **Sources:** our design.
- **Baseline:** no rule covers a room noise the user cannot name at commit 37105ab.
- **Arabic and RTL:** The three names read in the user's own language.

### AMB-37702 A hotel room with a thin door

- **Parent / sub-features:** child of AMB-37700, children AMB-37702.1 (the corridor), AMB-37702.2 (the user), AMB-37702.3 (limits)
- **What it does:** Covers noise from a corridor through a thin door, and never turns the scene up to the point the neighbours hear it.
- **Rules and edge cases:**
  - 1. A scene covers corridor noise through a thin door, on the rule in AMB-35500.
  - 2. The app never turns a scene up until the neighbours hear it, on the rule in AMB-37704.
  - 3. A user who raises it sees the level named once, on the rule in AMB-37702.
  - 4. The app never changes the scene's own layers for the level, on the rule in AMB-37702.
  - 5. A user who listens hears the corridor less, on the rule in AMB-37700.
  - 6. The app never counts the level as a fault, on the rule in AMB-37704.
  - 7. A user who uses earphones hears no corridor at all, on the rule in AMB-37702.
- **Data:** the scene's own layers.
- **API and events:** none.
- **UI:** the session screen; states: corridor noise.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for sound output.
- **Dependencies:** AMB-37700.
- **Acceptance:**
  - [ ] Corridor covered.
  - [ ] Nothing forced loud.
  - [ ] Level named once.
  - [ ] Layers kept.
  - [ ] Earphones quieter.
- **Test plan:** unit (corridor path), manual script (run a session beside a hotel corridor).
- **Sources:** our design.
- **Baseline:** no rule covers noise through a thin hotel door at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-37703 A session the user leaves running while out

- **Parent / sub-features:** child of AMB-37700, children AMB-37703.1 (the empty room), AMB-37703.2 (the user), AMB-37703.3 (limits)
- **What it does:** Keeps a session going in an empty room if the user leaves it, and never keeps playing after the user's own end.
- **Rules and edge cases:**
  - 1. A session keeps going in an empty room, on the rule in AMB-35500.
  - 2. The app never keeps playing past the user's own end, on the rule in AMB-37704.
  - 3. A user who comes back sees the session as it ended, on the rule in AMB-37703.
  - 4. The app never changes the session's own length for the leaving, on the rule in AMB-37703.
  - 5. A user who looks sees the whole time counted, on the rule in AMB-37700.
  - 6. The app never counts the empty room as a fault, on the rule in AMB-37704.
  - 7. A user who ends it early sees it stop, on the rule in AMB-37703.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session screen; states: left running.
- **Repo placement:** `packages/core/src/focus-timer.ts` for session time.
- **Dependencies:** AMB-37700.
- **Acceptance:**
  - [ ] Keeps going.
  - [ ] Ends on time.
  - [ ] Time counted.
  - [ ] Length kept.
  - [ ] Early end works.
- **Test plan:** unit (empty room path), manual script (start a session and leave the room).
- **Sources:** our design.
- **Baseline:** no rule covers a session left running in an empty room at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-37704 What a strange room never changes

- **Parent / sub-features:** child of AMB-37700, children AMB-37704.1 (the limits), AMB-37704.2 (the user), AMB-37704.3 (limits)
- **What it does:** Keeps a hotel room a place a session runs, and never a change to the user's own scenes, volume or history.
- **Rules and edge cases:**
  - 1. A strange room never changes the user's own home scene, on the rule in AMB-34300.
  - 2. A strange room never changes the user's own volume, on the rule in AMB-37704.
  - 3. A strange room never changes the session's own length, on the rule in AMB-37704.
  - 4. A strange room never changes the user's own history of sessions, on the rule in AMB-37704.
  - 5. A strange room never changes the phone's own sound settings, on the rule in AMB-37704.
  - 6. A strange room never changes another device's own session, on the rule in AMB-37704.
  - 7. A strange room never changes the user's own reminders, on the rule in AMB-37704.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen; states: any room.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for scenes.
- **Dependencies:** AMB-37700.
- **Acceptance:**
  - [ ] Home scene kept.
  - [ ] Volume kept.
  - [ ] Length kept.
  - [ ] History kept.
  - [ ] Reminders kept.
- **Test plan:** unit (no stored change), manual script (run a session in a hotel and compare the settings).
- **Sources:** our design.
- **Baseline:** no rule covers what a strange room never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
