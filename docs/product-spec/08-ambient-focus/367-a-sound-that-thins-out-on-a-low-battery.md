# 08.367 Ambient focus: a sound that thins out on a low battery

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session run while the phone charges is AMB-35700, the sound's own volume is AMB-33000, and the sound engine lives in `apps/web/src/lib/audio-engine.ts`.

### AMB-36700 A sound that thins out on a low battery

- **Parent / sub-features:** child of AMB-35700, children AMB-36700.1 (the thinning), AMB-36700.2 (the user), AMB-36700.3 (limits)
- **What it does:** Plays fewer layers when the battery runs low, and never stops the session or changes the volume.
- **Rules and edge cases:**
  - 1. A session plays fewer layers on a low battery, on the rule in AMB-35700.
  - 2. The app never stops a session for a low battery, on the rule in AMB-36704.
  - 3. A user who looks sees the change named in plain words, on the rule in AMB-36700.
  - 4. The app never changes the user's own volume for the thinning, on the rule in AMB-33000.
  - 5. A user who listens hears the main layer still, on the rule in AMB-36702.
  - 6. The app never counts the thinning as a fault, on the rule in AMB-36704.
  - 7. A user who charges the phone sees the layers come back, on the rule in AMB-36701.
- **Data:** the session's own sound.
- **API and events:** none.
- **UI:** the session screen; states: low battery.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for sound output.
- **Dependencies:** AMB-35700.
- **Acceptance:**
  - [ ] Fewer layers.
  - [ ] Session keeps going.
  - [ ] Change named.
  - [ ] Volume kept.
  - [ ] Layers return.
- **Test plan:** unit (battery path), manual script (run a session down to a low battery).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` handles sound output at commit 37105ab and no rule covers a low battery.
- **Arabic and RTL:** Direction independent.

### AMB-36701 A battery that runs out mid session

- **Parent / sub-features:** child of AMB-36700, children AMB-36701.1 (the end), AMB-36701.2 (the user), AMB-36701.3 (limits)
- **What it does:** Saves the session's own place when the battery runs out, and never starts it again from zero.
- **Rules and edge cases:**
  - 1. A session's place is saved when the battery runs out, on the rule in AMB-35700.
  - 2. The app never starts a session from zero after a dead battery, on the rule in AMB-36704.
  - 3. A user who charges and opens the app sees the place offered, on the rule in AMB-36701.
  - 4. The app never changes the session's own sound for the return, on the rule in AMB-36701.
  - 5. A user who carries on hears the sound from where it stopped, on the rule in AMB-36700.
  - 6. The app never counts the dead battery as a finished session, on the rule in AMB-36704.
  - 7. A user who starts fresh sees a plain choice between the two, on the rule in AMB-36701.
- **Data:** the session's own place.
- **API and events:** none.
- **UI:** the session screen; states: battery empty.
- **Repo placement:** `packages/core/src/focus-timer.ts` for session time.
- **Dependencies:** AMB-36700.
- **Acceptance:**
  - [ ] Place saved.
  - [ ] Nothing from zero.
  - [ ] Place offered.
  - [ ] Sound kept.
  - [ ] Fresh start offered.
- **Test plan:** unit (dead battery path), manual script (let the phone die mid session).
- **Sources:** our design.
- **Baseline:** no rule covers a battery that runs out mid session at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-36702 A low battery the user wants to spend on sound

- **Parent / sub-features:** child of AMB-36700, children AMB-36702.1 (the choice), AMB-36702.2 (the user), AMB-36702.3 (limits)
- **What it does:** Lets a user keep every layer on a low battery, and never thins the sound after they say so.
- **Rules and edge cases:**
  - 1. A user keeps every layer on a low battery, on the rule in AMB-35700.
  - 2. The app never thins the sound after the user says keep it, on the rule in AMB-36704.
  - 3. A user who chooses sees what it costs in plain words, on the rule in AMB-36702.
  - 4. The app never changes the session's own length for the choice, on the rule in AMB-36702.
  - 5. A user who listens hears the full sound, on the rule in AMB-36700.
  - 6. The app never counts the choice as a fault, on the rule in AMB-36704.
  - 7. A user who changes their mind sees the thinning return, on the rule in AMB-36702.
- **Data:** the session's own sound.
- **API and events:** none.
- **UI:** the session screen; states: full sound on low battery.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for sound output.
- **Dependencies:** AMB-36700.
- **Acceptance:**
  - [ ] Choice works.
  - [ ] Nothing thinned after.
  - [ ] Cost named.
  - [ ] Length kept.
  - [ ] Mind change works.
- **Test plan:** unit (choice path), manual script (keep the full sound at a low battery).
- **Sources:** our design.
- **Baseline:** no rule covers a user spending a low battery on sound at commit 37105ab.
- **Arabic and RTL:** The cost line reads in the user's own direction.

### AMB-36703 A session on a phone that saves power by itself

- **Parent / sub-features:** child of AMB-36700, children AMB-36703.1 (the phone's own saving), AMB-36703.2 (the user), AMB-36703.3 (limits)
- **What it does:** Says plainly when the phone's own power saving stops the sound, and never blames the session for it.
- **Rules and edge cases:**
  - 1. The phone's own power saving stopping the sound is named plainly, on the rule in AMB-35700.
  - 2. The app never blames the session for the phone's own choice, on the rule in AMB-36704.
  - 3. A user who looks sees a plain way to allow the sound, on the rule in AMB-36703.
  - 4. The app never changes the phone's own settings for the user, on the rule in AMB-36703.
  - 5. A user who allows it hears the sound again, on the rule in AMB-36700.
  - 6. The app never counts the stop as a fault, on the rule in AMB-36704.
  - 7. A user who leaves it off sees one plain line each session, on the rule in AMB-36703.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session screen; states: power saving.
- **Repo placement:** `packages/core/src/focus-timer.ts` for session time.
- **Dependencies:** AMB-36700.
- **Acceptance:**
  - [ ] Named plainly.
  - [ ] Session not blamed.
  - [ ] Way to allow shown.
  - [ ] Settings untouched.
  - [ ] One line each time.
- **Test plan:** unit (power saving path), manual script (turn on the phone's power saving mid session).
- **Sources:** our design.
- **Baseline:** no rule covers a phone that saves power by itself at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-36704 What a low battery never changes

- **Parent / sub-features:** child of AMB-36700, children AMB-36704.1 (the limits), AMB-36704.2 (the user), AMB-36704.3 (limits)
- **What it does:** Keeps a low battery a state of the phone, and never a change to the session's own settings, the user's volume or their history.
- **Rules and edge cases:**
  - 1. A low battery never changes the session's own length, on the rule in AMB-36704.
  - 2. A low battery never changes the user's own volume, on the rule in AMB-33000.
  - 3. A low battery never changes the user's own history of sessions, on the rule in AMB-36704.
  - 4. A low battery never changes the next session's own layers, on the rule in AMB-36704.
  - 5. A low battery never changes another device's own session, on the rule in AMB-36704.
  - 6. A low battery never changes the sound's own file, on the rule in AMB-36704.
  - 7. A low battery never changes the user's own reminders, on the rule in AMB-36704.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen; states: any low battery.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for sound output.
- **Dependencies:** AMB-36700.
- **Acceptance:**
  - [ ] Length kept.
  - [ ] Volume kept.
  - [ ] History kept.
  - [ ] Next layers kept.
  - [ ] Reminders kept.
- **Test plan:** unit (no stored change), manual script (run a session at a low battery and compare settings).
- **Sources:** our design.
- **Baseline:** no rule covers what a low battery never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
