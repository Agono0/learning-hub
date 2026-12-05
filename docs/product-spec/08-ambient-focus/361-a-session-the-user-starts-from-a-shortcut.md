# 08.361 Ambient focus: a session the user starts from a shortcut

**Status:** reachable - `packages/core/src/focus-timer.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session started by a spoken end notice is AMB-34200, a session the user starts again from history is AMB-34300, and timer state lives in `packages/core/src/focus-timer.ts`.

### AMB-36100 A session the user starts from a shortcut

- **Parent / sub-features:** child of AMB-34300, children AMB-36100.1 (the shortcut), AMB-36100.2 (the user), AMB-36100.3 (limits)
- **What it does:** Starts the user's own last session from a shortcut on the phone, and never starts a session the user did not set up.
- **Rules and edge cases:**
  - 1. A shortcut starts the user's own last session, on the rule in AMB-34300.
  - 2. The app never starts a session the user did not set up, on the rule in AMB-36104.
  - 3. A user who taps it sees which session it will start, on the rule in AMB-36100.
  - 4. The app never changes the saved session's own settings for the tap, on the rule in AMB-36100.
  - 5. A user who starts it hears the sound at once, on the rule in AMB-36102.
  - 6. The app never counts the shortcut as a new session type, on the rule in AMB-36104.
  - 7. A user who changes the shortcut sees it start the new one, on the rule in AMB-36101.
- **Data:** the session's own settings.
- **API and events:** none.
- **UI:** the phone's shortcut; states: started.
- **Repo placement:** `packages/core/src/focus-timer.ts` for session time.
- **Dependencies:** AMB-34300.
- **Acceptance:**
  - [ ] Last session starts.
  - [ ] Nothing unexpected.
  - [ ] Named before starting.
  - [ ] Settings kept.
  - [ ] Sound at once.
- **Test plan:** unit (shortcut path), manual script (tap the shortcut with the app closed).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-timer.ts` holds session state at commit 37105ab and no rule covers starting a session from a shortcut.
- **Arabic and RTL:** The name reads in the user's own direction.

### AMB-36101 A shortcut the user points at another session

- **Parent / sub-features:** child of AMB-36100, children AMB-36101.1 (the change), AMB-36101.2 (the user), AMB-36101.3 (limits)
- **What it does:** Lets a user point a shortcut at another saved session, and never changes the session it used to start.
- **Rules and edge cases:**
  - 1. A user points a shortcut at another saved session, on the rule in AMB-34300.
  - 2. The app never changes the session the shortcut used to start, on the rule in AMB-36104.
  - 3. A user who changes it sees both sessions named, on the rule in AMB-36101.
  - 4. The app never changes the other session's own settings, on the rule in AMB-36101.
  - 5. A user who taps it after hears the new sound, on the rule in AMB-36100.
  - 6. The app never counts the change as a deleted session, on the rule in AMB-36104.
  - 7. A user who points it back sees the first session start again, on the rule in AMB-36101.
- **Data:** the session's own settings.
- **API and events:** none.
- **UI:** the shortcut settings; states: pointed elsewhere.
- **Repo placement:** `packages/core/src/focus-timer.ts` for session time.
- **Dependencies:** AMB-36100.
- **Acceptance:**
  - [ ] New target starts.
  - [ ] Old session kept.
  - [ ] Both named.
  - [ ] Settings kept.
  - [ ] Pointing back works.
- **Test plan:** unit (retarget path), manual script (retarget a shortcut and tap it).
- **Sources:** our design.
- **Baseline:** no rule covers a shortcut pointed at another session at commit 37105ab.
- **Arabic and RTL:** The names read in the user's own direction.

### AMB-36102 A shortcut tapped while a session is running

