# 08.349 Ambient focus: a session the user runs on a train

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session in a parked car is AMB-30800, a scene that will not download is AMB-28300, and the sound engine is `apps/web/src/lib/audio-engine.ts`.

### AMB-34900 A session the user runs on a train

- **Parent / sub-features:** child of AMB-33000, children AMB-34900.1 (the train), AMB-34900.2 (the user), AMB-34900.3 (limits)
- **What it does:** Keeps a session running through tunnels and signal drops, and never restarts it when the phone finds the network again.
- **Rules and edge cases:**
  - 1. A session keeps running through a signal drop, on the rule in AMB-33000.
  - 2. The app never restarts a session when the network returns, on the rule in AMB-34904.
  - 3. A user who looks after a tunnel sees the timer where it should be, on the rule in AMB-34900.
  - 4. The app never changes the session's own length for a drop, on the rule in AMB-34900.
  - 5. A user who listens hears a downloaded scene without a gap, on the rule in AMB-34902.
  - 6. The app never counts a signal drop as a session stop, on the rule in AMB-34904.
  - 7. A user whose scene was not downloaded sees one plain line, on the rule in AMB-28300.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: on a train.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the sound engine.
- **Dependencies:** AMB-33000.
- **Acceptance:**
  - [ ] Runs through a drop.
  - [ ] No restart.
  - [ ] Timer right.
  - [ ] Length kept.
  - [ ] Downloaded scene gapless.
- **Test plan:** unit (drop path), manual script (run a session and turn the network off).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` plays a scene at commit 37105ab and no rule covers a session through a signal drop.
- **Arabic and RTL:** Direction independent.

### AMB-34901 A scene the user did not download before the train

- **Parent / sub-features:** child of AMB-34900, children AMB-34901.1 (the scene), AMB-34901.2 (the user), AMB-34901.3 (limits)
- **What it does:** Says plainly before the user boards that a scene is not on the phone, and never starts a session that will fall silent in a tunnel.
- **Rules and edge cases:**
  - 1. A scene not on the phone says so before a session starts, on the rule in AMB-28300.
  - 2. The app never starts a session that will fall silent in a tunnel, on the rule in AMB-34904.
  - 3. A user who sees the line can pick another scene, on the rule in AMB-34901.
  - 4. The app never changes the scene's own sounds for the trip, on the rule in AMB-34901.
  - 5. A user who downloads it sees how much room it takes, on the rule in AMB-34900.
  - 6. The app never counts a refused start as a session, on the rule in AMB-34904.
  - 7. A user who starts anyway hears it fall silent with one plain line, on the rule in AMB-34901.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: scene not on the phone.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the sound engine.
- **Dependencies:** AMB-34900.
- **Acceptance:**
  - [ ] Line before start.
  - [ ] Nothing silent by surprise.
  - [ ] Another scene possible.
  - [ ] Sounds kept.
  - [ ] Size shown.
- **Test plan:** unit (missing scene path), manual script (start a session with the network off).
- **Sources:** our design.
- **Baseline:** no rule covers a scene not downloaded before a trip at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-34902 A session where the train noise covers the scene

- **Parent / sub-features:** child of AMB-34900, children AMB-34902.1 (the noise), AMB-34902.2 (the user), AMB-34902.3 (limits)
- **What it does:** Lets a user raise a scene above the noise around them, and never pushes the sound past the level the phone can play cleanly.
- **Rules and edge cases:**
  - 1. A user raises a scene above the noise, on the rule in AMB-33000.
  - 2. The app never pushes a sound past what the phone plays cleanly, on the rule in AMB-34904.
  - 3. A user who raises it sees where the limit is in plain words, on the rule in AMB-34902.
  - 4. The app never changes the scene's own sound files for the noise, on the rule in AMB-34902.
  - 5. A user who listens hears the scene above the carriage, on the rule in AMB-34900.
  - 6. The app never counts the raised level as a new scene, on the rule in AMB-34904.
  - 7. A user who turns it back down sees the level they had, on the rule in AMB-34902.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: raised above noise.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the sound engine.
- **Dependencies:** AMB-34900.
- **Acceptance:**
  - [ ] Raise works.
  - [ ] Clean limit held.
  - [ ] Limit shown.
  - [ ] Files kept.
  - [ ] Turning down works.
- **Test plan:** unit (raise path), manual script (raise the level on a loud train).
- **Sources:** our design.
- **Baseline:** no rule covers raising a scene above the noise around the user at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-34903 A session the user leaves the train in the middle of

- **Parent / sub-features:** child of AMB-34900, children AMB-34903.1 (the walk), AMB-34903.2 (the user), AMB-34903.3 (limits)
- **What it does:** Keeps a session going when the user gets off the train, and never counts the walk as a new session.
- **Rules and edge cases:**
  - 1. A session keeps going when the user gets off, on the rule in AMB-33000.
  - 2. The app never counts the walk as a new session, on the rule in AMB-34904.
  - 3. A user who walks sees the timer carry on, on the rule in AMB-34903.
  - 4. The app never changes the session's own length for the walk, on the rule in AMB-34903.
  - 5. A user who listens hears the scene as before, on the rule in AMB-34900.
  - 6. The app never counts the change of place as a scene change, on the rule in AMB-34904.
  - 7. A user who ends it on the platform sees the time sat counted, on the rule in AMB-34903.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: off the train.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the sound engine.
- **Dependencies:** AMB-34900.
- **Acceptance:**
  - [ ] Session carries on.
  - [ ] One session.
  - [ ] Timer shown.
  - [ ] Length kept.
  - [ ] Time counted.
- **Test plan:** unit (walk path), manual script (get off a train mid session).
- **Sources:** our design.
- **Baseline:** no rule covers leaving a train mid session at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-34904 What a train session never changes

- **Parent / sub-features:** child of AMB-34900, children AMB-34904.1 (the limits), AMB-34904.2 (the user), AMB-34904.3 (limits)
- **What it does:** Keeps a train session a session that survives the trip, and never a change to the scene, its timer or the user's own settings.
- **Rules and edge cases:**
  - 1. A train session never changes the scene's own sounds, on the rule in AMB-34904.
  - 2. A train session never changes the session's own length, on the rule in AMB-32700.
  - 3. A train session never changes the user's own volume setting, on the rule in AMB-34904.
  - 4. A train session never changes the user's own downloaded scenes, on the rule in AMB-34904.
  - 5. A train session never changes another session's own state, on the rule in AMB-34904.
  - 6. A train session never changes the user's own device settings, on the rule in AMB-34904.
  - 7. A train session never changes a scene the user shared with someone else, on the rule in AMB-34904.
- **Data:** none.
- **API and events:** none.
- **UI:** the session; states: any train session.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the sound engine.
- **Dependencies:** AMB-34900.
- **Acceptance:**
  - [ ] Sounds kept.
  - [ ] Length kept.
  - [ ] Volume kept.
  - [ ] Downloads kept.
  - [ ] Shared scenes kept.
- **Test plan:** unit (no stored change), manual script (run a session on a train and compare the scene).
- **Sources:** our design.
- **Baseline:** no rule covers what a train session never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
