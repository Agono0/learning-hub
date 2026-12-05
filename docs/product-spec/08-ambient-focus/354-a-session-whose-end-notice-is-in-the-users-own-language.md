# 08.354 Ambient focus: a session whose end notice is in the user's own language

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A spoken end notice is AMB-9200, a session that fades out is AMB-34100, and the sound engine is `apps/web/src/lib/audio-engine.ts`.

### AMB-35400 A session whose end notice is in the user's own language

- **Parent / sub-features:** child of AMB-9200, children AMB-35400.1 (the language), AMB-35400.2 (the user), AMB-35400.3 (limits)
- **What it does:** Says the end of a session in the language the user picked, and never falls back to another one without saying so.
- **Rules and edge cases:**
  - 1. An end notice plays in the language the user picked, on the rule in AMB-9200.
  - 2. The app never falls back to another language without saying so, on the rule in AMB-35404.
  - 3. A user who picks one sees the languages the app has, on the rule in AMB-35400.
  - 4. The app never changes the session's own length for a language, on the rule in AMB-35400.
  - 5. A user who listens hears the words in their own language, on the rule in AMB-35402.
  - 6. The app never counts a language as a new scene, on the rule in AMB-35404.
  - 7. A user who changes it sees the next session in the new one, on the rule in AMB-35401.
- **Data:** the user's own notice settings.
- **API and events:** none.
- **UI:** the settings; states: language picked.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the sound engine.
- **Dependencies:** AMB-9200.
- **Acceptance:**
  - [ ] Notice in the picked language.
  - [ ] No silent fallback.
  - [ ] Languages listed.
  - [ ] Length kept.
  - [ ] Change reaches the next session.
