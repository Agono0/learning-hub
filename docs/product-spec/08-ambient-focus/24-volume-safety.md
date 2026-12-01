# 08.24 Ambient focus: volume limits and hearing comfort

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/audio-engine.ts`, `apps/web/src/lib/audio-graph.ts` and `apps/web/src/components/focus/SoundscapeBar.tsx`. Everything below is our design unless a Sources line says otherwise. No measurement of hearing or health is performed anywhere in this file; it is about the app's own output levels.

### AMB-2400 A ceiling on the app's own output

- **Parent / sub-features:** child of AMB-100, children AMB-2400.1 (ceiling), AMB-2400.2 (enforcement), AMB-2400.3 (why)
- **What it does:** The app's master gain is capped so a generated or bundled soundscape cannot be pushed to a level that is uncomfortable on headphones, whatever the mix.
- **Rules and edge cases:**
  - 1. The master gain is capped at 0.7 of full scale before the system volume, with a hard limiter at 0.9 to catch transients.
  - 2. The cap applies after layer mixing and before the system output, so four loud layers cannot exceed it.
  - 3. The limiter is a soft knee compressor, not a hard clip, so a transient is not distorted.
  - 4. The cap is not user adjustable upward; the user can only go lower.
  - 5. Generated soundscapes are normalised to a target loudness before the cap is applied.
  - 6. The cap never affects the system volume, which the app does not control.
  - 7. The measured output of every bundled pack is checked against the cap in a test.
- **Data:** master gain constant, limiter settings.
- **API and events:** none.
- **UI:** none; the volume slider's maximum reflects the cap.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` (limiter), `audio-engine.ts`.
- **Dependencies:** AMB-100, AMB-1902.
- **Acceptance:**
  - [ ] Cap applied after mixing.
  - [ ] Soft limiter, no hard clip.
  - [ ] Not adjustable upward.
  - [ ] Test covers every bundled pack.
- **Test plan:** audio (output measurement at maximum mix), unit (limiter response curve).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/audio/volume-safety/ceiling.ts` holds the master gain cap of 0.7 applied after layer mixing, the soft knee limiter at 0.9 that keeps a transient's shape, a user gain that can only go lower, normalisation before the cap, no control of the system volume, and a cap check for every bundled pack; `apps/web/src/lib/audio-graph.ts` still builds only a gain graph and the limiter node is not wired.
- **Arabic and RTL:** Not applicable beyond the slider label, which is translated.

### AMB-2401 Sudden change protection

- **Parent / sub-features:** child of AMB-2400, children AMB-2401.1 (ramps), AMB-2401.2 (events), AMB-2401.3 (limits)
- **What it does:** No volume change in the app happens instantly, so a slider drag, a scene switch or a resume never produces a jump that startles.
- **Rules and edge cases:**
  - 1. Every gain change is ramped: 50 ms for a slider step, 400 ms for a scene switch or resume, 1 second for a start or stop.
  - 2. Starting playback always fades in from silence, even if the saved gain is high.
  - 3. A pack change crossfades both directions with no overlap longer than 200 ms.
  - 4. A chime ducks the soundscape rather than adding on top (AMB-1903).
  - 5. The ramp is applied in the audio graph, not by animating the UI value, so the two can differ for a moment.
  - 6. No ramp is longer than 1 second, so a user muting quickly is obeyed promptly.
  - 7. A ramp interrupted by another change restarts from the current gain, never from the old target.
- **Data:** ramp constants.
- **API and events:** none.
- **UI:** the slider shows the target value; the actual gain catches up.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts`.
- **Dependencies:** AMB-2400.
- **Acceptance:**
  - [ ] All gains ramped.
  - [ ] Fade in on every start.
  - [ ] Mute obeyed within 1 second.
  - [ ] Interrupted ramps restart from current.
