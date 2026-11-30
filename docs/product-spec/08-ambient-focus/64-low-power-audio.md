# 08.64 Ambient focus: sound on a device in low power mode

Repo checked at commit 74165639. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/audio-engine.ts`, `audio-graph.ts` and the motion code. Everything below is our design unless a Sources line says otherwise. Motion on low battery is AMB-2804 and battery detail is AMB-1303; this covers the audio side.

### AMB-6200 A session started while the device is in low power mode

- **Parent / sub-features:** child of AMB-1303, children AMB-6200.1 (start), AMB-6200.2 (sound), AMB-6200.3 (limits)
- **What it does:** Starts a session anyway, since the app does not decide a user's phone is too low to focus.
- **Rules and edge cases:**
  - 1. A session starts normally in low power mode, with the same scene and the same elapsed time rules.
  - 2. The app never refuses to start a session because of the battery, and never shows a warning asking the user to charge first.
  - 3. The session screen states once that the device is in low power mode and that sound may stop sooner, in one line.
  - 4. The app never turns the sound off on its own because of the battery.
  - 5. The scene's animation follows AMB-2804, so motion reduces while sound does not.
  - 6. A test asserts a session starts in low power mode and that the line appears once.
  - 7. A test asserts no sound off decision is taken from the battery state.
- **Data:** battery state.
- **API and events:** none.
- **UI:** one line on the session screen.
- **Repo placement:** focus session.
- **Dependencies:** AMB-1303.
- **Acceptance:**
  - [ ] Starts normally.
  - [ ] Never refuses or nags.
  - [ ] Sound never turned off for battery.
  - [ ] Line shown once.
- **Test plan:** unit (start path), manual check in low power mode.
- **Sources:** our design.
- **Baseline:** `[ ]` no low power start rule.
- **Arabic and RTL:** The line is translated.

### AMB-6201 The platform suspending audio to save power

- **Parent / sub-features:** child of AMB-6200, children AMB-6201.1 (detect), AMB-6201.2 (notice), AMB-6201.3 (limits)
- **What it does:** Handles the platform stopping the soundscape for power, which is common in low power mode and is not the user's doing.
- **Rules and edge cases:**
  - 1. A suspension is detected and reported as AMB-5701 describes, with the gap length and the elapsed time kept.
  - 2. The line states that the device stopped the sound, in one line, and offers resume.
  - 3. The session keeps counting and never ends because of a suspension.
  - 4. The app never asks the user to change a system battery setting and never opens a system settings page.
  - 5. Repeated suspensions are reported once per session rather than on every return.
  - 6. A test asserts one report per session and that elapsed time is kept.
  - 7. A test asserts no system settings prompt.
- **Data:** playback duration, battery state.
- **API and events:** none.
- **UI:** a line with resume.
- **Repo placement:** audio engine, focus session.
- **Dependencies:** AMB-6200, AMB-5701.
- **Acceptance:**
  - [ ] Suspension detected.
  - [ ] Gap and elapsed time reported.
  - [ ] Session never ends.
  - [ ] Reported once per session.
- **Test plan:** unit (detection), manual check in low power mode.
- **Sources:** our design.
- **Baseline:** `[ ]` no suspension rule for power.
- **Arabic and RTL:** The line is translated.

### AMB-6202 A device that is nearly out of power

- **Parent / sub-features:** child of AMB-6200, children AMB-6202.1 (state), AMB-6202.2 (record), AMB-6202.3 (limits)
- **What it does:** Keeps a session from being lost when the phone shuts down mid way, without pretending it completed.
- **Rules and edge cases:**
  - 1. A session cut off by the device shutting down is recorded as interrupted (AMB-5702 rules 1 to 4).
  - 2. The record never states the battery as the cause, since the app does not know why the device stopped.
  - 3. A session that reached its planned length before the shutdown is recorded as completed, since it ran its course.
  - 4. The app writes the session state at the same points it always does, and low power mode never changes that interval.
  - 5. The user can add a note to an interrupted session and cannot extend its time.
  - 6. A test asserts the interrupted mark and no cause.
  - 7. A test asserts the state write interval is unchanged in low power mode.
- **Data:** last state write.
- **API and events:** none.
- **UI:** the session record.
- **Repo placement:** session records.
- **Dependencies:** AMB-6200, AMB-5702.
- **Acceptance:**
  - [ ] Interrupted, no cause.
  - [ ] Completed if it reached its length.
  - [ ] Same write interval.
  - [ ] No extension.
- **Test plan:** unit (record path), integration (power off mid session).
- **Sources:** our design.
- **Baseline:** `[ ]` no near empty rule.
- **Arabic and RTL:** The mark is translated.

### AMB-6203 What the app tells the user about battery

- **Parent / sub-features:** child of AMB-6200, children AMB-6203.1 (no estimate), AMB-6203.2 (wording), AMB-6203.3 (limits)
- **What it does:** Keeps the app from promising how long a session will last on a charge, since that depends on the device and the scene.
- **Rules and edge cases:**
  - 1. The app never shows an estimate of how many sessions a charge will last and never states a battery cost.
  - 2. No copy calls the app battery friendly, light on battery or efficient.
  - 3. No copy promises a session will finish on the current charge.
  - 4. The help states that a session keeps counting even if the sound stops, in one sentence.
  - 5. No copy asks the user to plug in the phone to continue.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no battery estimate or efficiency claim exists.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-6200.
- **Acceptance:**
  - [ ] No estimate or cost.
  - [ ] No efficiency claim.
  - [ ] No finish promise.
  - [ ] Counting stated.
- **Test plan:** copy review, unit (string test).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
