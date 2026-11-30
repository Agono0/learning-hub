# 08.335 Ambient focus: a session the user plays on a speaker

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene a user plays through a car's own speakers is AMB-23000, a soundscape's own mix is AMB-18500, and the audio graph lives in `apps/web/src/lib/audio-graph.ts`.

### AMB-33500 A session the user plays on a speaker

- **Parent / sub-features:** child of AMB-18500, children AMB-33500.1 (the speaker), AMB-33500.2 (the user), AMB-33500.3 (limits)
- **What it does:** Plays a session's own sound through a speaker in the room, and never sends it to a speaker the user did not pick.
- **Rules and edge cases:**
  - 1. A user plays a session through a speaker in the room, on the rule in AMB-18500.
  - 2. The app never sends sound to a speaker the user did not pick, on the rule in AMB-33504.
  - 3. A user who picks one sees the speaker's own name in plain words, on the rule in AMB-33500.
  - 4. The app never changes the speaker's own volume, on the rule in AMB-33500.
  - 5. A user who hears it hears the scene at the level they set, on the rule in AMB-33502.
  - 6. The app never counts a speaker as a second session, on the rule in AMB-33504.
  - 7. A user who unplugs it sees the sound move back to the device, on the rule in AMB-33501.
- **Data:** the session's own sound.
- **API and events:** none.
- **UI:** the session; states: on a speaker.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the sound's own path.
- **Dependencies:** AMB-18500.
- **Acceptance:**
  - [ ] Speaker pickable.
  - [ ] Nothing unasked.
  - [ ] Name shown.
  - [ ] Speaker volume kept.
  - [ ] Moving back works.
