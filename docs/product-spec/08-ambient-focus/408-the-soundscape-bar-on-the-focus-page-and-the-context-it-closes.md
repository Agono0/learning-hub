# 08.408 Ambient focus: the soundscape bar on the focus page and the context it closes

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The bar is `apps/web/src/components/SoundscapeBar.tsx` (351 lines), mounted once at `apps/web/app/focus/page.tsx` line 727 inside the standard tab. The presets and sample generators are `packages/core/src/focus-soundscape.ts`. The shared audio graph is `apps/web/src/lib/audio-graph.ts`. The mixer design (many channels, the future) is `03-sound-mixer-and-audio.md`, which names this bar as the single selector baseline, and this file does not redo it. This file records what the bar does today and the limits it has. All claims are a reading of the code and nothing was run, so every audio claim below is marked as such.

### AMB-40800 A bar that closes the audio context every other screen shares

- **Parent / sub-features:** child of AMB-40700, children AMB-40800.1 (the cleanup), AMB-40800.2 (the singleton), AMB-40800.3 (the return)
- **What it does:** Sets what leaving the standard focus tab does to sound everywhere in the app.
- **Rules and edge cases:**
  - 1. `audio-graph.ts` keeps one `AudioContext` in a module variable. Four studios (memory palace 3D, cognitive flexibility, dual process, dual coding) call `getSharedAudioContext` as well, so the context is meant to be shared.
  - 2. The bar's unmount cleanup stops its nodes and then calls `close()` on its `audioCtxRef`, which is that shared context. The page mounts the bar only in the standard tab, so a switch to another focus tab unmounts it and closes the context.
  - 3. The module variable is not cleared. The next call to `getSharedAudioContext` finds a non-null context in the `closed` state. It tries to resume it (a closed context cannot be resumed) and returns it. Nodes made on a closed context do not play. The studios that call it for sound would be silent for the rest of the session until a full reload (a reading, not run).
  - 4. The same applies to the bar itself: after a return to the tab it builds a new master gain on the closed context and plays nothing, and the bar shows "Active" because it sets its flag after `start()` returns.
  - 5. The shared master gain made by `audio-graph.ts` is not used by the bar. It makes its own gain and connects it straight to the destination, so `setMasterVolume` and the reset in `stopAllAudio` have no effect on the bar.
  - 6. The bar does not close a context it did not create. Closing is a decision of the graph module, and a return to the tab reuses a live context.
  - 7. A test mounts the bar, unmounts it and asks the graph for a context, which must be running.
- **Data:** none stored.
- **API and events:** none.
- **UI:** the bar on the standard focus tab.
- **Repo placement:** `apps/web/src/components/SoundscapeBar.tsx`, `apps/web/src/lib/audio-graph.ts`.
- **Dependencies:** AMB-40700, AMB-900.
- **Acceptance:**
  - [ ] The bar never closes the shared context.
  - [ ] The graph clears or rebuilds a closed context.
  - [ ] The bar uses the shared master gain.
  - [ ] "Active" shows only while sound plays.
  - [ ] A test covers unmount then a new context request.
- **Test plan:** unit (a fake `AudioContext` that records `close`), manual script (play a preset, switch tabs, switch back, then open a studio that makes a sound).
- **Sources:** `apps/web/src/components/SoundscapeBar.tsx`, `apps/web/src/lib/audio-graph.ts`, `apps/web/app/focus/page.tsx`.
- **Baseline:** `[x]` the close call in the cleanup, the module variable that is never cleared, the bar's own gain node and the single mount in the standard tab as read; `[ ]` a context that survives. The silence after return is a reading, not run.
- **Arabic and RTL:** None. The bar has no spoken text, and labels are translated.

### AMB-40801 Three presets that exist and cannot be picked

