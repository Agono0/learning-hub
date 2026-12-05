# 08.347 Ambient focus: a session the user runs to fall asleep

**Status:** reachable - `packages/core/src/focus-timer.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene that fades out is AMB-34100, a session paused overnight is AMB-34400, and the timer is `packages/core/src/focus-timer.ts`.

### AMB-34700 A session the user runs to fall asleep

- **Parent / sub-features:** child of AMB-34100, children AMB-34700.1 (the sleep session), AMB-34700.2 (the user), AMB-34700.3 (limits)
- **What it does:** Runs a session with no end chime and a slow fade, and never wakes the user at the end of it.
- **Rules and edge cases:**
  - 1. A sleep session ends with a slow fade and no chime, on the rule in AMB-34100.
  - 2. The app never plays an end chime in a sleep session, on the rule in AMB-34704.
  - 3. A user who starts one sees the length and the fade in plain words, on the rule in AMB-34700.
  - 4. The app never changes the scene's own sounds for a sleep session, on the rule in AMB-34700.
  - 5. A user who sleeps through it sees the session finished in the morning, on the rule in AMB-34702.
  - 6. The app never counts a finished sleep session as a focus session, on the rule in AMB-34704.
  - 7. A user who is still awake at the end hears it go quiet, on the rule in AMB-34701.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: sleep session.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the timer.
- **Dependencies:** AMB-34100.
- **Acceptance:**
  - [ ] No chime.
  - [ ] Slow fade.
  - [ ] Length shown.
  - [ ] Sounds kept.
  - [ ] Finished by morning.
- **Test plan:** unit (sleep path), manual script (run a sleep session and wait for its end).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-timer.ts` runs a session at commit 37105ab and no rule covers a session run to fall asleep.
- **Arabic and RTL:** Direction independent.

### AMB-34701 A user who is still awake when the fade starts

- **Parent / sub-features:** child of AMB-34700, children AMB-34701.1 (still awake), AMB-34701.2 (the user), AMB-34701.3 (limits)
- **What it does:** Lets a user start the session again from where it is, and never makes them begin the whole length over.
- **Rules and edge cases:**
  - 1. A user still awake at the fade can start it again, on the rule in AMB-34100.
  - 2. The app never makes a user begin the whole length over, on the rule in AMB-34704.
  - 3. A user who starts it again sees the length they picked in plain words, on the rule in AMB-34701.
  - 4. The app never changes the scene's own sounds for a restart, on the rule in AMB-34701.
  - 5. A user who starts again hears the sound come back up slowly, on the rule in AMB-34700.
  - 6. The app never counts the restart as a second session, on the rule in AMB-34704.
  - 7. A user who lets it finish sees it end as any other, on the rule in AMB-34701.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: started again.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the timer.
- **Dependencies:** AMB-34700.
- **Acceptance:**
  - [ ] Restart works.
  - [ ] Length kept.
  - [ ] Length shown.
  - [ ] Sounds kept.
  - [ ] One session.
- **Test plan:** unit (restart path), manual script (start again during the fade).
- **Sources:** our design.
- **Baseline:** no rule covers starting again during the fade at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-34702 A sleep session on a phone that locks itself

- **Parent / sub-features:** child of AMB-34700, children AMB-34702.1 (the lock), AMB-34702.2 (the user), AMB-34702.3 (limits)
- **What it does:** Keeps a sleep session playing with the screen locked, and never leaves a quiet gap when the screen goes dark.
- **Rules and edge cases:**
  - 1. A sleep session keeps playing with the screen locked, on the rule in AMB-34100.
  - 2. The app never leaves a quiet gap when the screen locks, on the rule in AMB-34704.
  - 3. A user who wakes and looks sees the session as it was, on the rule in AMB-34702.
  - 4. The app never changes the fade's own place for the lock, on the rule in AMB-34702.
  - 5. A user who turns the screen on sees the sound unchanged, on the rule in AMB-34700.
  - 6. The app never counts the locked stretch as a session stop, on the rule in AMB-34704.
  - 7. A user whose phone ends the app in the night sees the session ended with the time it reached, on the rule in AMB-34702.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: screen locked.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the timer.
- **Dependencies:** AMB-34700.
- **Acceptance:**
  - [ ] Plays while locked.
  - [ ] No gap.
  - [ ] State kept.
  - [ ] Fade place kept.
  - [ ] Time reached kept.
- **Test plan:** unit (lock path), manual script (start a sleep session and lock the phone).
- **Sources:** our design.
- **Baseline:** no rule covers a sleep session with the screen locked at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-34703 A sleep session in a room with someone asleep

- **Parent / sub-features:** child of AMB-34700, children AMB-34703.1 (the room), AMB-34703.2 (the user), AMB-34703.3 (limits)
- **What it does:** Keeps a sleep session quiet enough for someone else in the room, and never plays a sound that would wake them.
- **Rules and edge cases:**
  - 1. A sleep session plays at the volume the user set for the room, on the rule in AMB-33800.
  - 2. The app never plays a chime that would wake someone in the room, on the rule in AMB-34704.
  - 3. A user who sets it sees one plain line about the room, on the rule in AMB-34703.
  - 4. The app never changes the scene's own sounds for the room, on the rule in AMB-34703.
  - 5. A person asleep beside the user hears nothing new at the end, on the rule in AMB-34700.
  - 6. The app never counts the room as a scene change, on the rule in AMB-34704.
  - 7. A user who moves to another room sees the setting kept, on the rule in AMB-34703.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: shared room.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the timer.
- **Dependencies:** AMB-34700.
- **Acceptance:**
  - [ ] Quiet end.
  - [ ] No chime.
  - [ ] Line shown.
  - [ ] Sounds kept.
  - [ ] Setting kept.
- **Test plan:** unit (room path), manual script (run a sleep session beside someone asleep).
- **Sources:** our design.
- **Baseline:** no rule covers a sleep session in a room with someone asleep at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-34704 What a sleep session never changes

- **Parent / sub-features:** child of AMB-34700, children AMB-34704.1 (the limits), AMB-34704.2 (the user), AMB-34704.3 (limits)
- **What it does:** Keeps a sleep session one way of running a scene, and never a change to the scene, the user's own settings or their record.
- **Rules and edge cases:**
  - 1. A sleep session never changes the scene's own sounds, on the rule in AMB-34704.
  - 2. A sleep session never changes the user's own volume, on the rule in AMB-34704.
  - 3. A sleep session never changes the user's own end notice setting, on the rule in AMB-34704.
  - 4. A sleep session never changes another session's own state, on the rule in AMB-34400.
  - 5. A sleep session never changes the user's own record of time sat, on the rule in AMB-34704.
  - 6. A sleep session never changes the user's own device settings, on the rule in AMB-34704.
  - 7. A sleep session never changes a scene the user shared with someone else, on the rule in AMB-34704.
- **Data:** none.
- **API and events:** none.
- **UI:** the session; states: any sleep session.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the timer.
- **Dependencies:** AMB-34700.
- **Acceptance:**
  - [ ] Sounds kept.
  - [ ] Volume kept.
  - [ ] End notice kept.
  - [ ] Other sessions kept.
  - [ ] Record kept.
- **Test plan:** unit (no stored change), manual script (run a sleep session and compare the scene).
- **Sources:** our design.
- **Baseline:** no rule covers what a sleep session never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
