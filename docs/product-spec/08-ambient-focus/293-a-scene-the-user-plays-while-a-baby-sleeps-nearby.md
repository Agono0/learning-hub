# 08.293 Ambient focus: a scene the user plays while a baby sleeps nearby

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene a neighbour can hear is AMB-20000, volume limits and hearing comfort are AMB-2400, and the audio engine is `apps/web/src/lib/audio-engine.ts`.

### AMB-29300 A scene the user plays while a baby sleeps nearby

- **Parent / sub-features:** child of AMB-20000, children AMB-29300.1 (the sleeping room), AMB-29300.2 (the user), AMB-29300.3 (limits)
- **What it does:** Keeps a scene at a level that stays inside the room a baby sleeps in, and never turns it up for the user without their word.
- **Rules and edge cases:**
  - 1. A scene plays at the level the user set with a baby asleep nearby, on the rule in AMB-20000.
  - 2. The app never turns a scene up on its own in a quiet room, on the rule in AMB-29304.
  - 3. A user who marks a room as quiet sees a plain line about the level, on the rule in AMB-29300.
  - 4. The app never makes a sound outside the scene in a quiet room, on the rule in AMB-4700.
  - 5. A user who puts earphones in hears the scene as any other, on the rule in AMB-2400.
  - 6. The app never counts a quiet room as a different scene, on the rule in AMB-15603.
  - 7. A user who raises the level sees the line again once, on the rule in AMB-29301.
- **Data:** the session's own output.
- **API and events:** none.
- **UI:** the session; states: quiet room.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-20000.
- **Acceptance:**
  - [ ] Level as set.
  - [ ] Nothing turned up.
  - [ ] Line about the level.
  - [ ] No sound beyond the scene.
  - [ ] Line again on raising it.