- **Parent / sub-features:** child of AMB-40800, children AMB-40801.1 (the list), AMB-40801.2 (the catalog), AMB-40801.3 (the names)
- **What it does:** Sets which presets a person can reach.
- **Rules and edge cases:**
  - 1. The schema lists eleven values, `none` included. The widget lists seven pills: silent, pink, brown, white, rain, 40 Hz gamma and 10 Hz alpha. Rain on window, distant thunderstorm, 6 Hz theta and the coffeehouse are not in the list.
  - 2. The start code has working branches for all four missing presets (a band-passed pink and droplet mix, a low-passed thunder burst, a theta tone pair and a band-passed pink), so the code is there and the buttons are not.
  - 3. The pill grid has six columns on wide screens, and seven pills wrap to a lone seventh. Adding four makes two full rows.
  - 4. The pill shows a short label from a local list, while the core catalog has its own longer names ("Pink Noise (1/f)", "Quiet Coffeehouse"). Two lists describe the same presets, and they differ.
  - 5. The local descriptions live only in a tooltip (`title`), which a touch screen does not show.
  - 6. The pills are built from the catalog so the two cannot drift, and the description is readable without a hover.
  - 7. A preset a person cannot pick must either be offered or taken out of the schema. A test fails when the lists differ.
- **Data:** the preset id.
- **API and events:** none.
- **UI:** the pill grid.
- **Repo placement:** `apps/web/src/components/SoundscapeBar.tsx`, `packages/core/src/focus-soundscape.ts`.
- **Dependencies:** AMB-40800.
- **Acceptance:**
  - [ ] Every schema preset has a pill, or is removed.
  - [ ] Pills and names come from the catalog.
  - [ ] The description shows without a hover.
  - [ ] A test compares the two lists.
  - [ ] The grid has no lone last pill.
- **Test plan:** unit (the schema options against the rendered pills), manual script (a phone width check).
- **Sources:** `apps/web/src/components/SoundscapeBar.tsx`, `packages/core/src/focus-soundscape.ts`.
- **Baseline:** `[x]` the eleven values, the seven pills, the four unreachable branches and the tooltip only text as read; `[ ]` a catalog built list and a test.
- **Arabic and RTL:** The preset names are English strings in two places and need translation keys. Hz and 1/f are kept as written. The grid order flips in RTL.

### AMB-40802 A three second loop that repeats its own thunder