- **Test plan:** audio (measure ramp times), manual script (drag the slider fast, mute during a ramp).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/audio/volume-safety/ramps.ts` holds the 50 ms slider, 400 ms scene and 1 second start or stop ramps, the fade in from silence on every start, the 200 ms two way crossfade, the chime that ducks, the ramp living in the graph with the slider showing the target, a mute obeyed inside a second, and an interrupted ramp restarting from the current gain; the audio graph ramp scheduling is not built.
- **Arabic and RTL:** Not applicable beyond UI labels.

### AMB-2402 Headphone and speaker profiles

- **Parent / sub-features:** child of AMB-2400, children AMB-2402.1 (profiles), AMB-2402.2 (auto), AMB-2402.3 (limits)
- **What it does:** The app keeps a separate gain for headphones and for speakers, so switching output does not blast a quiet headphone mix through a speaker.
- **Rules and edge cases:**
  - 1. Two stored gains: one for headphones and Bluetooth, one for built in or external speakers.
  - 2. The speaker profile starts 6 dB lower than the headphone profile the first time it is used.
  - 3. Switching output applies the matching profile with a 400 ms ramp.
  - 4. A device that cannot report its type uses the lower of the two profiles, which is the safer default.
  - 5. Both profiles respect the ceiling (AMB-2400).
  - 6. The user can set the same value for both, which is allowed and remembered.
  - 7. Profiles are per device and never synced, because output hardware differs.
- **Data:** per output type gain, local per device.
- **API and events:** none.
- **UI:** a single slider that reflects the active profile, with a note naming which profile is active.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts`, `SoundscapeBar.tsx`.
- **Dependencies:** AMB-2400, AMB-2001.
- **Acceptance:**
  - [ ] Two profiles stored.
  - [ ] Speaker starts lower.
  - [ ] Unknown type uses the lower profile.
  - [ ] Ceiling respected in both.
- **Test plan:** audio (switch output and measure), manual script (unplug headphones and check the level).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/audio/volume-safety/profiles.ts` holds the two stored gains, the speaker profile starting 6 dB lower, the matching profile applied with the 400 ms ramp on an output change, the lower profile for a device that will not report its type, both profiles inside the ceiling, the same value allowed on both, and no sync between devices; `audio-engine.ts` and `SoundscapeBar.tsx` do not read profiles yet.
- **Arabic and RTL:** The profile note is translated; the slider mirrors.

### AMB-2403 Telling the user what is loud

- **Parent / sub-features:** child of AMB-2400, children AMB-2403.1 (indicator), AMB-2403.2 (threshold), AMB-2403.3 (no nanny)
- **What it does:** The volume control shows where the app's own comfortable range ends, so a user can see when they are near the ceiling, without being lectured.
- **Rules and edge cases:**
  - 1. The slider shows a subtle marker at the point where the master gain reaches 0.5, labelled "loud" on focus and hover.
  - 2. Above the marker the slider track changes tone, but the control still works normally.
  - 3. The label is available to screen readers as the slider's value description, not as a warning.
  - 4. No prompt, modal or reminder ever appears about volume.
  - 5. The marker is hidden when the system volume is low enough that the app's output is quiet anyway, because it would be misleading.
  - 6. The marker never blocks movement or snaps the slider.
  - 7. The wording is a description, never advice.
- **Data:** marker threshold constant.
- **API and events:** none.
- **UI:** a slider marker with an accessible description.
- **Repo placement:** `SoundscapeBar.tsx`.
- **Dependencies:** AMB-2400.
- **Acceptance:**
  - [ ] Marker at the threshold.
  - [ ] No prompt ever.
  - [ ] Accessible description, not a warning.
  - [ ] Never snaps or blocks.
- **Test plan:** UI (slider at and above the marker), a11y (description read), copy review.
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/audio/volume-safety/loud-marker.ts` holds the marker at 0.5 with its label, the track tone change above it with the control still working, the value description given to a screen reader rather than a warning, no prompt or modal ever, the marker hidden when the system volume makes it misleading, and no snapping or blocking; the slider marker in `SoundscapeBar.tsx` is not built.
- **Arabic and RTL:** The label is translated; the slider mirrors with the marker at the same value.

### AMB-2404 Volume in rooms

- **Parent / sub-features:** child of AMB-2400, children AMB-2404.1 (per person), AMB-2404.2 (host), AMB-2404.3 (limits)
- **What it does:** In a room, each participant's own volume applies to their own device and the host's volume never sets anyone else's.
- **Rules and edge cases:**
  - 1. Room audio plays on each participant's device at their own profile and gain.
  - 2. The host's volume changes only the host's device.
  - 3. A participant can mute locally without leaving the room, and the host is not told who muted (AMB-1204).
  - 4. The room scene can suggest a gain but each device applies its own ceiling and profile.
  - 5. A participant joining with a speaker profile starts at the speaker gain, not the host's.
  - 6. Room audio respects the app ceiling on every device.
  - 7. Nothing about a participant's volume is sent to the room.
