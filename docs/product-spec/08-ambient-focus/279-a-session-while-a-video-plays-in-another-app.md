# 08.279 Ambient focus: a session while a video plays in another app

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene that plays while the user reads is AMB-22200, a call takes the audio is AMB-8200, and the audio engine is `apps/web/src/lib/audio-engine.ts`.

### AMB-27900 A session while a video plays in another app

- **Parent / sub-features:** child of AMB-22200, children AMB-27900.1 (the video), AMB-27900.2 (the user), AMB-27900.3 (limits)
- **What it does:** Keeps a session running while a video plays in another app, and never pauses the video to be heard.
- **Rules and edge cases:**
  - 1. A session keeps running while another app plays a video, on the rule in AMB-22200.
  - 2. The app never pauses another app's own video, on the rule in AMB-27904.
  - 3. A user who starts a video mid session hears the scene continue under it, on the rule in AMB-27900.
  - 4. The app never raises the scene over the video on its own, on the rule in AMB-27904.
  - 5. A user who pauses the video hears the scene as before, on the rule in AMB-27900.
  - 6. The app never counts the video's own sound as part of the session, on the rule in AMB-27904.
  - 7. A user whose video takes the whole audio for itself hears the scene stop and return, on the rule in AMB-27902.
- **Data:** the session's own output.
- **API and events:** none.
- **UI:** the session; states: video playing.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-22200.
- **Acceptance:**
  - [ ] Session keeps running.
  - [ ] Video not paused.
  - [ ] Nothing raised alone.
  - [ ] Video sound not counted.
  - [ ] Scene returns after a full take.
- **Test plan:** unit (video path), manual script (start a video in another app during a session).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` holds the session's own output at commit 37105ab and no rule covers a video in another app.
- **Arabic and RTL:** Direction independent.

### AMB-27901 A video that takes the whole audio

- **Parent / sub-features:** child of AMB-27900, children AMB-27901.1 (the take), AMB-27901.2 (the user), AMB-27901.3 (limits)
- **What it does:** Holds a session paused when another app takes the whole audio, and never counts the held time as listening.
- **Rules and edge cases:**
  - 1. A session holds while another app takes the whole audio, on the rule in AMB-27900.
  - 2. The app never counts a held stretch as listening, on the rule in AMB-15603.
  - 3. A user whose video took the audio hears the scene return when the video ends, on the rule in AMB-27901.
  - 4. The app never plays the held stretch's own sound late, on the rule in AMB-27904.
  - 5. A user who ends the video quickly sees the session's own timer unaffected, on the rule in `packages/core/src/focus-timer.ts`.
  - 6. The app never stops the session because the audio was taken, on the rule in AMB-27901.
  - 7. A user whose video takes the audio for an hour finds the session held, not ended, on the rule in AMB-27900.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: audio taken.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-27900.
- **Acceptance:**
  - [ ] Session holds.
  - [ ] Held time not counted.
  - [ ] Scene returns.
  - [ ] No late sound.
  - [ ] Held, not ended.
- **Test plan:** unit (take path), manual script (play a video that takes the audio and end it).
- **Sources:** our design.
- **Baseline:** no rule covers a video that takes the whole audio at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-27902 A video the user watches with the scene under it

- **Parent / sub-features:** child of AMB-27900, children AMB-27902.1 (the balance), AMB-27902.2 (the user), AMB-27902.3 (limits)
- **What it does:** Lets a user keep a scene quietly under a video they watch, and never sets that balance for them.
- **Rules and edge cases:**
  - 1. A user sets the scene's own level under a video, on the rule in AMB-27900.
  - 2. The app never lowers the scene under a video on its own, on the rule in AMB-27904.
  - 3. A user who sets a level under a video sees it used for that session only, on the rule in AMB-27902.
  - 4. The app never changes the phone's own volume for the video, on the rule in AMB-27902.
  - 5. A user who ends the video hears the scene at the level they set, on the rule in AMB-27900.
  - 6. The app never counts the level under a video as the user's own default, on the rule in AMB-27904.
  - 7. A user who watches two videos in a row keeps the level through both, on the rule in AMB-27902.
- **Data:** the session's own output and its level.
- **API and events:** none.
- **UI:** the session; states: scene under a video.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-27900.
- **Acceptance:**
  - [ ] Level set by the user.
  - [ ] Nothing lowered alone.
  - [ ] Level for that session only.
  - [ ] Phone volume untouched.
  - [ ] Level kept through two videos.
- **Test plan:** unit (balance path), manual script (watch a video with the scene under it).
- **Sources:** our design.
- **Baseline:** no rule covers a video the user watches with the scene under it at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-27903 A session that ends while a video plays

- **Parent / sub-features:** child of AMB-27900, children AMB-27903.1 (the end), AMB-27903.2 (the user), AMB-27903.3 (limits)
- **What it does:** Ends a session on its own time while a video plays, and never plays the app's own chime over the video.
- **Rules and edge cases:**
  - 1. A session ends at its own time while a video plays, on the rule in AMB-27900.
  - 2. The app never plays its own chime over another app's video, on the rule in AMB-27904.
  - 3. A user who sees the video continue after the session ends hears no chime, on the rule in AMB-27903.
  - 4. The app never pauses the video to play a chime, on the rule in AMB-27904.
  - 5. A user who ends the video after the session sees the session's own summary, on the rule in AMB-15603.
  - 6. The app never counts the video's own remaining time as listening, on the rule in AMB-27903.
  - 7. A user whose session ended during a video sees it ended when they return to the app, on the rule in AMB-27900.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: ended during a video.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-27900.
- **Acceptance:**
  - [ ] Ends on time.
  - [ ] No chime over the video.
  - [ ] Video not paused.
  - [ ] Summary after the video.
  - [ ] Ended state on return.
- **Test plan:** unit (end path), manual script (let a session end during a video).
- **Sources:** our design.
- **Baseline:** no rule covers a session that ends while a video plays at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-27904 What a video in another app never changes

- **Parent / sub-features:** child of AMB-27900, children AMB-27904.1 (the limits), AMB-27904.2 (the user), AMB-27904.3 (limits)
- **What it does:** Keeps another app's video its own thing, and never a change to the session, the scene, or the user's own record beyond its held stretch.
- **Rules and edge cases:**
  - 1. A video never changes the scene or its layers, on the rule in AMB-200.
  - 2. A video never changes the session's own length, on the rule in `packages/core/src/focus-timer.ts`.
  - 3. A video never changes the user's own record beyond the held stretch, on the rule in AMB-15603.
  - 4. A video never changes the user's own default level for the scene, on the rule in AMB-27902.
  - 5. A video never changes another person's own session in the room, on the rule in AMB-22300.
  - 6. A video never changes the phone's own volume, on the rule in AMB-9600.
  - 7. A video never changes what the app stores about the user, on the rule in AMB-27904.
- **Data:** none.
- **API and events:** none.
- **UI:** the session; states: any video.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-27900.
- **Acceptance:**
  - [ ] Scene kept.
  - [ ] Length kept.
  - [ ] Record honest.
  - [ ] Default kept.
  - [ ] Volume kept.
- **Test plan:** unit (no stored change), manual script (play a video during a session and read the record and the settings).
- **Sources:** our design.
- **Baseline:** no rule covers what a video in another app never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
