# 08.355 Ambient focus: a session the user runs in a library

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session in an open office is AMB-31400, a session while walking is AMB-35000, and the sound engine is `apps/web/src/lib/audio-engine.ts`.

### AMB-35500 A session the user runs in a library

- **Parent / sub-features:** child of AMB-31400, children AMB-35500.1 (the library), AMB-35500.2 (the user), AMB-35500.3 (limits)
- **What it does:** Keeps a session's own sound inside the user's earphones in a library, and never plays a chime out loud there.
- **Rules and edge cases:**
  - 1. A session in a library keeps its sound in the earphones, on the rule in AMB-31400.
  - 2. The app never plays an end chime out loud in a library, on the rule in AMB-35504.
  - 3. A user who starts one sees the setting in plain words, on the rule in AMB-35500.
  - 4. The app never changes the scene's own sounds for the library, on the rule in AMB-35500.
  - 5. A person at the next desk hears nothing, on the rule in AMB-35502.
  - 6. The app never counts the library as a scene change, on the rule in AMB-35504.
  - 7. A user who leaves the library sees the setting as it was, on the rule in AMB-35501.
- **Data:** the user's own sound settings.
- **API and events:** none.
- **UI:** the settings; states: in a library.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the sound engine.
- **Dependencies:** AMB-31400.
- **Acceptance:**
  - [ ] Sound in the earphones.
  - [ ] No chime out loud.
  - [ ] Setting shown.
  - [ ] Sounds kept.
  - [ ] Setting kept after.
- **Test plan:** unit (library path), manual script (run a session in a library).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` plays a scene at commit 37105ab and no rule covers a session in a library.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-35501 A user who reads in a library while the session runs

- **Parent / sub-features:** child of AMB-35500, children AMB-35501.1 (the reading), AMB-35501.2 (the user), AMB-35501.3 (limits)
- **What it does:** Keeps a session's own end quiet enough to notice without a sound, and never needs the user to look at the phone.
- **Rules and edge cases:**
  - 1. A session in a library can end with a quiet sign instead of a sound, on the rule in AMB-31400.
  - 2. The app never needs the user to look at the phone to know, on the rule in AMB-35504.
  - 3. A user who sets it sees what the quiet sign is, on the rule in AMB-35501.
  - 4. The app never changes the scene's own sounds for the sign, on the rule in AMB-35501.
  - 5. A user who looks up sees the session finished on screen, on the rule in AMB-35500.
  - 6. The app never counts the quiet sign as a missing end notice, on the rule in AMB-35504.
  - 7. A user who turns it off hears the notice in the earphones, on the rule in AMB-35501.
- **Data:** the user's own sound settings.
- **API and events:** none.
- **UI:** the settings; states: quiet sign at the end.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the sound engine.
- **Dependencies:** AMB-35500.
- **Acceptance:**
  - [ ] Quiet sign works.
  - [ ] Nothing out loud.
  - [ ] Sign described.
  - [ ] Sounds kept.
  - [ ] Notice in the earphones.
- **Test plan:** unit (sign path), manual script (let a session end while reading).
- **Sources:** our design.
- **Baseline:** no rule covers reading while a session runs in a library at commit 37105ab.
- **Arabic and RTL:** The sign reads in the user's own direction.

### AMB-35502 A session in a library where the phone must stay silent

- **Parent / sub-features:** child of AMB-35500, children AMB-35502.1 (the silence), AMB-35502.2 (the user), AMB-35502.3 (limits)
- **What it does:** Keeps a session running with every sound off, and never stops the timer because the phone is silent.
- **Rules and edge cases:**
  - 1. A session runs with every sound off, on the rule in AMB-31400.
  - 2. The app never stops the timer because the phone is silent, on the rule in AMB-35504.
  - 3. A user who sets it sees one plain line that the timer runs on, on the rule in AMB-35502.
  - 4. The app never changes the session's own length for the silence, on the rule in AMB-35502.
  - 5. A user who looks sees the timer where it should be, on the rule in AMB-35500.
  - 6. The app never counts the silent session as a stopped one, on the rule in AMB-35504.
  - 7. A user who leaves the library hears the scene again, on the rule in AMB-35000.
- **Data:** the user's own sound settings.
- **API and events:** none.
- **UI:** the session; states: every sound off.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the sound engine.
- **Dependencies:** AMB-35500.
- **Acceptance:**
  - [ ] Timer runs.
  - [ ] Nothing out loud.
  - [ ] Line shown.
  - [ ] Length kept.
  - [ ] Scene back outside.
- **Test plan:** unit (silence path), manual script (run a session with every sound off).
- **Sources:** our design.
- **Baseline:** no rule covers a session with every sound off in a library at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-35503 A session a user pauses to talk to someone

- **Parent / sub-features:** child of AMB-35500, children AMB-35503.1 (the talk), AMB-35503.2 (the user), AMB-35503.3 (limits)
- **What it does:** Pauses a session in one press when someone speaks to the user, and never leaves the sound playing through the conversation.
- **Rules and edge cases:**
  - 1. A user pauses the session in one press, on the rule in AMB-31400.
  - 2. The app never leaves the sound playing through a conversation, on the rule in AMB-35504.
  - 3. A user who pauses sees the time left in plain words, on the rule in AMB-35503.
  - 4. The app never changes the session's own length for the pause, on the rule in AMB-35503.
  - 5. A user who goes back hears the scene where it stopped, on the rule in AMB-35500.
  - 6. The app never counts the pause as a finished session, on the rule in AMB-35504.
  - 7. A user who ends it instead sees the time sat counted, on the rule in AMB-35503.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: paused to talk.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the sound engine.
- **Dependencies:** AMB-35500.
- **Acceptance:**
  - [ ] One press pauses.
  - [ ] Nothing playing.
  - [ ] Time left shown.
  - [ ] Length kept.
  - [ ] Resume in place.
- **Test plan:** unit (pause path), manual script (pause to talk and resume).
- **Sources:** our design.
- **Baseline:** no rule covers pausing a session to talk at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-35504 What a library never changes

- **Parent / sub-features:** child of AMB-35500, children AMB-35504.1 (the limits), AMB-35504.2 (the user), AMB-35504.3 (limits)
- **What it does:** Keeps a library a quiet place, and never a change to the scene, its timer or the user's own settings.
- **Rules and edge cases:**
  - 1. A library never changes the scene's own sounds, on the rule in AMB-35504.
  - 2. A library never changes the session's own length, on the rule in AMB-32700.
  - 3. A library never changes the user's own volume setting, on the rule in AMB-35504.
  - 4. A library never changes the user's own end notice, on the rule in AMB-35504.
  - 5. A library never changes another session's own state, on the rule in AMB-35504.
  - 6. A library never changes the user's own device settings, on the rule in AMB-35504.
  - 7. A library never changes a scene the user shared with someone else, on the rule in AMB-35504.
- **Data:** none.
- **API and events:** none.
- **UI:** the session; states: any library.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the sound engine.
- **Dependencies:** AMB-35500.
- **Acceptance:**
  - [ ] Sounds kept.
  - [ ] Length kept.
  - [ ] Volume kept.
  - [ ] Notice kept.
  - [ ] Shared scenes kept.
- **Test plan:** unit (no stored change), manual script (run a session in a library and compare it).
- **Sources:** our design.
- **Baseline:** no rule covers what a library never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
