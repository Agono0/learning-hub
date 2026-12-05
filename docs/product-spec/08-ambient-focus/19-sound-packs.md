# 08.19 Ambient focus: sound packs and audio licensing

**Status:** reachable - `apps/web/src/components/ambient/SceneAudioControl.tsx` exists and the import graph reaches it; `packages/core/tests/audio-mixer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `packages/core/src/focus-soundscape.ts`, `apps/web/src/lib/audio-engine.ts`, `apps/web/src/lib/audio-graph.ts` and `apps/web/src/components/ambient/SceneAudioControl.tsx`. Everything below is our design unless a Sources line says otherwise. All audio described here is either generated in the app or bundled under a free licence; no paid sample library and no streaming service is assumed.

### AMB-1900 What a sound pack is

- **Parent / sub-features:** child of AMB-100, children AMB-1900.1 (contents), AMB-1900.2 (formats), AMB-1900.3 (size)
- **What it does:** A sound pack is a small bundle of loopable audio layers with a manifest, played through the existing audio graph, and it never contains music the app cannot licence.
- **Rules and edge cases:**
  - 1. A pack holds 1 to 4 loopable layers (for example rain, distant thunder, room tone) plus optional one shot accents.
  - 2. Layers are OGG or MP3, mono where possible, 44.1 kHz, and loop seamlessly with no click at the seam.
  - 3. A pack is capped at 8 MB total; a layer is capped at 3 minutes of audio and loops.
  - 4. Each layer declares a default gain and a loop point in samples, so looping is sample accurate.
  - 5. Packs are generated in the app (noise and filters) or bundled files under a free licence (AMB-1905).
  - 6. A pack never contains voice, spoken content or anything that needs attribution on screen beyond the credit line.
  - 7. A pack plays through `audio-graph.ts`, so crossfades and ducking work the same as for existing soundscapes.
- **Data:** `SoundPack` manifest with layers, gains and loop points.
- **API and events:** none.
- **UI:** pack cards with a play preview and a layer count.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` (extended), `apps/web/src/lib/audio-graph.ts` (loop support).
- **Dependencies:** AMB-100, AMB-1003.
- **Acceptance:**
  - [ ] Loop seams are click free.
  - [ ] Size and layer caps enforced.
  - [ ] No unlicensed audio path exists.
  - [ ] Plays through the existing graph.
- **Test plan:** audio (loop seam analysis), unit (manifest validation), manual script (crossfade between two packs).
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/focus-soundscape.ts` and `audio-graph.ts` exist for graph based playback; a pack model with layers and loop points is not confirmed.
- **Arabic and RTL:** Pack names and descriptions are translated; the credit line keeps author names in their own direction.

### AMB-1901 Generated soundscapes

- **Parent / sub-features:** child of AMB-1900, children AMB-1901.1 (generation), AMB-1901.2 (parameters), AMB-1901.3 (cost)
- **What it does:** Some soundscapes are generated from noise and filters in the browser, so they need no files, no licence and no network.
- **Rules and edge cases:**
  - 1. Generators: white, pink and brown noise, filtered rain, and a slow amplitude drift for wind.
  - 2. Parameters exposed: brightness (filter cutoff), density (rain) and drift speed (wind), each with three steps.
  - 3. Generation runs in one audio worklet or one node chain per session, never one node per frame.
  - 4. CPU cost is bounded: a generated soundscape must not exceed 3 percent of one core on the reference device.
  - 5. A generated soundscape stops cleanly with a 1 second fade and frees its nodes.
  - 6. Generation is deterministic from the parameters, so the same settings sound the same on every device.
  - 7. No generator uses a recorded sample, so nothing needs attribution.
- **Data:** generator id and parameters.
- **API and events:** none.
- **UI:** three parameter pickers with a live preview.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` (extended), `audio-graph.ts`.
- **Dependencies:** AMB-1900.
- **Acceptance:**
  - [ ] Deterministic output for the same parameters.
  - [ ] CPU under the budget.
  - [ ] Nodes freed on stop.
  - [ ] No samples used.
- **Test plan:** performance (CPU measurement), audio (parameter sweeps), unit (determinism).
- **Sources:** our design.
- **Baseline:** `[x]` `apps/web/src/lib/audio-engine.ts` builds an audio graph in the browser; named generators are not confirmed.
- **Arabic and RTL:** Parameters are labelled in the locale language; values use locale digits.