- **Parent / sub-features:** child of AMB-40800, children AMB-40802.1 (the buffer), AMB-40802.2 (the seam), AMB-40802.3 (the claims)
- **What it does:** Sets how long the noise buffer is and what that does to the sound.
- **Rules and edge cases:**
  - 1. Every noise preset makes a three second mono buffer of random samples once, sets it to loop and plays it. The same three seconds repeat for as long as the preset plays.
  - 2. White and pink noise have no seam fix. The first and last sample are unrelated, so each loop point can carry a small click or a step, and a brown noise buffer starts at zero and ends anywhere. How audible this is was not tested.
  - 3. The thunder buffer is shaped by a sine envelope over its whole length, so the "periodic rolling thunder" is one swell every three seconds. A person hears a pulse at 0.33 Hz, which is a metronome and not a storm, and the description promises "periodic rolling thunder resonances".
  - 4. The rain presets: `rain_ambience` is pink noise through a 1200 Hz low-pass, and it does not use the droplets that its catalog text mentions ("Dual-layer pink noise with randomized droplet impulse filters"). Only `rain_on_window` mixes droplets, at a 0.008 density.
  - 5. The coffeehouse is pink noise through a band-pass at 950 Hz. It has no voices, cups or music, and the text says "distant cafe murmurs and espresso warmth".
  - 6. The catalog text is rewritten to say what the sound is, and a longer buffer (30 seconds, built with a cross fade at the seam) is a proposal that costs 2.6 MB per channel at 44.1 kHz.
  - 7. Samples are made on the main thread when a preset is picked. Three seconds takes little time, and a longer buffer needs a worker (a proposal).
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/src/components/SoundscapeBar.tsx`, `packages/core/src/focus-soundscape.ts`.
- **Dependencies:** AMB-40801.
- **Acceptance:**
  - [ ] The loop seam is smooth.
  - [ ] The thunder does not repeat every 3 seconds.
  - [ ] The rain text matches its sound.
  - [ ] The cafe text matches its sound.
  - [ ] A test compares the first and last samples of a buffer.
- **Test plan:** unit (the seam difference of each generator), manual listening script (ten minutes of each preset with headphones).
- **Sources:** `apps/web/src/components/SoundscapeBar.tsx`, `packages/core/src/focus-soundscape.ts`.
- **Baseline:** `[x]` the three second length, the loop flag, the sine envelope of the thunder, the missing droplets in plain rain and the text strings as read; `[ ]` a seam fix, a long buffer and corrected text. Nothing was listened to.
- **Arabic and RTL:** None. The catalog text is translated after it is corrected.

### AMB-40803 Binaural beats that are two sine waves with no ramp and no warning

- **Parent / sub-features:** child of AMB-40800, children AMB-40803.1 (the tones), AMB-40803.2 (the start), AMB-40803.3 (the claim)
- **What it does:** Sets how the three tone presets are made and what they promise.
- **Rules and edge cases:**
  - 1. Gamma is 200 Hz left and 240 Hz right, alpha is 200 and 210, and theta is 194 and 200. The beat is the difference: 40, 10 and 6 Hz. Each tone is a sine at the full level of its gain stage.
  - 2. A binaural beat exists only when each ear hears one tone. Through speakers or one earbud the two tones mix in the air and the person hears a plain two tone chord that beats in the room. Nothing in the bar says "headphones".
  - 3. The sound starts at full level the moment the oscillators start and stops at once on `stop()`. With no gain ramp, the start and the stop can click, in particular at the default volumes of 0.12 to 0.15.
  - 4. The catalog text says the beats "stimulate attentional binding" and "cognitive focus". That is a claim about the brain, and the repo has no source for it (unverified). The spec rule is that the bar does not state effects, and only says what the sound is.
  - 5. The volume slider tops out at 0.5 of the gain, and sets the gain at once with no ramp, so a fast drag is a stepped change.
  - 6. The volume text shows a percent of the 0.5 maximum, so "100%" means half of full scale.
  - 7. A first use of the tone presets shows a one time line: "Best with headphones. Keep it quiet." It is shown once and stored as a setting.
- **Data:** a flag for the shown line (proposal).
- **API and events:** none.
- **UI:** the tone pills and the one time line.
- **Repo placement:** the tones are `oscL` and `oscR` in `apps/web/src/components/CircadianAlertnessStudio.tsx` (`carrierLeft` and `carrierRight` set with `setValueAtTime`; gamma 200/240, alpha 210/220, third preset `delta_2hz`), on the graph in `apps/web/src/lib/audio-graph.ts`. No `SoundscapeBar.tsx` exists anywhere, and the shipped alpha pair and third preset differ from the numbers this entry states.
- **Dependencies:** AMB-40801.
- **Acceptance:**
  - [ ] Tones fade in and out in 40 ms or more.
  - [ ] The headphones line shows once.
  - [ ] The text states no effect on the brain.
  - [ ] The slider ramps.
  - [ ] A test checks for a gain ramp on start.
- **Test plan:** unit (a recording fake context, look for ramp calls), manual listening script on speakers and on headphones.
- **Sources:** `apps/web/src/components/SoundscapeBar.tsx`, `packages/core/src/focus-soundscape.ts`.
- **Baseline:** `[x]` the three frequency pairs, the sine type, the start with no ramp, the effect claims in the catalog and the percent of 0.5 as read; `[ ]` ramps, the headphones line and neutral text. No click was heard or measured.
- **Arabic and RTL:** The headphones line is translated and short. Hz stays as written.
- **Against the current surface (2026-12-02):** The component this entry reads, `SoundscapeBar.tsx`, is deleted; the surface is now `components/ambient/MixerPanel.tsx` over `lib/ambient-engine.ts`. Of the acceptance items, ramps hold: `MIXER_LIMITS` sets start 1000 ms, toggle 80 ms, crossfade 400 ms, so a tone never starts or stops at full level. The headphones line exists as `TONAL_DISCLOSURE_KEYS.headphonesRecommended`, rendered in the tonal section of MixerPanel. Still open: whether that line shows once and is stored as a setting (the render is not gated by a setting I could see), and the effect-claim text in the catalog, which this lane did not edit. Nothing here was listened to.

### AMB-40804 Races, a choice that is forgotten and a visualizer that is drawn

- **Parent / sub-features:** child of AMB-40803, children AMB-40804.1 (the race), AMB-40804.2 (the memory), AMB-40804.3 (the meter)
- **What it does:** Holds the smaller faults of the bar itself.
- **Rules and edge cases:**
  - 1. `startSoundscape` stops the current nodes and then waits for the context (an async call). Two quick clicks on two pills both stop the empty list and both go on to start, so both sets of nodes play and the list holds the later one. The earlier one has no handle and cannot be stopped (a reading, not run).
  - 2. Every start calls `registerAudioSource(stopActiveAudio)` and never calls the returned unregister. The function is made again on every render, so the set of stoppers in the graph grows, and all of them point at the same list.
  - 3. `stopAllAudio` stops the nodes but cannot reach the bar's state, so the bar can say "Active" over silence.
  - 4. The chosen preset and the volume are component state. A reload or a tab switch returns the bar to "Silent", and the choice is not saved with the other focus settings.
  - 5. The small meter is not an analyser. It draws sixteen bars from a sine of an angle and the volume, so it moves the same way for every preset and shows no real level. The animation loop runs a draw every frame, and the effect restarts on each volume change.
  - 6. Only gamma is drawn in a different color (indigo), and alpha and theta are drawn in green like the noise.
  - 7. The animation stops while the page is hidden, and the meter is labelled as decoration (a proposal), or it reads a real analyser node.
- **Data:** the last preset and volume (proposal, a device setting).
- **API and events:** none.
- **UI:** the meter, the badge and the pills.
- **Repo placement:** `registerAudioSource` and `stopAllAudio` in `apps/web/src/lib/audio-graph.ts`, and `startSoundscape` in `apps/web/src/lib/three/SceneManager.ts`. Not built: a start queue, a saved choice and a real meter.
- **Dependencies:** AMB-40800.
- **Acceptance:**
  - [ ] A start waits for the previous start.
  - [ ] The unregister is called on stop.
  - [ ] "Active" follows the real state.
  - [ ] The choice is kept on this device.
  - [ ] The meter is real or marked as decoration.
- **Test plan:** component test (two clicks in one tick, count of started sources), manual script (pick a preset, reload).
- **Sources:** `apps/web/src/components/SoundscapeBar.tsx`, `apps/web/src/lib/audio-graph.ts`.
- **Baseline:** `[x]` the await after the stop, the register call with no unregister, the state held in the component and the sine drawn bars as read; `[ ]` a start queue, a saved choice and a real meter. The double sound is a reading, not run.
- **Arabic and RTL:** The meter has no text. The bar order flips in RTL, and the meter does not mirror, since it carries no direction.
- **Against the current surface (2026-12-02):** Rules 2 and 3 were real and are now fixed. `registerAudioSource` had zero callers in `apps/web`, so nothing ambient was stoppable by a global stop; every channel now registers on both the fresh and the reseed path and unregisters inside dispose, and the registered stop also removes the channel from the engine map and clears the remembered state, so a stopped channel cannot read active over silence and restarts on the next apply. Rule 4 holds: mixer state persists under `ambient.mixer.v1`. Rule 5 no longer applies as written, since the sine-bar meter went with the deleted component; the decorative canvas that remains is `aria-hidden`. Still open: rule 1, the start race, which is read and not run (the engine reconciles against state rather than queueing starts), and any test that counts live sources.
