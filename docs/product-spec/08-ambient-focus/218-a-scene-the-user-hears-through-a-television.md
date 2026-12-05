# 08.218 Ambient focus: a scene the user hears through a television

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene heard in a car is AMB-21300, the end chime is AMB-11100, and the app's own volume is AMB-21200.

### AMB-21800 A scene the user hears through a television

- **Parent / sub-features:** child of AMB-21300, children AMB-21800.1 (the sound), AMB-21800.2 (the listener), AMB-21800.3 (limits)
- **What it does:** Plays a scene through a television the listener has connected, and never assumes the television's own volume matches the app's.
- **Rules and edge cases:**
  - 1. A scene plays through the television and the app never keeps it on the phone's own speaker.
  - 2. The app never raises the app's own volume because the television is quiet, on the rule in AMB-21200.
  - 3. The app never changes the scene's own volume when the output changes, on the rule in AMB-21300.
  - 4. The app never shows the listener a second control for the television's output.
  - 5. The app never counts the change of output as a new session, on the rule in AMB-19700.
  - 6. A scene with a quiet layer stays quiet on a television and the app never swaps in a louder sound.
  - 7. The app never sends the television anything about the scene beyond the sound.
- **Data:** the listener's own volume for the app.
- **API and events:** none.
- **UI:** the session screen; states: phone output, television output.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the output; `apps/web/src/lib/audio-graph.ts` for the gain.
- **Dependencies:** AMB-21300.
- **Acceptance:**
  - [ ] Plays through the television.
  - [ ] Volume not raised.
  - [ ] Scene setting kept.
  - [ ] No second control.
  - [ ] Nothing sent.
- **Test plan:** unit (output chosen), manual script (play a scene through a connected television).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` holds the output at commit 37105ab and no rule covers a television.
- **Arabic and RTL:** Direction independent.

### AMB-21801 A television that adds a delay to the sound

- **Parent / sub-features:** child of AMB-21800, children AMB-21801.1 (the delay), AMB-21801.2 (the listener), AMB-21801.3 (limits)
- **What it does:** Keeps a scene whole when a television's own delay holds the sound back, and never drops the beginning of it.
- **Rules and edge cases:**
  - 1. A television whose own delay holds the sound back keeps the scene whole and the app never drops its first moments.
  - 2. The app never shortens the scene's own length because the sound started late.
  - 3. The app never plays the scene on the phone as well to cover the delay.
  - 4. The app never changes a layer's own start moment to cover the delay, on the rule in AMB-19501.
  - 5. The app never shows the listener a line about the delay.
  - 6. A session whose sound arrives late still ends at its own time, on the rule in AMB-19700.
  - 7. The app never counts the delay as part of the session's own length.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen; states: delayed output.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the output; `packages/core/src/focus-timer.ts` for the clock.
- **Dependencies:** AMB-21800.
- **Acceptance:**
  - [ ] Scene whole.
  - [ ] Length kept.
  - [ ] Nothing played twice.
  - [ ] Layers unmoved.
  - [ ] Ends on time.
- **Test plan:** unit (delayed output), manual script (play a scene through a television with a known delay).
- **Sources:** our design.
- **Baseline:** no rule covers a delayed television output at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-21802 A scene heard on a television and a phone at once

- **Parent / sub-features:** child of AMB-21800, children AMB-21802.1 (the pair), AMB-21802.2 (the listener), AMB-21802.3 (limits)
- **What it does:** Plays a scene in one place, and never lets two outputs play it at once by mistake.
- **Rules and edge cases:**
  - 1. The app plays a scene through one output at a time and the app never plays it through two at once.
  - 2. A listener who connects a television mid session hears the scene move there and the app never leaves it on the phone, on the rule in AMB-12300.
  - 3. The app never starts the scene again on the second output.
  - 4. The app never shows the listener two session screens for one session.
  - 5. The app never counts the second output as a second session, on the rule in AMB-14401.
  - 6. A listener who disconnects the television mid session hears the scene on the phone again without a gap, on the rule in AMB-21600.
  - 7. The app never leaves the television playing after the session ends, on the rule in AMB-21804.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen; states: one output.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the output; `packages/core/src/focus-timer.ts` for the session.
- **Dependencies:** AMB-21800.
- **Acceptance:**
  - [ ] One output.
  - [ ] Scene moves.
  - [ ] No restart.
  - [ ] One screen.
  - [ ] Nothing left playing.
- **Test plan:** unit (one output at a time), manual script (connect and disconnect a television mid session).
- **Sources:** our design.
- **Baseline:** no rule covers two outputs at once at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-21803 The chime through a television

- **Parent / sub-features:** child of AMB-21800, children AMB-21803.1 (the chime), AMB-21803.2 (the listener), AMB-21803.3 (limits)
- **What it does:** Keeps a session's own end chime heard on the television, and never lets it arrive after the scene has gone.
- **Rules and edge cases:**
  - 1. A session that ends while the sound is on a television plays its chime there, on the rule in AMB-11100.
  - 2. The app never plays the chime on the phone while the scene plays on the television.
  - 3. The app never plays the chime twice when the output changes at the end.
  - 4. A television that adds a delay still plays the chime after the scene, on the rule in AMB-21801.
  - 5. The app never changes the chime's own sound for a television.
  - 6. The app never plays the chime when the listener turned it off, on the rule in AMB-21900.
  - 7. The app never leaves the chime playing after it ends, on the rule in AMB-11104.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen; states: chime on a television.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the chime; `packages/core/src/focus-timer.ts` for the end.
- **Dependencies:** AMB-21800.
- **Acceptance:**
  - [ ] Chime on the television.
  - [ ] Not on the phone.
  - [ ] Once.
  - [ ] After the scene.
  - [ ] Nothing left playing.
- **Test plan:** unit (chime output), manual script (let a session end with the sound on a television).
- **Sources:** our design.
- **Baseline:** no rule covers the chime on a television at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-21804 What a television never changes

- **Parent / sub-features:** child of AMB-21800, children AMB-21804.1 (the limits), AMB-21804.2 (the listener), AMB-21804.3 (limits)
- **What it does:** Keeps a television a place the sound comes out of, and never a reason to change a scene, a setting, or a record.
- **Rules and edge cases:**
  - 1. A television never changes a scene's own settings, its own name, or its place in the listener's list, on the rule in AMB-13300.
  - 2. A television never changes what a session's own record holds, on the rule in AMB-19704.
  - 3. A television never makes the app start a session on its own, on the rule in AMB-10700.
  - 4. A television never changes the app's own volume for the listener's next session on a phone, on the rule in AMB-21203.
  - 5. A television never changes a scene the listener shares, on the rule in AMB-16700.
  - 6. A television never keeps the scene playing after the session ends, on the rule in AMB-21802.
  - 7. A television never changes the app's own volume key behaviour, on the rule in AMB-20404.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen; states: any television.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the output; `packages/core/src/focus-soundscape.ts` for the scenes.
- **Dependencies:** AMB-21800.
- **Acceptance:**
  - [ ] Scenes untouched.
  - [ ] Record untouched.
  - [ ] Nothing starts alone.
  - [ ] Volume not carried.
  - [ ] Nothing left playing.
- **Test plan:** unit (no settings changed), manual script (compare a scene on a phone and a television).
- **Sources:** our design.
- **Baseline:** no rule covers what a television never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
