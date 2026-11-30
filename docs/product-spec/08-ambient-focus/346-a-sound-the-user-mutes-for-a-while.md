# 08.346 Ambient focus: a sound the user mutes for a while

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A sound's own volume is AMB-32600, a sound balanced between the ears is AMB-34200, and stored sound settings are in `packages/db/src/repos/audio.ts`.

### AMB-34600 A sound the user mutes for a while

- **Parent / sub-features:** child of AMB-32600, children AMB-34600.1 (the mute), AMB-34600.2 (the user), AMB-34600.3 (limits)
- **What it does:** Silences one sound for a stretch of a session and brings it back by itself, and never changes the sound's own volume setting.
- **Rules and edge cases:**
  - 1. A user mutes one sound for a stretch of the session, on the rule in AMB-32600.
  - 2. The app never changes the sound's own volume setting for a mute, on the rule in AMB-34604.
  - 3. A user who mutes sees how long the mute lasts, on the rule in AMB-34600.
  - 4. The app never changes the scene's own sounds for a mute, on the rule in AMB-34600.
  - 5. A user who listens hears the sound come back at its own volume, on the rule in AMB-34602.
  - 6. The app never counts the mute as a sound taken out, on the rule in AMB-34604.
  - 7. A user who brings it back early sees it play at once, on the rule in AMB-34601.
- **Data:** the user's own sound settings.
- **API and events:** none.
- **UI:** the scene; states: muted for a while.
- **Repo placement:** `packages/db/src/repos/audio.ts` for sound settings.
- **Dependencies:** AMB-32600.
- **Acceptance:**
  - [ ] Mute works.
  - [ ] Volume setting kept.
  - [ ] Length shown.
  - [ ] Sounds kept.
  - [ ] Early return works.