- **Parent / sub-features:** child of AMB-36100, children AMB-36102.1 (the second tap), AMB-36102.2 (the user), AMB-36102.3 (limits)
- **What it does:** Shows the running session when a shortcut is tapped mid session, and never layers a second sound on top of it.
- **Rules and edge cases:**
  - 1. A shortcut tapped mid session shows the running one, on the rule in AMB-34300.
  - 2. The app never layers a second sound on a running session, on the rule in AMB-36104.
  - 3. A user who taps it sees the running session named, on the rule in AMB-36102.
  - 4. The app never changes the running session's own clock for the tap, on the rule in AMB-36102.
  - 5. A user who listens hears one sound, on the rule in AMB-36100.
  - 6. The app never counts the tap as a restart, on the rule in AMB-36104.
  - 7. A user who wants the shortcut's own session sees a plain way to end the running one, on the rule in AMB-36102.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the phone's shortcut; states: already running.
- **Repo placement:** `packages/core/src/focus-timer.ts` for session time.
- **Dependencies:** AMB-36100.
- **Acceptance:**
  - [ ] Running one shown.
  - [ ] No second sound.
  - [ ] Named.
  - [ ] Clock kept.
  - [ ] Way to switch offered.
- **Test plan:** unit (mid session path), manual script (tap the shortcut during a session).
- **Sources:** our design.
- **Baseline:** no rule covers a shortcut tapped while a session runs at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-36103 A shortcut on a phone that has no saved session

- **Parent / sub-features:** child of AMB-36100, children AMB-36103.1 (the empty phone), AMB-36103.2 (the user), AMB-36103.3 (limits)
- **What it does:** Says plainly that nothing is saved yet, and never starts a sound the user never chose.
- **Rules and edge cases:**
  - 1. A shortcut with nothing saved says so in plain words, on the rule in AMB-34300.
  - 2. The app never starts a sound the user never chose, on the rule in AMB-36104.
  - 3. A user who taps it sees one plain line and no sound, on the rule in AMB-36103.
  - 4. The app never changes the user's own settings for the empty tap, on the rule in AMB-36103.
  - 5. A user who sets a session up sees the shortcut work next time, on the rule in AMB-36100.
  - 6. The app never counts the empty tap as an error, on the rule in AMB-36104.
  - 7. A user who installs the app fresh sees the same plain line, on the rule in AMB-36103.
- **Data:** the session's own settings.
- **API and events:** none.
- **UI:** the phone's shortcut; states: nothing saved.
- **Repo placement:** `packages/core/src/focus-timer.ts` for session time.
- **Dependencies:** AMB-36100.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] No sound.
  - [ ] Settings untouched.
  - [ ] Works after setup.
  - [ ] Fresh install same.
- **Test plan:** unit (empty path), manual script (tap a shortcut before any session is saved).
- **Sources:** our design.
- **Baseline:** no rule covers a shortcut on a phone with no saved session at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-36104 What a shortcut never changes

- **Parent / sub-features:** child of AMB-36100, children AMB-36104.1 (the limits), AMB-36104.2 (the user), AMB-36104.3 (limits)
- **What it does:** Keeps a shortcut a way to start a session, and never a change to the session's own settings or the user's history.
- **Rules and edge cases:**
  - 1. A shortcut never changes the saved session's own sound, on the rule in AMB-36104.
  - 2. A shortcut never changes the saved session's own length, on the rule in AMB-36104.
  - 3. A shortcut never changes the user's own history of sessions, on the rule in AMB-36104.
  - 4. A shortcut never changes another shortcut's own session, on the rule in AMB-36104.
  - 5. A shortcut never changes the app's own default session, on the rule in AMB-36104.
  - 6. A shortcut never changes the user's own volume, on the rule in AMB-36104.
  - 7. A shortcut never changes the sound's own layers, on the rule in AMB-36104.
- **Data:** none.
- **API and events:** none.
- **UI:** the shortcut; states: any start.
- **Repo placement:** `packages/core/src/focus-timer.ts` for session time.
- **Dependencies:** AMB-36100.
- **Acceptance:**
  - [ ] Sound kept.
  - [ ] Length kept.
  - [ ] History kept.
  - [ ] Other shortcuts kept.
  - [ ] Volume kept.
- **Test plan:** unit (no stored change), manual script (start from a shortcut and compare settings).
- **Sources:** our design.
- **Baseline:** no rule covers what a shortcut never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
