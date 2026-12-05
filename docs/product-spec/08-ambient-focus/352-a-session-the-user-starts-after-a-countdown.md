# 08.352 Ambient focus: a session the user starts after a countdown

**Status:** reachable - `packages/core/src/focus-timer.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session started from a key press is AMB-32000, a scene that fades out is AMB-34100, and the timer is `packages/core/src/focus-timer.ts`.

### AMB-35200 A session the user starts after a countdown

- **Parent / sub-features:** child of AMB-33000, children AMB-35200.1 (the countdown), AMB-35200.2 (the user), AMB-35200.3 (limits)
- **What it does:** Waits a few seconds after the user starts a session before the sound begins, and never counts those seconds as session time.
- **Rules and edge cases:**
  - 1. A session waits the countdown before its sound starts, on the rule in AMB-33000.
  - 2. The app never counts the countdown as session time, on the rule in AMB-35204.
  - 3. A user who starts one sees the seconds counting down, on the rule in AMB-35200.
  - 4. The app never changes the session's own length for the countdown, on the rule in AMB-35200.
  - 5. A user who listens hears the scene begin at the end of it, on the rule in AMB-35202.
  - 6. The app never counts the countdown as a paused session, on the rule in AMB-35204.
  - 7. A user who starts from a key press sees the same countdown, on the rule in AMB-32000.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: counting down.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the timer.
- **Dependencies:** AMB-33000.
- **Acceptance:**
  - [ ] Countdown runs.
  - [ ] Not counted as time.
  - [ ] Seconds shown.
  - [ ] Length kept.
  - [ ] Key press same.
- **Test plan:** unit (countdown path), manual script (start a session with a countdown).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-timer.ts` runs a session at commit 37105ab and no rule covers a countdown before the sound.
- **Arabic and RTL:** The seconds read in the user's own direction.

### AMB-35201 A user who stops during the countdown

- **Parent / sub-features:** child of AMB-35200, children AMB-35201.1 (the stop), AMB-35201.2 (the user), AMB-35201.3 (limits)
- **What it does:** Ends a session stopped during the countdown at once, and never leaves a sound starting after the user gave up.
- **Rules and edge cases:**
  - 1. A stop during the countdown ends the session, on the rule in AMB-33000.
  - 2. The app never starts a sound after a stop, on the rule in AMB-35204.
  - 3. A user who stops sees the countdown gone at once, on the rule in AMB-35201.
  - 4. The app never changes the scene's own sounds for the stop, on the rule in AMB-35201.
  - 5. A user who starts again sees a fresh countdown, on the rule in AMB-35200.
  - 6. The app never counts the stopped countdown as a session, on the rule in AMB-35204.
  - 7. A user who stops twice sees one stop, on the rule in AMB-35201.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: stopped counting.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the timer.
- **Dependencies:** AMB-35200.
- **Acceptance:**
  - [ ] Ends at once.
  - [ ] Nothing starts after.
  - [ ] Countdown gone.
  - [ ] Sounds kept.
  - [ ] Fresh countdown next time.
- **Test plan:** unit (stop path), manual script (stop during the countdown).
- **Sources:** our design.
- **Baseline:** no rule covers stopping during the countdown at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-35202 A countdown the user wants longer

- **Parent / sub-features:** child of AMB-35200, children AMB-35202.1 (the length), AMB-35202.2 (the user), AMB-35202.3 (limits)
- **What it does:** Lets a user set a longer countdown, and never makes the sound start late because of it.
- **Rules and edge cases:**
  - 1. A user sets a longer countdown, on the rule in AMB-33000.
  - 2. The app never makes a sound start late because of it, on the rule in AMB-35204.
  - 3. A user who sets one sees the longest the app allows, on the rule in AMB-35202.
  - 4. The app never changes the session's own length to fit it, on the rule in AMB-35202.
  - 5. A user who listens hears the scene start on the second it ends, on the rule in AMB-35200.
  - 6. The app never counts a longer countdown as a paused session, on the rule in AMB-35204.
  - 7. A user who turns it off sees the sound start at once, on the rule in AMB-35202.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the settings; states: longer countdown.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the timer.
- **Dependencies:** AMB-35200.
- **Acceptance:**
  - [ ] Length set.
  - [ ] Nothing late.
  - [ ] Longest shown.
  - [ ] Session length kept.
  - [ ] Turning off works.
- **Test plan:** unit (length path), manual script (set a ten second countdown).
- **Sources:** our design.
- **Baseline:** no rule covers a longer countdown at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-35203 A countdown with the phone in a pocket

- **Parent / sub-features:** child of AMB-35200, children AMB-35203.1 (the pocket), AMB-35203.2 (the user), AMB-35203.3 (limits)
- **What it does:** Keeps a countdown going with the screen off, and never restarts it when the user takes the phone out.
- **Rules and edge cases:**
  - 1. A countdown keeps going with the screen off, on the rule in AMB-32100.
  - 2. The app never restarts a countdown when the phone comes out, on the rule in AMB-35204.
  - 3. A user who looks after sees the session already running, on the rule in AMB-35203.
  - 4. The app never changes the countdown's own length for the pocket, on the rule in AMB-35203.
  - 5. A user who listens hears the scene start as set, on the rule in AMB-35200.
  - 6. The app never counts the pocket time as session time, on the rule in AMB-35204.
  - 7. A user who turns the phone over sees the countdown carry on, on the rule in AMB-35203.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: in a pocket.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the timer.
- **Dependencies:** AMB-35200.
- **Acceptance:**
  - [ ] Countdown continues.
  - [ ] No restart.
  - [ ] Session running after.
  - [ ] Length kept.
  - [ ] Start as set.
- **Test plan:** unit (pocket path), manual script (start a countdown and put the phone away).
- **Sources:** our design.
- **Baseline:** no rule covers a countdown with the screen off at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-35204 What a countdown never changes

- **Parent / sub-features:** child of AMB-35200, children AMB-35204.1 (the limits), AMB-35204.2 (the user), AMB-35204.3 (limits)
- **What it does:** Keeps a countdown a wait before the sound, and never a change to the scene, the timer or the user's own record.
- **Rules and edge cases:**
  - 1. A countdown never changes the scene's own sounds, on the rule in AMB-35204.
  - 2. A countdown never changes the session's own length, on the rule in AMB-32700.
  - 3. A countdown never changes the user's own volume, on the rule in AMB-35204.
  - 4. A countdown never changes the user's own record of time sat, on the rule in AMB-35204.
  - 5. A countdown never changes another session's own state, on the rule in AMB-35204.
  - 6. A countdown never changes the scene's own fade, on the rule in AMB-34100.
  - 7. A countdown never changes a scene the user shared with someone else, on the rule in AMB-35204.
- **Data:** none.
- **API and events:** none.
- **UI:** the session; states: any countdown.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the timer.
- **Dependencies:** AMB-35200.
- **Acceptance:**
  - [ ] Sounds kept.
  - [ ] Length kept.
  - [ ] Volume kept.
  - [ ] Record kept.
  - [ ] Fade kept.
- **Test plan:** unit (no stored change), manual script (start with a countdown and compare the scene).
- **Sources:** our design.
- **Baseline:** no rule covers what a countdown never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
