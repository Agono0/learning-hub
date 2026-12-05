# 08.260 Ambient focus: a session the user runs with a friend on the phone

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A call that takes the audio is AMB-8200, a session in a shared office is AMB-25600, and the audio engine is `apps/web/src/lib/audio-engine.ts`.

### AMB-26000 A session the user runs with a friend on the phone

- **Parent / sub-features:** child of AMB-8200, children AMB-26000.1 (the call), AMB-26000.2 (the user), AMB-26000.3 (limits)
- **What it does:** Keeps a session's own sound quiet while the user is on a call, and never plays it into the call.
- **Rules and edge cases:**
  - 1. A session pauses its own sound when a call takes the audio, on the rule in AMB-8200.
  - 2. The app never plays a scene into a call the user is on, on the rule in AMB-26004.
  - 3. A user who comes off the call hears the scene from where it paused, on the rule in AMB-5500.
  - 4. The app never ends a session because a call came, on the rule in AMB-26000.
  - 5. A user on a call keeps the session's own timer counting, on the rule in `packages/core/src/focus-timer.ts`.
  - 6. The app never shows the call's own app name on the session's own screen.
  - 7. A user who takes the call on headphones and comes back finds the scene where it was, on the rule in AMB-26002.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: on a call.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own sound.
- **Dependencies:** AMB-8200.
- **Acceptance:**
  - [ ] Sound pauses.
  - [ ] Nothing into the call.
  - [ ] Resumes where it was.
  - [ ] Timer counts.
  - [ ] No app name shown.
- **Test plan:** unit (call path), manual script (take a call during a session).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` holds the session's own sound at commit 37105ab and no rule covers a call during a session with a friend.
- **Arabic and RTL:** Direction independent.

### AMB-26001 A friend's own session on their phone

- **Parent / sub-features:** child of AMB-26000, children AMB-26001.1 (the pair), AMB-26001.2 (the user), AMB-26001.3 (limits)
- **What it does:** Keeps two people's own sessions on two phones apart, and never joins them into one.
- **Rules and edge cases:**
  - 1. A user and a friend each run their own session on their own phone, on the rule in AMB-26000.
  - 2. The app never joins two people's own sessions into one, on the rule in AMB-26004.
  - 3. A user whose friend starts a session hears nothing of it, on the rule in AMB-25601.
  - 4. The app never tells a user that a friend is running a session, on the rule in AMB-26001.
  - 5. A friend who ends their own session leaves the user's own running, on the rule in AMB-26000.
  - 6. The app never counts two people's own sessions as one stretch, on the rule in AMB-15603.
  - 7. A user who shares a scene with the friend sends the scene and not the session, on the rule in AMB-22300.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: friend on their own phone.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own sound.
- **Dependencies:** AMB-26000.
- **Acceptance:**
  - [ ] Sessions apart.
  - [ ] Nothing heard.
  - [ ] Nothing told.
  - [ ] Own session kept.
  - [ ] Scene share is not a session share.
- **Test plan:** unit (two phones), manual script (run a session beside a friend's).
- **Sources:** our design.
- **Baseline:** no rule covers a friend's own session on their phone at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-26002 A session with the phone on speaker

- **Parent / sub-features:** child of AMB-26000, children AMB-26002.1 (the speaker), AMB-26002.2 (the user), AMB-26002.3 (limits)
- **What it does:** Keeps a session's own sound out of a call on speaker and never lets the friend hear the scene.
- **Rules and edge cases:**
  - 1. A call on speaker keeps the session's own sound paused, on the rule in AMB-26000.
  - 2. The app never plays a scene through a phone that is on a call, on the rule in AMB-26004.
  - 3. A user who ends a call on speaker hears the scene again, on the rule in AMB-5500.
  - 4. The app never turns the speaker off to play a scene, on the rule in AMB-26002.
  - 5. A user who starts a session during a call on speaker hears nothing until the call ends, on the rule in AMB-26000.
  - 6. The app never counts a call on speaker as listening time, on the rule in AMB-15603.
  - 7. A user on speaker who turns the sound on anyway hears the scene and the call together, on the rule in AMB-26002.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: call on speaker.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own sound.
- **Dependencies:** AMB-26000.
- **Acceptance:**
  - [ ] Sound stays paused.
  - [ ] Nothing to the friend.
  - [ ] Resumes after.
  - [ ] Speaker untouched.
  - [ ] Not counted.
- **Test plan:** unit (speaker path), manual script (take a call on speaker during a session).
- **Sources:** our design.
- **Baseline:** no rule covers a session with the phone on speaker at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-26003 A scene the user sends a friend

- **Parent / sub-features:** child of AMB-26000, children AMB-26003.1 (the offer), AMB-26003.2 (the user), AMB-26003.3 (limits)
- **What it does:** Lets a user send a friend the scene they are using and never sends it without their own word.
- **Rules and edge cases:**
  - 1. A user sends a friend the scene their session uses, on the rule in AMB-22300.
  - 2. The app never sends a scene to a friend on its own, on the rule in AMB-26004.
  - 3. A friend who opens the scene plays it on their own phone, on the rule in AMB-26001.
  - 4. The app never sends the user's own session with the scene, on the rule in AMB-26000.
  - 5. A user who sends a scene keeps their own session running, on the rule in `packages/core/src/focus-timer.ts`.
  - 6. The app never tells the friend what level the user set, on the rule in AMB-25902.
  - 7. A user who sends a scene and a friend who changes it leave the user's own copy as it was, on the rule in AMB-22300.
- **Data:** the scene's own layers.
- **API and events:** none.
- **UI:** the session; states: scene sent.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scene's own layers.
- **Dependencies:** AMB-26000.
- **Acceptance:**
  - [ ] Scene sent on ask.
  - [ ] Nothing sent alone.
  - [ ] Friend's own phone.
  - [ ] Session kept.
  - [ ] Own copy kept.
- **Test plan:** unit (send path), manual script (send a scene to a friend mid session).
- **Sources:** our design.
- **Baseline:** no rule covers sending a friend the scene in use at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-26004 What a session with a friend never changes

- **Parent / sub-features:** child of AMB-26000, children AMB-26004.1 (the limits), AMB-26004.2 (the user), AMB-26004.3 (limits)
- **What it does:** Keeps a session with a friend on the phone the user's own session, and never a change to the call, the scene, or the friend's own phone.
- **Rules and edge cases:**
  - 1. A session with a friend never changes the call's own audio, on the rule in AMB-8200.
  - 2. A session with a friend never changes the scene or its layers, on the rule in AMB-200.
  - 3. A session with a friend never changes the friend's own phone or session, on the rule in AMB-26001.
  - 4. A session with a friend never changes the user's own record beyond its own stretch, on the rule in AMB-15603.
  - 5. A session with a friend never changes the phone's own volume, on the rule in AMB-9600.
  - 6. A session with a friend never changes the app's own settings, on the rule in AMB-26000.
  - 7. A session with a friend never changes what the user hears in their next session, on the rule in AMB-26002.
- **Data:** none.
- **API and events:** none.
- **UI:** the session; states: any call.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own sound.
- **Dependencies:** AMB-26000.
- **Acceptance:**
  - [ ] Call audio untouched.
  - [ ] Scene untouched.
  - [ ] Friend's phone untouched.
  - [ ] Record honest.
  - [ ] Volume untouched.
- **Test plan:** unit (no stored change), manual script (take a call during a session and read the settings).
- **Sources:** our design.
- **Baseline:** no rule covers what a session with a friend never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
