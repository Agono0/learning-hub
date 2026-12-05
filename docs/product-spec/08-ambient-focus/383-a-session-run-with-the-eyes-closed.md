# 08.383 Ambient focus: a session run with the eyes closed

**Status:** reachable - `packages/core/src/focus-timer.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session run with the phone in a pocket is AMB-36600, a session the user asks about by voice is AMB-36900, and session time lives in `packages/core/src/focus-timer.ts`.

### AMB-38300 A session run with the eyes closed

- **Parent / sub-features:** child of AMB-36600, children AMB-38300.1 (the sound cues), AMB-38300.2 (the user), AMB-38300.3 (limits)
- **What it does:** Lets a user run a whole session by sound and touch alone, and never needs a look at the screen.
- **Rules and edge cases:**
  - 1. A user with eyes closed runs a session by sound and touch, on the rule in AMB-36600.
  - 2. The app never needs a look at the screen, on the rule in AMB-38304.
  - 3. A user who starts one hears the start named, on the rule in AMB-38300.
  - 4. The app never changes the scene's own layers for it, on the rule in AMB-38300.
  - 5. A user who lies still hears the scene unchanged, on the rule in AMB-38302.
  - 6. The app never counts a still user as idle, on the rule in AMB-38304.
  - 7. A user who opens their eyes finds the screen as it was, on the rule in AMB-38301.
- **Data:** the session's own cues.
- **API and events:** none.
- **UI:** the session screen; states: eyes closed.
- **Repo placement:** `packages/core/src/focus-timer.ts` for session time.
- **Dependencies:** AMB-36600.
- **Acceptance:**
  - [ ] Sound and touch.
  - [ ] No screen needed.
  - [ ] Start named.
  - [ ] Not idle.
  - [ ] Screen kept.
- **Test plan:** unit (cue path), manual script (run a session without looking).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-timer.ts` holds session time at commit 37105ab and no rule covers a session run by sound alone.
- **Arabic and RTL:** Direction independent.

### AMB-38301 A start by touch alone

- **Parent / sub-features:** child of AMB-38300, children AMB-38301.1 (the control), AMB-38301.2 (the user), AMB-38301.3 (limits)
- **What it does:** Starts the session from one large control in a fixed place, and never needs the user to find a small button.
- **Rules and edge cases:**
  - 1. A user starts a session from one large control, on the rule in AMB-36600.
  - 2. The app never needs a small button found, on the rule in AMB-38304.
  - 3. A user who touches it hears a short start sound, on the rule in AMB-38301.
  - 4. The app never starts on a stray touch of the screen edge, on the rule in AMB-38301.
  - 5. A user who touches twice does not start two sessions, on the rule in AMB-38302.
  - 6. The app never moves the control between sessions, on the rule in AMB-38304.
  - 7. A user who wants it elsewhere keeps the default place, on the rule in AMB-38300.
- **Data:** the session's own start.
- **API and events:** none.
- **UI:** the session screen; states: start control.
- **Repo placement:** `packages/core/src/focus-timer.ts` for session time.
- **Dependencies:** AMB-38300.
- **Acceptance:**
  - [ ] One large control.
  - [ ] Sound on start.
  - [ ] No stray start.
  - [ ] One session.
  - [ ] Place fixed.
