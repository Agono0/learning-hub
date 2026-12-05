# 08.03 Ambient focus: sound mixer and audio

**Status:** reachable - `apps/web/app/settings/storage/page.tsx` exists and the import graph reaches it; `apps/web/tests/audio-duck.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `packages/core/src/audio/generators/` (generated noise and tone presets), `packages/core/src/audio/mixer.ts`, `apps/web/src/lib/audio-engine.ts`, `apps/web/src/lib/audio-graph.ts` and `apps/web/src/components/ambient/SceneAudioControl.tsx`. Corrected 2026-12-02: the `SoundscapeBar.tsx` this header used to name does not exist in this repo and never did. Entries below are our design unless a Sources line says otherwise.

## Channels

### AMB-100 Channel model and gain staging

- **Parent / sub-features:** child of AMB-020, children AMB-100.1 (channel state), AMB-100.2 (gain curve), AMB-100.3 (master)
- **What it does:** The mixer holds independent channels, each with a sound, a volume, an on switch and an optional pan, summed through a master gain with a limiter so no combination clips.
- **Rules and edge cases:**
  - 1. Channel volume is 0 to 1 in the document, mapped to gain with a perceptual curve (square of the value), so half slider travel sounds about half as loud.
  - 2. Master gain is capped at 0.8 of full scale and a limiter sits before the output, so eight channels at full volume never clip.
  - 3. Turning a channel on or off ramps gain over at least 80 ms; a hard cut is never used.
  - 4. Each channel carries its own random seed so a restored scene sounds the same on reload only if the user wants it; the default re-randomizes per session.
  - 5. A channel that fails to start (unsupported audio context, missing pack) is marked unavailable with a reason and does not block the others.
  - 6. Panning is optional and off by default; when on, it is a constant power pan.
  - 7. The mixer never plays more than 8 channels at once; adding a ninth asks which channel to replace.
- **Data:** `Channel { sound, volume, on, pan?, seed? }` inside the scene document (AMB-001); no table.
- **API and events:** none; state is local and synced with the scene.
- **UI:** one row per channel with a name, a slider, a mute toggle and a level meter; the master row sits at the bottom.
- **Repo placement:** core `packages/core/src/audio/mixer.ts` (new), web `apps/web/src/lib/audio-graph.ts` (extended), component `apps/web/src/components/ambient/Mixer.tsx` (new), tests `packages/core/tests/audio-mixer.test.ts` (new).
- **Dependencies:** AMB-020, AMB-001.
- **Acceptance:**
  - [ ] Eight channels at full volume do not clip.
  - [ ] Every toggle ramps over 80 ms or more.
  - [ ] A failing channel is isolated and labelled.
  - [ ] A ninth channel asks before replacing.
- **Test plan:** unit (gain curve and summing with an offline audio context), UI (toggles and meters), manual script (eight channels on a low power phone).
- **Sources:** our design; existing generators in `packages/core/src/focus-soundscape.ts`.
- **Baseline:** `[~]` the channel model is built in `packages/core/src/audio/mixer.ts`, the UI is
  not. Playback runs through `apps/web/src/components/ambient/SceneAudioControl.tsx` (mounted at
  `apps/web/src/components/ambient/SceneScreen.tsx:226`); `SoundscapeBar.tsx` does not exist in this
  repo and never did. Built in the channel model: eight channels with the master cap and limiter
  headroom (`MIXER_LIMITS`, `headroomScale`, `estimatePeakGain`), the perceptual square gain curve,
  the 80 ms minimum toggle ramp, per channel seeds with `reseedChannels`, stored pan with
  `panGains` giving constant power left and right, `ChannelFailure` reasons so one failing channel
  does not block the others, and `addChannel` answering that a ninth channel needs a replacement.
  Tests: `packages/core/tests/audio-mixer.test.ts`. Open: `apps/web/src/components/ambient/Mixer.tsx`,
  the `audio-graph.ts` wiring, the per channel level meters, and the replace prompt the ninth
  channel asks for.
- **Arabic and RTL:** Channel names are translated; the slider and meter mirror, so the loud end sits on the reading side.

### AMB-101 Generator contract for synthesized sounds

- **Parent / sub-features:** child of AMB-020, children AMB-101.1 (interface), AMB-101.2 (loop seam), AMB-101.3 (cost)
- **What it does:** Each synthesized sound is a generator with a fixed interface: create nodes, start, stop, set intensity, and report its CPU cost. New sounds are added as generators, never as special cases in the mixer.
- **Rules and edge cases:**
  - 1. The interface is `create(ctx, seed) => { start, stop, setIntensity, dispose }` with no direct access to the master gain.
  - 2. A generator must be seamless for 60 seconds of playback: no audible click or level jump at the loop point, checked by a test that measures sample deltas.
  - 3. Intensity changes ramp over 200 ms and never reset the noise buffer, so a change does not restart the texture.
  - 4. Each generator declares an estimated node count and is refused if it exceeds 40 nodes, so a phone can run four channels.
  - 5. Generators must be deterministic for a given seed, which makes the seam test reproducible.
  - 6. A generator never allocates in the audio callback; buffers are prepared ahead of time.
  - 7. Adding a generator requires a seam test, a cost line and a translated name before merge.
- **Data:** generator registry in `packages/core/src/audio/generators/index.ts` (new).
- **API and events:** none.
- **UI:** the sound picker groups generators by family (noise, weather, place, tonal) and shows the cost as a small battery hint.
- **Repo placement:** core `packages/core/src/audio/generators/` (new), tests `packages/core/tests/audio-generators.test.ts` (new).
- **Dependencies:** AMB-020.
- **Acceptance:**
  - [ ] Every generator passes the seam test.
  - [ ] Node count is declared and enforced.
  - [ ] Intensity ramps without restarting the texture.
  - [ ] No allocation inside the audio callback.
- **Test plan:** unit (seam and determinism over 60 s), performance (four channels on a phone), UI (picker grouping).
- **Sources:** our design.
- **Baseline:** [x] `packages/core/src/audio/generators/` holds the contract (`SoundGenerator`,
  `MAX_GENERATOR_NODES`, `LOOP_SEAM_MS`) and the registry enforces the node budget.
  `packages/core/tests/audio-generators.test.ts` pins the seam test, determinism for a given seed,
  the node count against `MAX_GENERATOR_NODES`, the translated name and description in every
  locale, and the family grouping.
- **Arabic and RTL:** Generator names and descriptions are translated; the battery hint uses an icon plus text, not color alone.

### AMB-102 Sample packs and license records

- **Parent / sub-features:** child of AMB-021, children AMB-102.1 (manifest), AMB-102.2 (download and verify), AMB-102.3 (removal)
- **What it does:** Higher quality recorded loops ship as optional packs, each with a manifest that names its license and source, verified by hash after download and removable from storage settings.
- **Rules and edge cases:**
  - 1. A pack manifest lists every file with size, hash and license; a pack without a license entry for every file is refused at build time.
  - 2. Downloads are resumable and verified by SHA-256 before use; a mismatch deletes the partial file and reports it.
  - 3. Packs are off by default and the size is shown before download.
  - 4. Removing a pack returns any scene that used it to the synthesized equivalent with a note, rather than silence.
  - 5. A pack cannot be marked required by a shared scene; a scene that needs a pack lists it as a requirement on import (AMB-041).
  - 6. Storage used by packs is shown in settings with a per pack breakdown.
- **Data:** `audio_packs(id, version, bytes, license, installed_at)` local only.
- **API and events:** none.
- **UI:** a packs list with size, license and installed state, and a Remove action per pack.
- **Repo placement:** core `packages/core/src/audio/packs.ts` (new), `apps/web/app/settings/storage/page.tsx` (new).
- **Dependencies:** AMB-021, BLK-056.
- **Acceptance:**
  - [ ] Manifest requires a license per file.
  - [ ] Hash mismatch deletes the partial download.
  - [ ] Removing a pack falls back to synthesis.
  - [ ] Shared scenes never force a pack install.
- **Test plan:** unit (manifest validation, hash check), UI (download, remove), manual script (remove a pack used by a scene).
- **Sources:** our design.
- **Baseline:** [x] `packages/core/src/audio/packs.ts` (`ALLOWED_PACK_LICENSES`, `PACK_MAX_BYTES`,
  `PackManifest`, `InstalledPackRecord`) with `pack-import.ts`, pinned by
  `packages/core/tests/audio-packs.test.ts` and `packages/core/tests/audio-pack-import.test.ts`.
- **Arabic and RTL:** License text stays as published; pack names and descriptions are translated where the pack provides them.

### AMB-103 Mixer presets and scene binding

- **Parent / sub-features:** child of AMB-020, children AMB-103.1 (presets), AMB-103.2 (binding), AMB-103.3 (quick switch)
- **What it does:** A mixer state can be saved as a preset, bound to a scene, and switched from the sound bar without opening the full mixer.
- **Rules and edge cases:**
  - 1. A preset stores channel settings only, never the background or timer.
  - 2. Presets are listed in the sound bar as a short menu, with at most 12 shown and search beyond that.
  - 3. Switching presets crossfades over 600 ms and keeps the master volume.
  - 4. A scene remembers its last preset and restores it on open.
  - 5. Editing a preset that is used by scenes asks whether to update those scenes or save a copy.
  - 6. Deleting a preset in use leaves the scenes with their current channels and marks the preset as removed.
  - 7. Presets carry a direction neutral name and are searchable in English and Arabic.
- **Data:** `mixer_presets(id, name, channels json, created_at)` in the synced store.
- **API and events:** none beyond scene save.
- **UI:** a preset menu in the sound bar with Save current as preset and Manage.
- **Repo placement:** core `packages/core/src/audio/presets.ts` (new), component `apps/web/src/components/ambient/PresetMenu.tsx` (new).
- **Dependencies:** AMB-020, AMB-001.
- **Acceptance:**
  - [ ] Presets store channels only.
  - [ ] Crossfade is 600 ms and keeps master volume.
  - [ ] Editing a used preset asks before changing scenes.
  - [ ] Search works in both languages.
- **Test plan:** unit (preset diffing), UI (switch, edit, delete), manual script (two scenes sharing one preset).
- **Sources:** our design.
- **Baseline:** [x] `packages/core/src/audio/presets.ts`: `presetFromMixer` stores channels only and
  deep-copies them, `applyPreset` applies them to a mixer, `channelsEqual` compares audibly, and
  `PRESET_MENU_LIMIT` with the edit-in-use decision are pinned by
  `packages/core/tests/audio-presets.test.ts` and used by the mixer tests.
- **Arabic and RTL:** Preset names accept Arabic, are displayed in their own direction, and the menu mirrors.

## Sessions and safety

### AMB-104 Audio session and interruption handling

- **Parent / sub-features:** child of AMB-020, children AMB-104.1 (start gesture), AMB-104.2 (interruptions), AMB-104.3 (background)
- **What it does:** Audio starts only after a user gesture, pauses and resumes correctly when a call, another app or a lock screen interrupts, and never plays from a background tab by surprise.
- **Rules and edge cases:**
  - 1. No sound plays before a gesture; a scene opened by a deep link shows a play button instead of autoplaying.
  - 2. When the page becomes hidden, audio keeps playing only if the user enabled background audio for that scene; otherwise it pauses and the timer keeps running.
  - 3. On mobile, an incoming call or another app taking the audio focus pauses the mixer, and resumption happens only when the user returns or taps resume.
  - 4. Resuming ramps volume from zero over 300 ms so it never blasts.
  - 5. The audio context is created once per session and reused; a context that enters the suspended state is resumed on the next gesture.
  - 6. Bluetooth route changes keep the session and do not restart generators.
  - 7. The app never fights another app for focus in a loop; after two failed resumes it shows a resume button and stops trying.
- **Data:** none.
- **API and events:** client events `audio.started`, `audio.paused`, `audio.resumed`, `audio.failed`.
- **UI:** a play and pause control on the scene, and a resume banner after an interruption.
- **Repo placement:** `apps/web/src/lib/audio-session.ts` (new), `apps/web/src/components/ambient/SceneAudioControl.tsx` (new).
- **Dependencies:** AMB-100, AMB-002.
- **Acceptance:**
  - [ ] No autoplay without a gesture.
  - [ ] Interruptions pause and resume cleanly.
  - [ ] Resume ramps from zero.
  - [ ] No resume retry loop.
- **Test plan:** unit (session state machine), UI (hidden tab, interruption simulation), manual script on Android and iOS with an incoming call.
- **Sources:** our design.
- **Baseline:** `[~]` the sound bar starts audio on click; there is no session model.
- **Arabic and RTL:** The resume banner and play labels are translated; the control sits on the reading side.

### AMB-105 Tonal and binaural safety rules

- **Parent / sub-features:** child of AMB-020, children AMB-105.1 (volume caps), AMB-105.2 (disclosure), AMB-105.3 (headphone detection)
- **What it does:** Tonal and binaural style channels (40 Hz, 10 Hz, 6 Hz) keep a lower volume cap, a plain explanation of what they are, and a note that headphones are needed for the binaural effect.
- **Rules and edge cases:**
  - 1. Channels in this family cap at 0.4 of the normal maximum and cannot be raised by a preset.
  - 2. The picker shows one sentence explaining the intended effect and one saying it is not a medical treatment.
  - 3. When the output device reports headphones, the binaural channel is available; on speakers it is marked "headphones recommended" and still playable.
  - 4. These channels never play when the master volume is above 0.7; the app lowers the master and says so.
  - 5. The app does not infer a health condition, does not suggest a frequency for a symptom, and does not track use of these channels beyond local session stats.
  - 6. A user under 18 as declared in settings sees the same cap with no extra prompts.
- **Data:** channel family flag in the generator registry.
- **API and events:** none.
- **UI:** a separate group in the picker with the two sentences, and a cap indicator on the slider.
- **Repo placement:** core `packages/core/src/audio/safety.ts` (new), test `packages/core/tests/audio-safety.test.ts` (new).
- **Dependencies:** AMB-101, AMB-060.
- **Acceptance:**
  - [ ] Caps cannot be exceeded by presets or imports.
  - [ ] The disclosure is shown before first use of the family.
  - [ ] No health claims appear in any string.
  - [ ] Speaker use is labelled, not blocked.
- **Test plan:** unit (cap enforcement), UI (first use disclosure), copy review for health claims.
- **Sources:** our design; the existing safety notes on the 40 Hz, 10 Hz and 6 Hz presets.
- **Baseline:** `[x]` corrected 2026-12-02: the presets exist with safety notes in `packages/core/src/audio/generators/` and `packages/core/src/audio/safety.ts`; the module this line used to name is retired.
- **Arabic and RTL:** The disclosure is translated with care and reviewed, and it avoids implying treatment in Arabic as well.

### AMB-106 Ducking for speech and announcements

- **Parent / sub-features:** child of AMB-023, children AMB-106.1 (duck bus), AMB-106.2 (restore), AMB-106.3 (priority)
- **What it does:** When the app speaks (tutor voice, timer announcements, read aloud), the mixer lowers by a fixed amount and restores afterwards, without touching the user's saved volumes.
- **Rules and edge cases:**
  - 1. Ducking lowers the mixer bus by 12 dB over 300 ms and restores over 400 ms after speech ends.
  - 2. Ducking never changes stored channel volumes; it is a temporary bus gain.
  - 3. Two overlapping speech sources keep the bus ducked until the last one ends.
  - 4. A user can disable ducking; the setting says speech may then be hard to hear.
  - 5. Ducking never applies to external music embeds, which the app cannot control, and the UI says so.
  - 6. If speech fails to start, the bus restores within 1 second.
- **Data:** `scenes.ducking boolean`, default true.
- **API and events:** client events `audio.duck.start`, `audio.duck.end`.
- **UI:** a toggle in sound settings with the explanation above.
- **Repo placement:** `apps/web/src/lib/audio-duck.ts` (new), integration in `apps/web/src/lib/speech.ts`.
- **Dependencies:** AMB-100, AMB-023.
- **Acceptance:**
  - [ ] Duck depth and ramp times match the spec.
  - [ ] Stored volumes never change.
  - [ ] Overlapping speech keeps the duck.
  - [ ] Failure restores quickly.
- **Test plan:** unit (bus gain over time), UI (speech with mixer running), manual script (two announcements in a row).
- **Sources:** our design.
- **Baseline:** `[~]` `apps/web/src/lib/speech.ts` exists; there is no ducking.
- **Arabic and RTL:** The toggle and explanation are translated; speech in Arabic ducks the same way.