### AMB-1902 Mixing layers

- **Parent / sub-features:** child of AMB-1900, children AMB-1902.1 (mixer), AMB-1902.2 (levels), AMB-1902.3 (limits)
- **What it does:** A user can mix the layers of a pack with individual gains, and the mix is saved with the scene.
- **Rules and edge cases:**
  - 1. Each layer has a gain slider from silent to 100 percent in 5 percent steps, plus a mute.
  - 2. The mix is normalised so the sum never clips; the app applies a headroom of 3 dB before the master gain.
  - 3. At most 4 layers play at once; a fifth is refused with the limit named.
  - 4. The master volume is separate from the layer gains and is the only control the system volume interacts with.
  - 5. A mix with every layer muted is allowed and is silence, not an error.
  - 6. The mix is saved per scene and per session, and changing it mid session applies within 200 ms without a gap.
  - 7. The mixer shows a small level meter per layer so a user can see a muted or broken layer.
- **Data:** per layer gain and mute.
- **API and events:** none.
- **UI:** a mixer panel with four sliders and meters.
- **Repo placement:** `apps/web/src/components/ambient/SceneAudioControl.tsx` (extended), audio graph gains.
- **Dependencies:** AMB-1901, AMB-1200.
- **Acceptance:**
  - [ ] Headroom prevents clipping.
  - [ ] Four layer cap.
  - [ ] Changes apply within 200 ms.
  - [ ] All muted is silence, not an error.
- **Test plan:** audio (clipping check at full mix), UI (mixer), unit (normalisation math).
- **Sources:** our design.
- **Baseline:** `[x]` corrected 2026-12-02: `SoundscapeBar.tsx` does not exist in this repo and never did. Playback controls are `apps/web/src/components/ambient/SceneAudioControl.tsx` at `apps/web/src/components/ambient/SceneScreen.tsx:226`, and per layer mixing exists in `packages/core/src/audio/mixer.ts` and the four named layers of the soundscape model.
- **Arabic and RTL:** Sliders mirror their direction while keeping the same values; meters grow from the start edge.

### AMB-1903 Chimes and one shot sounds

- **Parent / sub-features:** child of AMB-1900, children AMB-1903.1 (chimes), AMB-1903.2 (accents), AMB-1903.3 (limits)
- **What it does:** Session chimes and optional pack accents are short one shots that duck the soundscape and never overlap into a mess.
- **Rules and edge cases:**
  - 1. Chimes are generated tones (sine or triangle with a short envelope), under 300 ms, and never sampled.
  - 2. Each chime has a distinct pitch and rhythm so they are distinguishable without looking (AMB-1502).
  - 3. A chime ducks the soundscape by 6 dB for its duration plus 100 ms, then restores.
  - 4. Two chimes never overlap; a second one waits up to 1 second, then is dropped.
  - 5. Pack accents are one shots triggered by the user only, never automatically.
  - 6. Chime volume is separate from the soundscape (AMB-1506).
  - 7. Chimes work with no pack playing, which is the silent session case.
