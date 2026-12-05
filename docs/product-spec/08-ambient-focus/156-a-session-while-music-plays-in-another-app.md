# 08.156 Ambient focus: a session while music plays in another app

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A call mid-session is AMB-8400 and the audio graph is `apps/web/src/lib/audio-graph.ts`. Sessions are recorded through `packages/db/src/repos/focus-extras.ts`.

### AMB-15600 A session while music plays in another app

- **Parent / sub-features:** child of AMB-8400, children AMB-15600.1 (the other app), AMB-15600.2 (the scene), AMB-15600.3 (limits)
- **What it does:** Keeps a session's own sound audible when another app is playing music at the same time.
- **Rules and edge cases:**
  - 1. A session started while another app plays music plays its own scene and the app never stops the other app's music.
  - 2. The app mixes its scene with the other app's sound and the app never takes the audio channel from it.
  - 3. The app never lowers the other app's music on its own.
  - 4. The app never pauses the session when the other app's music stops.
  - 5. The app keeps the scene's own volume and the app never raises it to be heard over music.
  - 6. The app never shows a line about another app's sound.
  - 7. The app keeps the session running when the other app is in front and the app never ends it for that, on the rule in AMB-9300.
- **Data:** none beyond the session row.
- **API and events:** none.
- **UI:** the session screen; states: mixed with music, alone.
- **Repo placement:** web audio `apps/web/src/lib/audio-graph.ts`, session runtime (path unknown at 37105ab).
- **Dependencies:** AMB-8400, AMB-9300, AMB-8000.
- **Acceptance:**
  - [ ] Scene plays alongside music.
  - [ ] Other app's music kept.
  - [ ] No volume raised.
  - [ ] Session not paused.
  - [ ] No line shown.
- **Test plan:** manual script (start music in another app, then start a session), audio check.
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-graph.ts` builds the audio graph at commit 37105ab and no rule covers mixing with another app.
- **Arabic and RTL:** Direction independent.

### AMB-15601 A session that starts when the other app takes the audio

- **Parent / sub-features:** child of AMB-15600, children AMB-15601.1 (the handover), AMB-15601.2 (the session), AMB-15601.3 (limits)
- **What it does:** Keeps a session going when another app asks for the audio channel mid-way.
- **Rules and edge cases:**
  - 1. A session whose sound another app takes keeps running and the app never ends it.
  - 2. The app resumes its scene when the other app lets go and the app never asks the user to start again.
  - 3. The app never counts the silence as a break.
  - 4. The app keeps the session's length counting through the silence and the app never pauses the timer.
  - 5. The app never shows a line about another app taking the sound.
  - 6. A scene that cannot resume where it stopped starts again from its beginning and the app never plays two copies.
  - 7. The app keeps the session's record whole and the app never splits it into two sessions, on the rule in AMB-4200.
- **Data:** the session row unchanged through the handover.
- **API and events:** the audio engine reports a handover.
- **UI:** the session screen; states: playing, silent, resumed.
- **Repo placement:** web audio `apps/web/src/lib/audio-graph.ts`, session runtime (path unknown).
- **Dependencies:** AMB-15600, AMB-4200, AMB-5900.
- **Acceptance:**
  - [ ] Session keeps running.
  - [ ] Scene resumes on its own.
  - [ ] Silence not counted as a break.
  - [ ] Timer keeps counting.
  - [ ] One record.
- **Test plan:** unit (handover), manual script (start a session, open another app that plays sound).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers an audio handover mid-session at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-15602 A scene that has no sound of its own

- **Parent / sub-features:** child of AMB-15600, children AMB-15602.1 (the scene), AMB-15602.2 (the record), AMB-15602.3 (limits)
- **What it does:** Keeps a silent scene useful while music from another app plays.
- **Rules and edge cases:**
  - 1. A scene with no sound runs with the screen and the timer and the app never plays a substitute sound.
  - 2. The app never stops another app's music because the scene is silent, on the rule in AMB-11600.
  - 3. The app records the session as a session and the app never records it as a break.
  - 4. The app never shows a line about a silent scene.
  - 5. The app keeps the scene's own length and the app never shortens it for having no sound.
  - 6. The app never shows the silent scene as broken, on the rule in AMB-13400.
  - 7. The app never asks the user to pick a sound before starting.
- **Data:** the session row with its scene.
- **API and events:** none.
- **UI:** the session screen; states: silent scene, music from another app.
- **Repo placement:** db repo `packages/db/src/repos/focus-extras.ts`, session runtime (path unknown).
- **Dependencies:** AMB-15600, AMB-11600, AMB-13400.
- **Acceptance:**
  - [ ] Session runs.
  - [ ] Other music untouched.
  - [ ] Recorded as a session.
  - [ ] Length kept.
  - [ ] No line shown.
- **Test plan:** unit (silent scene session), manual script (run a silent scene while music plays).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a silent scene beside another app's music at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-15603 The volume the app remembers after music played

- **Parent / sub-features:** child of AMB-15600, children AMB-15603.1 (the volume), AMB-15603.2 (the next session), AMB-15603.3 (limits)
- **What it does:** Keeps the user's own scene volume from being raised because music played over it.
- **Rules and edge cases:**
  - 1. A session run beside music keeps the user's own scene volume and the app never stores a raised one.
  - 2. The app never changes the device's own volume for the other app's music.
  - 3. The app keeps the volume the user set for the scene in the next session, on the rule in AMB-8000.
  - 4. The app never shows a line about volume.
  - 5. The app never raises a scene's volume to be heard and never lowers it when music stops.
  - 6. The app keeps the volume per scene and the app never applies one scene's volume to another, on the rule in AMB-9700.
  - 7. The app never changes the volume while the screen is off.
- **Data:** the scene's own volume per user.
- **API and events:** none.
- **UI:** the session screen; states: volume set, next session.
- **Repo placement:** db repo `packages/db/src/repos/focus-extras.ts`, audio engine (path unknown).
- **Dependencies:** AMB-15600, AMB-8000, AMB-9700.
- **Acceptance:**
  - [ ] Volume unchanged.
  - [ ] Device volume untouched.
  - [ ] Next session uses the set volume.
  - [ ] Per scene.
  - [ ] No line shown.
- **Test plan:** unit (volume kept), manual script (set a volume, run beside music, check it again).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a volume kept after another app played at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-15604 What another app's sound never does

- **Parent / sub-features:** child of AMB-15600, children AMB-15604.1 (no control), AMB-15604.2 (no report), AMB-15604.3 (limits)
- **What it does:** Keeps the app from touching another app's audio, its session record or its own report.
- **Rules and edge cases:**
  - 1. The app never pauses, stops or lowers another app's sound.
  - 2. The app never records what another app played or how loud it was.
  - 3. The app never counts the time music played as part of a session's own sound.
  - 4. The app never reports another app's audio and never asks the system for its details.
  - 5. The app never shows a line naming another app.
  - 6. The app never starts another app's music and never resumes it.
  - 7. The help states in one sentence that the app plays its scene beside other sound.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** AMB-15600, AMB-10000.
- **Acceptance:**
  - [ ] No control over another app.
  - [ ] Nothing recorded.
  - [ ] Nothing reported.
  - [ ] No app named.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (run a session beside music and read the record).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what another app's sound may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