- **Data:** local gain only.
- **API and events:** none.
- **UI:** the same volume control, with a room note.
- **Repo placement:** room client, audio engine.
- **Dependencies:** AMB-2402, AMB-1204.
- **Acceptance:**
  - [ ] Volume is per device.
  - [ ] Host cannot set others.
  - [ ] Local mute is private.
  - [ ] Ceiling respected everywhere.
- **Test plan:** manual script (two devices in a room, change volume on one), handler (payload inspection for volume fields).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/audio/volume-safety/room-volume.ts` holds the per device gain with a room suggestion applied only downward, the host's volume affecting only the host, a local mute the host is not told about with the participant staying in the room, the ceiling on every device, and an empty volume payload to the room; the room client is not built.
- **Arabic and RTL:** The room note is translated.

### AMB-2405 Measuring output for the test suite

- **Parent / sub-features:** child of AMB-2400, children AMB-2405.1 (fixture), AMB-2405.2 (thresholds), AMB-2405.3 (regression)
- **What it does:** A test renders each bundled pack at maximum mix and asserts the peak output stays under the ceiling, so a future audio change cannot quietly get louder.
- **Rules and edge cases:**
  - 1. The test renders 10 seconds of each pack at maximum layer gains into an offline audio context and measures peak and RMS.
  - 2. Peak must stay under 0.9 and RMS under 0.35 for every pack.
  - 3. Generated soundscapes are tested the same way at their brightest parameter setting.
  - 4. Chimes are tested for peak and for their ducking depth.
  - 5. The test fails on a regression of more than 1 dB against the stored baseline per pack.
  - 6. Results are stored per commit so a change is traceable.
  - 7. The test runs offline and needs no audio hardware.
- **Data:** per pack measurement baselines.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** audio test fixtures and check script.
- **Dependencies:** AMB-2400, AMB-1903.
- **Acceptance:**
  - [ ] Every pack measured at maximum mix.
  - [ ] Peak and RMS thresholds enforced.
  - [ ] 1 dB regression fails.
  - [ ] No hardware needed.
- **Test plan:** audio (offline render), unit (threshold checks).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/audio/volume-safety/measurement.ts` holds the ten second offline measurement, the peak 0.9 and RMS 0.35 thresholds with the failing one named, the 1 dB regression budget against a stored baseline, the generated soundscape at its brightest setting and the chime ducking depth, and results stored per commit; the offline render harness and the per pack baselines are not built.
- **Arabic and RTL:** Not applicable; audio is language neutral.

### AMB-2406 What the app does not claim about hearing

- **Parent / sub-features:** child of AMB-2400, children AMB-2406.1 (limits), AMB-2406.2 (wording), AMB-2406.3 (review)
- **What it does:** States that the app controls only its own output and makes no claim about hearing safety, so nobody reads the ceiling as protection.
- **Rules and edge cases:**
  - 1. The app never claims to protect hearing, to be safe at any duration, or to measure loudness in the user's ears.
  - 2. It states plainly that the system volume and the headphones decide the real level.
  - 3. No copy uses medical or audiological terms.
  - 4. The ceiling is described as a comfort limit for the app's own mix, nothing more.
  - 5. The help text is two sentences and appears in the audio settings, not as a one time modal.
  - 6. The wording is checked by the same prohibited terms test as the accessibility statements (MKT-1306 rules applied locally).
  - 7. No listening duration advice is given, because the app cannot know the real level.
- **Data:** help text.
- **API and events:** none.
- **UI:** two sentences in audio settings.
- **Repo placement:** audio settings, strings file.
- **Dependencies:** AMB-2400.
- **Acceptance:**
  - [ ] No protection claim.
  - [ ] System volume named as the real factor.
  - [ ] No medical terms.
  - [ ] Wording tested.
- **Test plan:** copy review, unit (wording test).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/audio/volume-safety/hearing-statement.ts` holds the two sentence statement naming the system volume and the headphones, the prohibited terms list with its wording check, no protection claim, no listening duration advice, and the audio settings placement rather than a modal; the copy in audio settings is not built.
- **Arabic and RTL:** The two sentences are translated with the same restraint.
