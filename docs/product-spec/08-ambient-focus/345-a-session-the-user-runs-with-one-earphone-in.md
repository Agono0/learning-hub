# 08.345 Ambient focus: a session the user runs with one earphone in

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A sound balanced between the ears is AMB-34200, a session on a speaker is AMB-33500, and the sound engine is `apps/web/src/lib/audio-engine.ts`.

### AMB-34500 A session the user runs with one earphone in

- **Parent / sub-features:** child of AMB-34200, children AMB-34500.1 (one earphone), AMB-34500.2 (the user), AMB-34500.3 (limits)
- **What it does:** Lets a user hear a whole scene through one earphone, and never leaves a sound only on the side they are not wearing.
- **Rules and edge cases:**
  - 1. A scene plays every sound through one earphone, on the rule in AMB-34200.
  - 2. The app never leaves a sound only on the side not worn, on the rule in AMB-34504.
  - 3. A user who sets it sees the choice in plain words, on the rule in AMB-34500.
  - 4. The app never changes the user's own balance setting for it, on the rule in AMB-34200.
  - 5. A user who listens hears the whole scene, on the rule in AMB-34502.
  - 6. The app never counts it as a volume change, on the rule in AMB-34504.
  - 7. A user who puts both earphones in sees the scene in both, on the rule in AMB-34501.
- **Data:** the user's own sound settings.
- **API and events:** none.
- **UI:** the settings; states: one earphone.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the sound engine.
- **Dependencies:** AMB-34200.
- **Acceptance:**
  - [ ] Whole scene in one ear.
  - [ ] Nothing stranded.
  - [ ] Choice shown.
  - [ ] Balance kept.
  - [ ] Both earphones works.