- **Test plan:** unit (speaker path), manual script (play a session through a speaker and unplug it).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-graph.ts` runs the sound's own path at commit 37105ab and no rule covers a session on a speaker.
- **Arabic and RTL:** Direction independent.

### AMB-33501 A speaker that drops the connection

- **Parent / sub-features:** child of AMB-33500, children AMB-33501.1 (the drop), AMB-33501.2 (the user), AMB-33501.3 (limits)
- **What it does:** Keeps a session's own timer running when a speaker drops, and never starts the sound on the device without a word.
- **Rules and edge cases:**
  - 1. A session keeps its own time when a speaker drops, on the rule in AMB-18500.
  - 2. The app never starts sound on the device without a word, on the rule in AMB-33504.
  - 3. A user who sees the drop sees one plain line asking where the sound should go, on the rule in AMB-33501.
  - 4. The app never changes the session's own length for a drop, on the rule in AMB-33501.
  - 5. A user who picks the device hears the sound carry on, on the rule in AMB-33500.
  - 6. The app never counts a drop as a break, on the rule in AMB-33504.
  - 7. A user who reconnects the speaker sees the sound go back, on the rule in AMB-33501.
- **Data:** the session's own sound.
- **API and events:** none.
- **UI:** the session; states: speaker dropped.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the sound's own path.
- **Dependencies:** AMB-33500.
- **Acceptance:**
  - [ ] Timer keeps running.
  - [ ] Nothing starts unasked.
  - [ ] Line asks where.
  - [ ] Length kept.
  - [ ] Reconnect works.
- **Test plan:** unit (drop path), manual script (turn a speaker off mid session).
- **Sources:** our design.
- **Baseline:** no rule covers a speaker that drops the connection at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-33502 A session the user starts on the speaker from another room

- **Parent / sub-features:** child of AMB-33500, children AMB-33502.1 (the start), AMB-33502.2 (the user), AMB-33502.3 (limits)
- **What it does:** Starts a session on a speaker while the user is in another room, and never plays at a level the user cannot hear from where they are.
- **Rules and edge cases:**
  - 1. A user starts a session on a speaker from another room, on the rule in AMB-18500.
  - 2. The app never plays at a level the user cannot hear from there, on the rule in AMB-33504.
  - 3. A user who starts it sees the level they last used for that speaker, on the rule in AMB-33502.
  - 4. The app never changes the level for a different room, on the rule in AMB-33502.
  - 5. A user who walks in hears the scene at that level, on the rule in AMB-33500.
  - 6. The app never counts a start from another room as a different session, on the rule in AMB-33504.
  - 7. A user who changes the level sees it kept for that speaker, on the rule in AMB-33502.
- **Data:** the session's own sound.
- **API and events:** none.
- **UI:** the session; states: started from another room.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the sound's own path.
- **Dependencies:** AMB-33500.
- **Acceptance:**
  - [ ] Start from elsewhere.
  - [ ] Level audible.
  - [ ] Last level used.
  - [ ] Level per speaker.
  - [ ] Change kept.
- **Test plan:** unit (start path), manual script (start a session on a speaker from another room).
- **Sources:** our design.
- **Baseline:** no rule covers a start on a speaker from another room at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-33503 A speaker another person in the house uses

- **Parent / sub-features:** child of AMB-33500, children AMB-33503.1 (the shared speaker), AMB-33503.2 (the user), AMB-33503.3 (limits)
- **What it does:** Stops a session on a speaker another person in the house starts using, and never takes the speaker from them.
- **Rules and edge cases:**
  - 1. A session stops when another person takes the speaker, on the rule in AMB-18500.
  - 2. The app never takes a speaker from another person, on the rule in AMB-33504.
  - 3. A user who loses it sees one plain line that the speaker is in use, on the rule in AMB-33503.
  - 4. The app never keeps the session's own sound playing over them, on the rule in AMB-33503.
  - 5. A user who picks the device hears the session carry on, on the rule in AMB-33500.
  - 6. The app never counts a shared speaker as a broken one, on the rule in AMB-33504.
  - 7. A user who waits sees the session's own time kept, on the rule in AMB-33503.
- **Data:** the session's own sound.
- **API and events:** none.
- **UI:** the session; states: speaker in use.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the sound's own path.
- **Dependencies:** AMB-33500.
- **Acceptance:**
  - [ ] Session stops.
  - [ ] Speaker not taken.
  - [ ] Line shown.
  - [ ] Nothing played over.
  - [ ] Time kept.
- **Test plan:** unit (shared path), manual script (start another person's sound on the same speaker).
- **Sources:** our design.
- **Baseline:** no rule covers a speaker another person uses at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-33504 What a speaker session never changes

- **Parent / sub-features:** child of AMB-33500, children AMB-33504.1 (the limits), AMB-33504.2 (the user), AMB-33504.3 (limits)
- **What it does:** Keeps a speaker a way to hear a session, and never a change to the user's settings, sounds or anyone else's session.
- **Rules and edge cases:**
  - 1. A speaker session never changes the user's own last settings, on the rule in `packages/db/src/repos/focus-extras.ts`.
  - 2. A speaker session never changes a sound the user picked, on the rule in `packages/core/src/focus-soundscape.ts`.
  - 3. A speaker session never changes the speaker's own settings, on the rule in AMB-33504.
  - 4. A speaker session never changes the user's own session history, on the rule in AMB-33504.
  - 5. A speaker session never changes another person's own session, on the rule in AMB-33504.
  - 6. A speaker session never changes what the app stores about the user's own time, on the rule in AMB-33504.
  - 7. A speaker session never changes another app's own use of the speaker, on the rule in AMB-33504.
- **Data:** none.
- **API and events:** none.
- **UI:** the session; states: any speaker session.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the sound's own path.
- **Dependencies:** AMB-33500.
- **Acceptance:**
  - [ ] Settings kept.
  - [ ] Sound kept.
  - [ ] Speaker settings kept.
  - [ ] History kept.
  - [ ] Other apps kept.
- **Test plan:** unit (no stored change), manual script (play a session on a speaker and compare settings).
- **Sources:** our design.
- **Baseline:** no rule covers what a speaker session never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
