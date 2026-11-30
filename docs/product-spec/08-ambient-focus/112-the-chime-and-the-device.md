# 08.112 Ambient focus: the chime and the device's own sound

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/audio-engine.ts` and `apps/web/src/lib/audio-graph.ts`. The spoken end notice is AMB-9200; a scene's volume is AMB-9600.

### AMB-11100 The chime at the end of a session

- **Parent / sub-features:** child of AMB-4500, children AMB-11100.1 (the sound), AMB-11100.2 (the level), AMB-11100.3 (limits)
- **What it does:** Plays one short chime when a session ends, at a level that fits the device rather than the scene.
- **Rules and edge cases:**
  - 1. The chime is one short sound of the app's own, and the app never plays a scene's sound in its place.
  - 2. The chime plays once at the end of a session and once at the end of a break, and never at any other moment.
  - 3. The chime's level follows the device's volume rather than a scene's setting, since it is not part of a scene.
  - 4. Where the device is muted, the chime plays nothing and the app says nothing about it, on the rule in AMB-9201.
  - 5. The app never repeats the chime and never plays it again when the user returns to the screen.
  - 6. The chime never overlaps a spoken sentence, and the sentence follows it, on the rule in AMB-9200.
  - 7. The app never offers a choice of chime and never lets a user turn it off on its own.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** audio engine.
- **Dependencies:** AMB-4500.
- **Acceptance:**
  - [ ] One chime, once.
  - [ ] Device volume, not a scene's.
  - [ ] Nothing when muted.
  - [ ] Never repeated.
  - [ ] Sentence follows it.
- **Test plan:** device check of a session end and a break end, with the device muted.
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` exports `playChime(...)` and nothing calls it at a session's end.
- **Arabic and RTL:** Direction independent.

### AMB-11101 A chime that arrives late

- **Parent / sub-features:** child of AMB-11100, children AMB-11101.1 (the timing), AMB-11101.2 (a late end), AMB-11101.3 (limits)
- **What it does:** Keeps a chime from playing long after the moment it stands for.
- **Rules and edge cases:**
  - 1. The chime plays as the session ends, and the app never delays it to wait for a screen to draw.
  - 2. Where the app wakes after a session's end, it plays the chime once if the end was within the last minute, and not at all after that.
  - 3. The app never plays a chime for a session that ended while the app was closed for hours.
  - 4. The app never plays two chimes to make up for one it missed.
  - 5. The app never queues a chime behind a scene's sound and never plays it over the scene.
  - 6. The app never shows a line about a missed chime.
  - 7. The app keeps no record of a chime and sends nothing about one.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** audio engine.
- **Dependencies:** AMB-11100.
- **Acceptance:**
  - [ ] Plays at the end, not later.
  - [ ] One chime within a minute of a late end.
  - [ ] Nothing after that.
  - [ ] Never two chimes.
  - [ ] Nothing said about a missed one.
- **Test plan:** unit (late end cases), device check of a session ending in the background.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing calls `playChime` today.
- **Arabic and RTL:** Direction independent.

### AMB-11102 A chime and a phone call

- **Parent / sub-features:** child of AMB-11100, children AMB-11102.1 (the call), AMB-11102.2 (after the call), AMB-11102.3 (limits)
- **What it does:** Keeps a chime from interrupting a call or arriving after one.
- **Rules and edge cases:**
  - 1. A chime that would play during a call plays nothing, and the app never plays it once the call ends.
  - 2. The session's end stands as it is, and the app never delays a session's end for a call.
  - 3. The scene's sound stops when the call takes the device's sound, on the rule in AMB-9703, and the app does not resume it.
  - 4. The app never detects a call to decide this, since the device's own handling decides where sound goes.
  - 5. The app never asks the user whether they are on a call.
  - 6. A chime missed this way is not played later and not mentioned.
  - 7. The app keeps no record of a call and sends nothing about one.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** audio engine.
- **Dependencies:** AMB-11100.
- **Acceptance:**
  - [ ] Nothing during a call.
  - [ ] Nothing after it.
  - [ ] Session end unchanged.
  - [ ] No call detection.
  - [ ] Nothing recorded.
- **Test plan:** device check with a call taken during a session.
- **Sources:** our design.
- **Baseline:** `[ ]` no chime path exists.
- **Arabic and RTL:** Direction independent.

### AMB-11103 The chime on a device with no sound

- **Parent / sub-features:** child of AMB-11100, children AMB-11103.1 (the silence), AMB-11103.2 (the screen), AMB-11103.3 (limits)
- **What it does:** Keeps the end of a session visible when no sound can play at all.
- **Rules and edge cases:**
  - 1. Where a device cannot play sound, the app shows the session's end on screen and plays no chime.
  - 2. The app never tries the chime more than once and never retries it.
  - 3. The screen's end line stands as long as any end line does and then goes.
  - 4. The app never shows a line saying the chime could not play.
  - 5. The app never asks the user to allow sound, on the rule in AMB-10002.
  - 6. The app never changes a device setting to make the chime heard.
  - 7. The app keeps no record of a device's sound and sends nothing about it.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** session screen.
- **Dependencies:** AMB-11100.
- **Acceptance:**
  - [ ] End shown on screen.
  - [ ] No retry.
  - [ ] No line about the chime.
  - [ ] No permission asked.
  - [ ] Nothing recorded.
- **Test plan:** device check with sound unavailable.
- **Sources:** our design.
- **Baseline:** `[ ]` no chime path exists.
- **Arabic and RTL:** The end line is translated.

### AMB-11104 What the chime does not carry

- **Parent / sub-features:** child of AMB-11100, children AMB-11104.1 (no choice), AMB-11104.2 (no data), AMB-11104.3 (limits)
- **What it does:** Keeps the chime one fixed sound and out of the user's settings and the app's data.
- **Rules and edge cases:**
  - 1. The app offers one chime and no choice of sound, length or pitch.
  - 2. The app never downloads a chime and never uses a sound from the device's own library.
  - 3. The app never records when a chime played and never counts chimes.
  - 4. The app never uses the chime as a notice for anything other than a session's or a break's end.
  - 5. No copy calls the chime an alarm, a bell or a notification sound.
  - 6. The app never sends a chime to another device and never plays one from a page.
  - 7. The help states in one sentence that the app plays one short chime when a session or a break ends.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-11100.
- **Acceptance:**
  - [ ] One chime, no choice.
  - [ ] Nothing downloaded.
  - [ ] Nothing recorded.
  - [ ] One purpose only.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check the chime's callers.
- **Sources:** our design.
- **Baseline:** `[ ]` `playChime` exists and nothing sets its sound or its callers.
- **Arabic and RTL:** The sentence is translated.