- **Data:** chime set selection, accent list.
- **API and events:** none.
- **UI:** a chime picker with a test button.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` (extended).
- **Dependencies:** AMB-1902, AMB-1502.
- **Acceptance:**
  - [ ] Distinct chimes.
  - [ ] Ducking works and restores.
  - [ ] No overlap.
  - [ ] Chimes work with silence.
- **Test plan:** audio (ducking measurement, overlap), manual script (test each chime).
- **Sources:** our design.
- **Baseline:** `[ ]` no chime generation.
- **Arabic and RTL:** Chime names are translated; there is no text on the audio path.

### AMB-1904 Importing a sound pack

- **Parent / sub-features:** child of AMB-1900, children AMB-1904.1 (import), AMB-1904.2 (validation), AMB-1904.3 (storage)
- **What it does:** A user can import a sound pack from a local file or a shared pack file, with validation and a licence field that must be filled.
- **Rules and edge cases:**
  - 1. A pack file is a zip containing the manifest and the audio files, under 8 MB, or a manifest referencing local files the user picks.
  - 2. Validation checks format, sample rate, size, loop point validity and that the licence field is present and non empty.
  - 3. An imported pack is marked "imported" and shows its licence and author on the pack card.
  - 4. A pack with no licence field is refused with the reason, because the app must be able to state its terms.
  - 5. Imported packs are stored locally and never uploaded.
  - 6. A pack that fails to decode one layer is refused entirely rather than playing a partial mix.
  - 7. Import is available offline.
- **Data:** imported pack record with licence and source.
- **API and events:** events `soundpack.imported`.
- **UI:** an import action with a validation report.
- **Repo placement:** sound pack module, local storage.
- **Dependencies:** AMB-1900, AMB-1905.
- **Acceptance:**
  - [ ] Licence required.
  - [ ] Partial decode refused.
  - [ ] Local only storage.
  - [ ] Works offline.
- **Test plan:** unit (validation fixtures), manual script (import a pack with a missing licence and one with a corrupt layer).
- **Sources:** our design.
- **Baseline:** `[ ]` no pack import.
- **Arabic and RTL:** Licence text keeps its own direction; the report is translated.

### AMB-1905 Licensing and credit for bundled audio

- **Parent / sub-features:** child of AMB-1904, children AMB-1905.1 (licences), AMB-1905.2 (credit), AMB-1905.3 (audit)
- **What it does:** Every bundled sound is either generated in the app or covered by a free licence recorded in the repo, with credit shown where the licence requires it.
- **Rules and edge cases:**
  - 1. Allowed licences: public domain, CC0, CC BY, and CC BY-SA, each recorded per file with the source URL and the licence name.
  - 2. A file whose licence cannot be established is not bundled, without exception.
  - 3. CC BY and CC BY-SA require credit, shown in the sound credits screen and in the pack card.
  - 4. Credit text is stored per file, so a licence change is one edit in one place.
  - 5. The repo has a credits file that lists every bundled audio file with its licence and source, checked by a test.
  - 6. No paid library, subscription or streaming service is used for any bundled audio.
  - 7. A pack removed from the app keeps its credit entry, because users may still have it imported.
- **Data:** credits file with per file licence and source.
- **API and events:** none.
- **UI:** a sound credits screen reachable from audio settings.
- **Repo placement:** repo credits file, audio settings screen.
- **Dependencies:** AMB-1904.
- **Acceptance:**
  - [ ] Every bundled file has a recorded licence.
  - [ ] A test fails if a file is unlisted.
  - [ ] Credit shown where required.
  - [ ] No paid audio source.
- **Test plan:** unit (credits completeness test), manual script (open the credits screen).
- **Sources:** our design.
- **Baseline:** `[ ]` no credits record.
- **Arabic and RTL:** Credits keep author names and licence names in their original form; the screen is translated.

### AMB-1906 Removing a pack and cleaning up

- **Parent / sub-features:** child of AMB-1904, children AMB-1906.1 (remove), AMB-1906.2 (scenes), AMB-1906.3 (space)
- **What it does:** Removing a sound pack frees its storage, updates any scene that used it and never breaks a scene or a room.
- **Rules and edge cases:**
  - 1. Removing a pack shows which scenes use it and what they will fall back to (the theme gradient or silence).
  - 2. A scene that used the pack switches to silence with a notice the next time it is applied, never to a different pack.
  - 3. A running session using the pack crossfades to silence over 1 second and shows a small notice.
  - 4. Removal frees the audio files from local storage and keeps the pack's metadata for the credits record.
  - 5. A pack in use in a study room by the host cannot be removed until the room ends or audio ownership passes.
  - 6. Removal is undoable for 10 seconds by re-importing from the local cache if it is still present.
  - 7. Removal never deletes session records or stats.
- **Data:** pack storage reference counts.
- **API and events:** events `soundpack.removed`.
- **UI:** a removal dialog listing affected scenes.
- **Repo placement:** sound pack module, local storage.
- **Dependencies:** AMB-1904, AMB-1204.
- **Acceptance:**
  - [ ] Affected scenes listed before removal.
  - [ ] Silence fallback, never a substitute pack.
  - [ ] Room host blocked while in use.
  - [ ] 10 second undo.
- **Test plan:** UI (remove with scenes using it), manual script (remove during a session), unit (reference counting).
- **Sources:** our design.
- **Baseline:** `[ ]` no pack lifecycle.
- **Arabic and RTL:** Dialog text is translated and mirrors; pack names keep their own direction.