- **Test plan:** unit (mute path), manual script (mute a sound for a minute).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/audio.ts` stores sound settings at commit 37105ab and no rule covers a temporary mute.
- **Arabic and RTL:** Direction independent.

### AMB-34601 A mute that outlasts the session

- **Parent / sub-features:** child of AMB-34600, children AMB-34601.1 (the end), AMB-34601.2 (the user), AMB-34601.3 (limits)
- **What it does:** Ends a mute with the session that holds it, and never carries it into the user's next session.
- **Rules and edge cases:**
  - 1. A mute ends with the session, on the rule in AMB-32600.
  - 2. The app never carries a mute into the next session, on the rule in AMB-34604.
  - 3. A user who starts again hears every sound at its own volume, on the rule in AMB-34601.
  - 4. The app never changes the sound's own volume for the last mute, on the rule in AMB-34601.
  - 5. A user who looks sees the scene as it was before the mute, on the rule in AMB-34600.
  - 6. The app never counts a carried mute as a scene change, on the rule in AMB-34604.
  - 7. A user who wants a standing mute sees a plain way to set one, on the rule in AMB-34601.
- **Data:** the user's own sound settings.
- **API and events:** none.
- **UI:** the session; states: mute ended.
- **Repo placement:** `packages/db/src/repos/audio.ts` for sound settings.
- **Dependencies:** AMB-34600.
- **Acceptance:**
  - [ ] Mute ends with the session.
  - [ ] Nothing carried.
  - [ ] All sounds back.
  - [ ] Volumes kept.
  - [ ] Standing mute available.
- **Test plan:** unit (end path), manual script (mute a sound and start a second session).
- **Sources:** our design.
- **Baseline:** no rule covers a mute that outlasts the session at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-34602 A mute on a sound already turned right down

- **Parent / sub-features:** child of AMB-34600, children AMB-34602.1 (the quiet sound), AMB-34602.2 (the user), AMB-34602.3 (limits)
- **What it does:** Says plainly when a sound is already so quiet that a mute changes nothing, and never pretends it silenced something.
- **Rules and edge cases:**
  - 1. A sound already turned right down says so when muted, on the rule in AMB-32600.
  - 2. The app never pretends a mute silenced a sound nobody could hear, on the rule in AMB-34604.
  - 3. A user who mutes it sees one plain line about it, on the rule in AMB-34602.
  - 4. The app never changes the sound's own volume to make the mute matter, on the rule in AMB-34602.
  - 5. A user who turns it up during the mute hears nothing until the mute ends, on the rule in AMB-34600.
  - 6. The app never counts the line as a scene error, on the rule in AMB-34604.
  - 7. A user who ends the mute hears it at the volume they set, on the rule in AMB-34602.
- **Data:** the user's own sound settings.
- **API and events:** none.
- **UI:** the scene; states: quiet sound muted.
- **Repo placement:** `packages/db/src/repos/audio.ts` for sound settings.
- **Dependencies:** AMB-34600.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Nothing pretended.
  - [ ] Volume kept.
  - [ ] Silent during the mute.
  - [ ] Audible after.
- **Test plan:** unit (quiet path), manual script (mute a sound already at the lowest volume).
- **Sources:** our design.
- **Baseline:** no rule covers muting a sound already turned down at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-34603 A mute in a scene the user shares

- **Parent / sub-features:** child of AMB-34600, children AMB-34603.1 (the share), AMB-34603.2 (the user), AMB-34603.3 (limits)
- **What it does:** Keeps a mute out of a scene the user shares, and never leaves the person who opens it with a silent sound.
- **Rules and edge cases:**
  - 1. A shared scene carries its sounds with their own volumes, not the sender's mute, on the rule in AMB-32600.
  - 2. The app never leaves a person who opens a shared scene with a silent sound, on the rule in AMB-34604.
  - 3. A user who shares sees one plain line that the mute stays theirs, on the rule in AMB-34603.
  - 4. The app never changes the shared scene's own sounds for a mute, on the rule in AMB-34603.
  - 5. A person who opens it hears every sound at its own volume, on the rule in AMB-34600.
  - 6. The app never counts a mute as a scene change for the other person, on the rule in AMB-34604.
  - 7. A user who shares during a mute sees the same sounds as any other share, on the rule in AMB-34603.
- **Data:** the shared scene's own sounds.
- **API and events:** none.
- **UI:** the share screen; states: mute left out.
- **Repo placement:** `packages/db/src/repos/audio.ts` for sound settings.
- **Dependencies:** AMB-34600.
- **Acceptance:**
  - [ ] Mute not shared.
  - [ ] Nothing silent for the opener.
  - [ ] Line shown.
  - [ ] Sounds kept.
  - [ ] Volumes heard.
- **Test plan:** unit (share path), manual script (share a scene while one sound is muted).
- **Sources:** our design.
- **Baseline:** no rule covers sharing a scene during a mute at commit 37105ab.
- **Arabic and RTL:** Direction follows the opener's own reading direction.

### AMB-34604 What a mute never changes

- **Parent / sub-features:** child of AMB-34600, children AMB-34604.1 (the limits), AMB-34604.2 (the user), AMB-34604.3 (limits)
- **What it does:** Keeps a mute a silence for a while, and never a change to a sound's volume, its balance or the scene.
- **Rules and edge cases:**
  - 1. A mute never changes a sound's own volume setting, on the rule in AMB-32600.
  - 2. A mute never changes a sound's own balance, on the rule in AMB-34200.
  - 3. A mute never changes a sound's own file, on the rule in AMB-34604.
  - 4. A mute never changes the scene's own timer, on the rule in AMB-32700.
  - 5. A mute never changes another scene's own sounds, on the rule in AMB-34604.
  - 6. A mute never changes the user's own system volume, on the rule in AMB-34604.
  - 7. A mute never changes a scene the user shared with someone else, on the rule in AMB-34604.
- **Data:** none.
- **API and events:** none.
- **UI:** the scene; states: any mute.
- **Repo placement:** `packages/db/src/repos/audio.ts` for sound settings.
- **Dependencies:** AMB-34600.
- **Acceptance:**
  - [ ] Volume kept.
  - [ ] Balance kept.
  - [ ] Files kept.
  - [ ] Timer kept.
  - [ ] System volume kept.
- **Test plan:** unit (no stored change), manual script (mute a sound and compare the scene).
- **Sources:** our design.
- **Baseline:** no rule covers what a mute never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