- **Test plan:** unit (one ear path), manual script (listen with one earphone in).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` plays a scene at commit 37105ab and no rule covers one earphone.
- **Arabic and RTL:** Direction independent.

### AMB-34501 A user who takes the earphone out mid session

- **Parent / sub-features:** child of AMB-34500, children AMB-34501.1 (the removal), AMB-34501.2 (the user), AMB-34501.3 (limits)
- **What it does:** Keeps the session running when the earphone comes out, and never blasts the sound out of a speaker by surprise.
- **Rules and edge cases:**
  - 1. A session keeps running when the earphone comes out, on the rule in AMB-34200.
  - 2. The app never sends the sound to a speaker by surprise, on the rule in AMB-34504.
  - 3. A user who takes it out sees one plain line that the sound stopped, on the rule in AMB-34501.
  - 4. The app never changes the session's own timer for the removal, on the rule in AMB-32700.
  - 5. A user who puts it back sees the sound return where it was, on the rule in AMB-34500.
  - 6. The app never counts the quiet stretch as a session stop, on the rule in AMB-34504.
  - 7. A user who wants it on a speaker sees the way to do that, on the rule in AMB-33500.
- **Data:** the user's own sound settings.
- **API and events:** none.
- **UI:** the session; states: earphone out.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the sound engine.
- **Dependencies:** AMB-34500.
- **Acceptance:**
  - [ ] Session keeps running.
  - [ ] Nothing on the speaker.
  - [ ] Line shown.
  - [ ] Timer kept.
  - [ ] Sound returns.
- **Test plan:** unit (removal path), manual script (pull the earphone out mid session).
- **Sources:** our design.
- **Baseline:** no rule covers an earphone taken out mid session at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-34502 A scene with a voice in one ear

- **Parent / sub-features:** child of AMB-34500, children AMB-34502.1 (the voice), AMB-34502.2 (the user), AMB-34502.3 (limits)
- **What it does:** Keeps a spoken part of a scene audible through one earphone, and never lets it sit on the side not worn.
- **Rules and edge cases:**
  - 1. A spoken part plays through the earphone worn, on the rule in AMB-34200.
  - 2. The app never leaves a voice on the side not worn, on the rule in AMB-34504.
  - 3. A user who listens hears the words as clearly as the sound, on the rule in AMB-34502.
  - 4. The app never changes the voice's own loudness for it, on the rule in AMB-34502.
  - 5. A user who turns the scene down still hears the voice, on the rule in AMB-34500.
  - 6. The app never counts the voice as a separate sound, on the rule in AMB-34504.
  - 7. A user who reads the words instead sees them on screen, on the rule in AMB-34502.
- **Data:** the user's own sound settings.
- **API and events:** none.
- **UI:** the session; states: voice in one ear.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the sound engine.
- **Dependencies:** AMB-34500.
- **Acceptance:**
  - [ ] Voice audible.
  - [ ] Nothing on the other side.
  - [ ] Words clear.
  - [ ] Loudness kept.
  - [ ] Words on screen.
- **Test plan:** unit (voice path), manual script (play a scene with a spoken part on one earphone).
- **Sources:** our design.
- **Baseline:** no rule covers a voice heard through one earphone at commit 37105ab.
- **Arabic and RTL:** The words on screen follow the user's own reading direction.

### AMB-34503 A user with one earphone in a shared room

- **Parent / sub-features:** child of AMB-34500, children AMB-34503.1 (the room), AMB-34503.2 (the user), AMB-34503.3 (limits)
- **What it does:** Keeps the sound inside the earphone in a shared room, and never lets a scene leak out to the people around.
- **Rules and edge cases:**
  - 1. A scene plays inside the earphone in a shared room, on the rule in AMB-34200.
  - 2. The app never plays a scene out loud in a shared room, on the rule in AMB-34504.
  - 3. A user who sets it sees one plain line that the sound stays in the earphone, on the rule in AMB-34503.
  - 4. The app never changes the scene's own sounds for the room, on the rule in AMB-34503.
  - 5. A person beside the user hears nothing, on the rule in AMB-34500.
  - 6. The app never counts the room as a scene change, on the rule in AMB-34504.
  - 7. A user who leaves the room sees the setting as it was, on the rule in AMB-34503.
- **Data:** the user's own sound settings.
- **API and events:** none.
- **UI:** the settings; states: shared room.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the sound engine.
- **Dependencies:** AMB-34500.
- **Acceptance:**
  - [ ] Sound in the earphone.
  - [ ] Nothing out loud.
  - [ ] Line shown.
  - [ ] Sounds kept.
  - [ ] Setting kept.
- **Test plan:** unit (room path), manual script (run a session in a room with someone beside).
- **Sources:** our design.
- **Baseline:** no rule covers one earphone in a shared room at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-34504 What one earphone never changes

- **Parent / sub-features:** child of AMB-34500, children AMB-34504.1 (the limits), AMB-34504.2 (the user), AMB-34504.3 (limits)
- **What it does:** Keeps one earphone a way to hear, and never a change to the scene's sounds, its timer or the user's own balance.
- **Rules and edge cases:**
  - 1. One earphone never changes the scene's own sounds, on the rule in AMB-34504.
  - 2. One earphone never changes the scene's own timer, on the rule in AMB-32700.
  - 3. One earphone never changes the user's own balance setting, on the rule in AMB-34200.
  - 4. One earphone never changes the user's own volume, on the rule in AMB-34504.
  - 5. One earphone never changes another scene's own sounds, on the rule in AMB-34504.
  - 6. One earphone never changes the user's own hearing settings, on the rule in AMB-34504.
  - 7. One earphone never changes a scene the user shared with someone else, on the rule in AMB-34504.
- **Data:** none.
- **API and events:** none.
- **UI:** the settings; states: any one earphone setting.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the sound engine.
- **Dependencies:** AMB-34500.
- **Acceptance:**
  - [ ] Sounds kept.
  - [ ] Timer kept.
  - [ ] Balance kept.
  - [ ] Volume kept.
  - [ ] Shared scenes kept.
- **Test plan:** unit (no stored change), manual script (set one earphone and compare the scene).
- **Sources:** our design.
- **Baseline:** no rule covers what one earphone never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