- **Test plan:** unit (language path), manual script (set an end notice language and hear it).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` plays a scene at commit 37105ab and no rule covers an end notice in the user's own language.
- **Arabic and RTL:** The notice's words follow the language's own direction.

### AMB-35401 A language the app has no words for

- **Parent / sub-features:** child of AMB-35400, children AMB-35401.1 (the missing language), AMB-35401.2 (the user), AMB-35401.3 (limits)
- **What it does:** Says plainly when the app has no words in a language, and never plays another language's words as if they were theirs.
- **Rules and edge cases:**
  - 1. A language with no words says so in one plain line, on the rule in AMB-9200.
  - 2. The app never plays another language's words in its place, on the rule in AMB-35404.
  - 3. A user who sees it can pick a language the app has, on the rule in AMB-35401.
  - 4. The app never changes the session's own sounds for the missing language, on the rule in AMB-35401.
  - 5. A user who keeps the setting hears the notice in the language they picked last, on the rule in AMB-35400.
  - 6. The app never counts the line as a session error, on the rule in AMB-35404.
  - 7. A user who turns the spoken notice off hears the fade only, on the rule in AMB-34100.
- **Data:** the user's own notice settings.
- **API and events:** none.
- **UI:** the settings; states: no words in that language.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the sound engine.
- **Dependencies:** AMB-35400.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] No substitute language.
  - [ ] Picking another works.
  - [ ] Sounds kept.
  - [ ] Turning it off works.
- **Test plan:** unit (missing path), manual script (pick a language with no words).
- **Sources:** our design.
- **Baseline:** no rule covers a language the app has no words for at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-35402 An end notice the user hears with the screen off

- **Parent / sub-features:** child of AMB-35400, children AMB-35402.1 (the screen), AMB-35402.2 (the user), AMB-35402.3 (limits)
- **What it does:** Plays the end notice with the screen off, and never relies on the user looking at the phone.
- **Rules and edge cases:**
  - 1. An end notice plays with the screen off, on the rule in AMB-32100.
  - 2. The app never relies on the user looking at the phone, on the rule in AMB-35404.
  - 3. A user who hears it sees the same words on screen when they look, on the rule in AMB-35402.
  - 4. The app never changes the notice's own words for the screen, on the rule in AMB-35402.
  - 5. A user who looks later sees the session finished, on the rule in AMB-35400.
  - 6. The app never counts the screen being off as a missed notice, on the rule in AMB-35404.
  - 7. A user who turns the phone over sees the notice text once, on the rule in AMB-35402.
- **Data:** the user's own notice settings.
- **API and events:** none.
- **UI:** the session; states: notice with the screen off.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the sound engine.
- **Dependencies:** AMB-35400.
- **Acceptance:**
  - [ ] Plays with the screen off.
  - [ ] Nothing depends on looking.
  - [ ] Same words on screen.
  - [ ] Words kept.
  - [ ] Text shown once.
- **Test plan:** unit (screen path), manual script (hear an end notice with the screen off).
- **Sources:** our design.
- **Baseline:** no rule covers an end notice with the screen off at commit 37105ab.
- **Arabic and RTL:** The words on screen follow the language's own direction.

### AMB-35403 An end notice the user wants quieter

- **Parent / sub-features:** child of AMB-35400, children AMB-35403.1 (the loudness), AMB-35403.2 (the user), AMB-35403.3 (limits)
- **What it does:** Lets a user set the notice's own loudness apart from the scene, and never lets it wake someone in a quiet room.
- **Rules and edge cases:**
  - 1. A user sets the notice's own loudness apart from the scene, on the rule in AMB-9200.
  - 2. The app never plays the notice louder than the user set it, on the rule in AMB-35404.
  - 3. A user who sets it sees the level in plain words, on the rule in AMB-35403.
  - 4. The app never changes the scene's own sounds for the notice, on the rule in AMB-35403.
  - 5. A user in a quiet room hears the notice at the level they set, on the rule in AMB-35400.
  - 6. The app never counts a quiet notice as a missing one, on the rule in AMB-35404.
  - 7. A user who turns the notice down to nothing hears the fade only, on the rule in AMB-34100.
- **Data:** the user's own notice settings.
- **API and events:** none.
- **UI:** the settings; states: notice loudness.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the sound engine.
- **Dependencies:** AMB-35400.
- **Acceptance:**
  - [ ] Own loudness set.
  - [ ] Never louder.
  - [ ] Level shown.
  - [ ] Sounds kept.
  - [ ] Silent notice possible.
- **Test plan:** unit (loudness path), manual script (set the notice quieter than the scene).
- **Sources:** our design.
- **Baseline:** no rule covers an end notice with its own loudness at commit 37105ab.
- **Arabic and RTL:** The level reads in the user's own direction.

### AMB-35404 What an end notice never changes

- **Parent / sub-features:** child of AMB-35400, children AMB-35404.1 (the limits), AMB-35404.2 (the user), AMB-35404.3 (limits)
- **What it does:** Keeps an end notice a thing heard at the end, and never a change to the scene, the timer or the user's own record.
- **Rules and edge cases:**
  - 1. An end notice never changes the scene's own sounds, on the rule in AMB-35404.
  - 2. An end notice never changes the session's own length, on the rule in AMB-32700.
  - 3. An end notice never changes the scene's own fade, on the rule in AMB-34100.
  - 4. An end notice never changes the user's own record of time sat, on the rule in AMB-35404.
  - 5. An end notice never changes the user's own volume, on the rule in AMB-35404.
  - 6. An end notice never changes another session's own state, on the rule in AMB-35404.
  - 7. An end notice never changes a scene the user shared with someone else, on the rule in AMB-35404.
- **Data:** none.
- **API and events:** none.
- **UI:** the session; states: any end notice.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the sound engine.
- **Dependencies:** AMB-35400.
- **Acceptance:**
  - [ ] Sounds kept.
  - [ ] Length kept.
  - [ ] Fade kept.
  - [ ] Record kept.
  - [ ] Volume kept.
- **Test plan:** unit (no stored change), manual script (set an end notice and compare the scene).
- **Sources:** our design.
- **Baseline:** no rule covers what an end notice never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