- **Test plan:** unit (quiet path), manual script (play a scene beside a room with a sleeping baby).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` holds the session's own output at commit 37105ab and no rule covers a room with a sleeping baby.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-29301 A sound the app makes that could wake a baby

- **Parent / sub-features:** child of AMB-29300, children AMB-29301.1 (the app sound), AMB-29301.2 (the user), AMB-29301.3 (limits)
- **What it does:** Keeps the app's own chimes and end sounds out of a quiet room, and never plays one to tell the user something.
- **Rules and edge cases:**
  - 1. The app's own sounds stay silent in a quiet room, on the rule in AMB-4700.
  - 2. The app never plays an end chime in a quiet room, on the rule in AMB-29304.
  - 3. A user whose session ends in a quiet room sees the end on the screen, on the rule in AMB-29000.
  - 4. The app never plays a notice sound in a quiet room, on the rule in AMB-18700.
  - 5. A user who turns the quiet room off hears the app's own sounds again, on the rule in AMB-29301.
  - 6. The app never counts a silent notice as one the user missed, on the rule in AMB-29304.
  - 7. A user who plays a scene with its own end sound sees it kept inside the level, on the rule in AMB-29300.
- **Data:** the session's own output and the app's own sounds.
- **API and events:** none.
- **UI:** the session; states: quiet room.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-29300.
- **Acceptance:**
  - [ ] No app chimes.
  - [ ] End shown on screen.
  - [ ] No notice sounds.
  - [ ] Sounds back when off.
  - [ ] Scene's own end kept in level.
- **Test plan:** unit (app sound path), manual script (let a session end in a quiet room).
- **Sources:** our design.
- **Baseline:** no rule covers an app sound that could wake a baby at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-29302 A quiet room the user sets for a stretch of time

- **Parent / sub-features:** child of AMB-29300, children AMB-29302.1 (the stretch), AMB-29302.2 (the user), AMB-29302.3 (limits)
- **What it does:** Keeps a room quiet until the time the user set, and never keeps it quiet past that.
- **Rules and edge cases:**
  - 1. A quiet room lasts until the time the user set, on the rule in AMB-29300.
  - 2. The app never keeps a room quiet past its own end time, on the rule in AMB-29304.
  - 3. A user who sees the end time can change it, on the rule in AMB-29302.
  - 4. The app never turns the quiet setting off early on its own, on the rule in AMB-29302.
  - 5. A user whose quiet room ends hears the app's own sounds again, on the rule in AMB-29301.
  - 6. The app never counts the end of a quiet room as a session end, on the rule in AMB-29304.
  - 7. A user who sets another stretch sees the same setting with its own time, on the rule in AMB-29300.
- **Data:** the user's own quiet setting.
- **API and events:** none.
- **UI:** the settings; states: quiet until a time.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the user's own settings.
- **Dependencies:** AMB-29300.
- **Acceptance:**
  - [ ] Ends at the set time.
  - [ ] Nothing ends early.
  - [ ] Time changeable.
  - [ ] Sounds back at the end.
  - [ ] Not a session end.
- **Test plan:** unit (stretch path), manual script (set a quiet room for ten minutes and wait).
- **Sources:** our design.
- **Baseline:** no rule covers a quiet room set for a stretch of time at commit 37105ab.
- **Arabic and RTL:** The end time reads in the user's own direction.

### AMB-29303 A scene the user plays with the baby's own monitor nearby

- **Parent / sub-features:** child of AMB-29300, children AMB-29303.1 (the monitor), AMB-29303.2 (the user), AMB-29303.3 (limits)
- **What it does:** Keeps the app from taking over the sound a baby monitor needs, and never plays the scene through a speaker the monitor uses.
- **Rules and edge cases:**
  - 1. The app keeps its own sound on the phone with a monitor nearby, on the rule in AMB-29300.
  - 2. The app never plays through a speaker a baby monitor is using, on the rule in AMB-29304.
  - 3. A user who sees a plain line about the monitor can pick another speaker, on the rule in AMB-29303.
  - 4. The app never turns a monitor off or down, on the rule in AMB-29303.
  - 5. A user who wears earphones hears the scene with the monitor as it was, on the rule in AMB-2400.
  - 6. The app never counts the monitor as one of the user's own speakers, on the rule in AMB-29304.
  - 7. A user whose monitor is off sees the line go, on the rule in AMB-29303.
- **Data:** the session's own output.
- **API and events:** none.
- **UI:** the session; states: monitor nearby.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-29300.
- **Acceptance:**
  - [ ] Sound stays on the phone.
  - [ ] Monitor speaker untouched.
  - [ ] Another speaker offered.
  - [ ] Monitor never turned off.
  - [ ] Line goes when it is off.
- **Test plan:** unit (monitor path), manual script (play a scene beside a monitor and check the monitor).
- **Sources:** our design.
- **Baseline:** no rule covers a scene played with a baby monitor nearby at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-29304 What a sleeping room never changes

- **Parent / sub-features:** child of AMB-29300, children AMB-29304.1 (the limits), AMB-29304.2 (the user), AMB-29304.3 (limits)
- **What it does:** Keeps a sleeping room a fact about the house, and never a change to the scene, its level, or the user's own record.
- **Rules and edge cases:**
  - 1. A sleeping room never changes the scene's own layers, on the rule in AMB-200.
  - 2. A sleeping room never changes the level the user set, on the rule in AMB-9600.
  - 3. A sleeping room never changes the session's own length, on the rule in `packages/core/src/focus-timer.ts`.
  - 4. A sleeping room never changes the user's own record, on the rule in AMB-15603.
  - 5. A sleeping room never changes another person's own session, on the rule in AMB-23600.
  - 6. A sleeping room never changes the app's own default scene, on the rule in AMB-21000.
  - 7. A sleeping room never changes what the app stores about the user, on the rule in AMB-29304.
- **Data:** none.
- **API and events:** none.
- **UI:** the session; states: any sleeping room.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-29300.
- **Acceptance:**
  - [ ] Layers kept.
  - [ ] Level kept.
  - [ ] Length kept.
  - [ ] Record kept.
  - [ ] Default kept.
- **Test plan:** unit (no stored change), manual script (run a session in a quiet room and read the record).
- **Sources:** our design.
- **Baseline:** no rule covers what a sleeping room never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
