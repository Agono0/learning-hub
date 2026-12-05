# 08.356 Ambient focus: a scene whose sound fades in at the start

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene that fades out at its end is AMB-34100, a session started after a countdown is AMB-35200, and the sound engine is `apps/web/src/lib/audio-engine.ts`.

### AMB-35600 A scene whose sound fades in at the start

- **Parent / sub-features:** child of AMB-33000, children AMB-35600.1 (the fade in), AMB-35600.2 (the user), AMB-35600.3 (limits)
- **What it does:** Brings a scene's sound up over its first stretch, and never starts it at full volume.
- **Rules and edge cases:**
  - 1. A scene's sound comes up over its first stretch, on the rule in AMB-33000.
  - 2. The app never starts a scene at full volume, on the rule in AMB-35604.
  - 3. A user who sets one sees its length in plain words, on the rule in AMB-35600.
  - 4. The app never changes the scene's own timer for the fade, on the rule in AMB-35600.
  - 5. A user who listens hears it come up gently, on the rule in AMB-35602.
  - 6. The app never counts the fade as part of the session, on the rule in AMB-35604.
  - 7. A user who wants it at once sees a plain way to turn the fade off, on the rule in AMB-35601.
- **Data:** the user's own scene settings.
- **API and events:** none.
- **UI:** the scene editor; states: fade in set.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the sound engine.
- **Dependencies:** AMB-33000.
- **Acceptance:**
  - [ ] Fade in works.
  - [ ] No full volume start.
  - [ ] Length shown.
  - [ ] Timer kept.
  - [ ] Turning it off works.
- **Test plan:** unit (fade in path), manual script (set a ten second fade in and listen).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` plays a scene at commit 37105ab and no rule covers a fade in at the start.
- **Arabic and RTL:** Direction independent.

### AMB-35601 A fade in on a scene the user starts again

- **Parent / sub-features:** child of AMB-35600, children AMB-35601.1 (the restart), AMB-35601.2 (the user), AMB-35601.3 (limits)
- **What it does:** Brings a restarted scene up again from quiet, and never carries on at the level the last one reached.
- **Rules and edge cases:**
  - 1. A restarted scene fades in again from quiet, on the rule in AMB-33000.
  - 2. The app never carries on at the level the last one reached, on the rule in AMB-35604.
  - 3. A user who starts again sees the fade in plain words, on the rule in AMB-35601.
  - 4. The app never changes the scene's own sounds for the restart, on the rule in AMB-35601.
  - 5. A user who listens hears it come up as the first time, on the rule in AMB-35600.
  - 6. The app never counts the restart as a new scene, on the rule in AMB-35604.
  - 7. A user who pauses and comes back hears the level it had, on the rule in AMB-35601.
- **Data:** the user's own scene settings.
- **API and events:** none.
- **UI:** the session; states: faded in again.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the sound engine.
- **Dependencies:** AMB-35600.
- **Acceptance:**
  - [ ] Fades from quiet.
  - [ ] Nothing carried over.
  - [ ] Length shown.
  - [ ] Sounds kept.
  - [ ] Resume keeps the level.
- **Test plan:** unit (restart path), manual script (start a faded in scene twice).
- **Sources:** our design.
- **Baseline:** no rule covers a fade in on a restarted scene at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-35602 A fade in longer than the scene

- **Parent / sub-features:** child of AMB-35600, children AMB-35602.1 (the clash), AMB-35602.2 (the user), AMB-35602.3 (limits)
- **What it does:** Says plainly when a fade in is longer than the scene, and never makes a scene that stays quiet the whole way through.
- **Rules and edge cases:**
  - 1. A fade in longer than the scene says so in plain words, on the rule in AMB-33000.
  - 2. The app never makes a scene stay quiet the whole way through, on the rule in AMB-35604.
  - 3. A user who sees it sees the longest fade the scene allows, on the rule in AMB-35602.
  - 4. The app never changes the scene's own timer to fit a long fade, on the rule in AMB-35602.
  - 5. A user who shortens it hears it come up as set, on the rule in AMB-35600.
  - 6. The app never counts a refused fade as a scene change, on the rule in AMB-35604.
  - 7. A user who keeps it sees the scene play quieter throughout, on the rule in AMB-35602.
- **Data:** the user's own scene settings.
- **API and events:** none.
- **UI:** the scene editor; states: fade in too long.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the sound engine.
- **Dependencies:** AMB-35600.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Never quiet throughout.
  - [ ] Longest shown.
  - [ ] Timer kept.
  - [ ] Shorter fade works.
- **Test plan:** unit (clash path), manual script (set a fade in longer than the scene).
- **Sources:** our design.
- **Baseline:** no rule covers a fade in longer than the scene at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-35603 A fade in and a fade out in one scene

- **Parent / sub-features:** child of AMB-35600, children AMB-35603.1 (the pair), AMB-35603.2 (the user), AMB-35603.3 (limits)
- **What it does:** Keeps a fade in and a fade out apart in one scene, and never lets them overlap into a quiet middle.
- **Rules and edge cases:**
  - 1. A fade in and a fade out sit at the two ends, on the rule in AMB-34100.
  - 2. The app never lets them overlap into a quiet middle, on the rule in AMB-35604.
  - 3. A user who sets both sees the middle at full level, on the rule in AMB-35603.
  - 4. The app never changes either fade's own length for the other, on the rule in AMB-35603.
  - 5. A user who listens hears it come up, hold, then go down, on the rule in AMB-35600.
  - 6. The app never counts the pair as one fade, on the rule in AMB-35604.
  - 7. A user who shortens one sees the other as it was, on the rule in AMB-35603.
- **Data:** the user's own scene settings.
- **API and events:** none.
- **UI:** the scene editor; states: both fades.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the sound engine.
- **Dependencies:** AMB-35600.
- **Acceptance:**
  - [ ] Fades at the ends.
  - [ ] No quiet middle.
  - [ ] Middle at full level.
  - [ ] Lengths kept.
  - [ ] Shortening one keeps the other.
- **Test plan:** unit (pair path), manual script (set both fades and listen).
- **Sources:** our design.
- **Baseline:** no rule covers a fade in and a fade out in one scene at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-35604 What a fade in never changes

- **Parent / sub-features:** child of AMB-35600, children AMB-35604.1 (the limits), AMB-35604.2 (the user), AMB-35604.3 (limits)
- **What it does:** Keeps a fade in a change to how a scene starts, and never a change to its sounds, its timer or the user's own volume.
- **Rules and edge cases:**
  - 1. A fade in never changes the scene's own sounds, on the rule in AMB-35604.
  - 2. A fade in never changes the scene's own timer, on the rule in AMB-32700.
  - 3. A fade in never changes the user's own volume, on the rule in AMB-35604.
  - 4. A fade in never changes another scene's own start, on the rule in AMB-35604.
  - 5. A fade in never changes the scene's own fade out, on the rule in AMB-34100.
  - 6. A fade in never changes the user's own hearing settings, on the rule in AMB-35604.
  - 7. A fade in never changes a scene the user shared with someone else, on the rule in AMB-35604.
- **Data:** none.
- **API and events:** none.
- **UI:** the scene editor; states: any fade in.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the sound engine.
- **Dependencies:** AMB-35600.
- **Acceptance:**
  - [ ] Sounds kept.
  - [ ] Timer kept.
  - [ ] Volume kept.
  - [ ] Other scenes kept.
  - [ ] Fade out kept.
- **Test plan:** unit (no stored change), manual script (set a fade in and compare the scene).
- **Sources:** our design.
- **Baseline:** no rule covers what a fade in never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