- **Test plan:** unit (start path), manual script (start with a double touch).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-timer.ts` holds session time at commit 37105ab and no rule covers a start by touch alone.
- **Arabic and RTL:** The control sits at the same place in both directions.

### AMB-38302 The time left spoken in plain words

- **Parent / sub-features:** child of AMB-38300, children AMB-38302.1 (the words), AMB-38302.2 (the user), AMB-38302.3 (limits)
- **What it does:** Says the time left in plain words when the user asks by touch, and never answers with a tone the user must decode.
- **Rules and edge cases:**
  - 1. A user who asks by touch hears the time left in words, on the rule in AMB-36900.
  - 2. The app never answers with a tone alone, on the rule in AMB-38304.
  - 3. A user who asks hears minutes named, on the rule in AMB-38302.
  - 4. The app never talks over the scene at full level, on the rule in AMB-38300.
  - 5. A user who asks again hears the same answer, on the rule in AMB-38303.
  - 6. The app never speaks unasked, on the rule in AMB-38304.
  - 7. A user who turns speech off hears nothing spoken, on the rule in AMB-38301.
- **Data:** the session's own time.
- **API and events:** none.
- **UI:** the session screen; states: time spoken.
- **Repo placement:** `packages/core/src/focus-timer.ts` for session time.
- **Dependencies:** AMB-38300.
- **Acceptance:**
  - [ ] Words used.
  - [ ] No tone alone.
  - [ ] Scene lowered.
  - [ ] Same answer.
  - [ ] Silent unless asked.
- **Test plan:** unit (answer path), manual script (ask twice and turn speech off).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-timer.ts` holds session time at commit 37105ab and no rule covers a spoken answer by touch.
- **Arabic and RTL:** The words follow the app language.

### AMB-38303 A nap that runs long

- **Parent / sub-features:** child of AMB-38300, children AMB-38303.1 (the fade), AMB-38303.2 (the user), AMB-38303.3 (limits)
- **What it does:** Fades the scene out slowly before the end of a nap, and never cuts the sound at once.
- **Rules and edge cases:**
  - 1. A scene fades out over the last minute of a nap, on the rule in AMB-36600.
  - 2. The app never cuts the sound at once, on the rule in AMB-38304.
  - 3. A user who wakes during the fade sees the time named, on the rule in AMB-38303.
  - 4. The app never ends the session before the fade is done, on the rule in AMB-38303.
  - 5. A user who sleeps on finds the scene stopped, on the rule in AMB-38302.
  - 6. The app never leaves a scene playing all night, on the rule in AMB-38304.
  - 7. A user who sets a longer fade keeps it, on the rule in AMB-38300.
- **Data:** the session's own fade.
- **API and events:** none.
- **UI:** the session screen; states: fading.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for scenes.
- **Dependencies:** AMB-38300.
- **Acceptance:**
  - [ ] Slow fade.
  - [ ] No sudden cut.
  - [ ] Time named.
  - [ ] Stops by itself.
  - [ ] Longer fade kept.
- **Test plan:** unit (fade path), manual script (run a nap to the end).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-soundscape.ts` holds scenes at commit 37105ab and no rule covers a fade for a nap.
- **Arabic and RTL:** Direction independent.

### AMB-38304 Limits of a session run with the eyes closed

- **Parent / sub-features:** child of AMB-38300, children AMB-38304.1 (the limits), AMB-38304.2 (the user), AMB-38304.3 (checks)
- **What it does:** Holds the limits for a session run by sound, and never lets one case widen what the app promises.
- **Rules and edge cases:**
  - 1. A session run with eyes closed follows the limits here, on the rule in AMB-36600.
  - 2. The app never promises it will wake the user, on the rule in AMB-38304.
  - 3. A user who reads the limits finds them in plain words, on the rule in AMB-38304.
  - 4. The app never changes a limit for one user, on the rule in AMB-38300.
  - 5. A user who hits a limit hears which one, on the rule in AMB-38301.
  - 6. The app never counts a limit hit as a fault, on the rule in AMB-38303.
  - 7. A user who reports a limit finds it logged, on the rule in AMB-38302.
- **Data:** the session's own limits.
- **API and events:** none.
- **UI:** the session screen; states: limit spoken.
- **Repo placement:** `packages/core/src/focus-timer.ts` for session time.
- **Dependencies:** AMB-38300.
- **Acceptance:**
  - [ ] Plain words.
  - [ ] No wake promise.
  - [ ] Limit spoken.
  - [ ] Not a fault.
  - [ ] Report logged.
- **Test plan:** unit (limit path), manual script (hit a limit with the screen off).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-timer.ts` holds session time at commit 37105ab and no rule covers limits for a session by sound.
- **Arabic and RTL:** The words follow the app language.
