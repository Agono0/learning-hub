# 08.32 Ambient focus: soundscape layering and mixing

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/audio-boundary.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/audio-engine.ts`, `apps/web/src/lib/audio-graph.ts` and `packages/core/src/focus-soundscape.ts`. Everything below is our design unless a Sources line says otherwise. This file fills the AMB-200 id block, which was left open.

### AMB-200 Layers in one soundscape

- **Parent / sub-features:** child of AMB-100, children AMB-200.1 (layers), AMB-200.2 (order), AMB-200.3 (limits)
- **What it does:** Builds a soundscape from a few named layers, so a user can change one part, such as rain, without losing the rest.
- **Rules and edge cases:**
  - 1. A soundscape has at most four layers: a base bed, a texture, an accent, and a tonal layer.
  - 2. Each layer has its own gain and its own on off state, and the mix is the sum of the layers under the master ceiling (AMB-2400).
  - 3. Layer order in the graph is fixed, so a change to one layer never reorders the others.
  - 4. Removing a layer leaves the remaining layers at their own gains, with no automatic compensation that would make the mix jump.
  - 5. A layer whose file fails to load is skipped with a note, and the soundscape plays the rest.
  - 6. A layer loop is seamless: its end and start crossfade within the file, and a gap is a defect caught by the pack test (AMB-1902).
  - 7. A soundscape with no layers is not a valid soundscape and cannot be saved.
- **Data:** layer definitions with gain and state.
- **API and events:** none.
- **UI:** a layer list with per layer gain in the soundscape panel.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts`, `audio-engine.ts`.
- **Dependencies:** AMB-100, AMB-1902.
- **Acceptance:**
  - [ ] Four layer kinds, four layers maximum.
  - [ ] Fixed graph order.
  - [ ] Failed layer skipped with a note.
  - [ ] No empty soundscape saved.
- **Test plan:** audio (mix measurement with each layer), failure test (missing layer file).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/audio/layering/layers.ts` holds the four layer kinds and their fixed graph order, the mix as the sum of the layers under the ceiling, no automatic compensation when a layer is removed, a failed layer skipped with its name in a note, and the refusal to save an empty or oversized soundscape; `apps/web/src/lib/audio-graph.ts` still builds only a gain graph and the layer list panel is not built.
- **Arabic and RTL:** Layer names translated; the panel mirrors; gain values use locale digits.

### AMB-201 Mixing levels between layers

- **Parent / sub-features:** child of AMB-200, children AMB-201.1 (relative), AMB-201.2 (normalisation), AMB-201.3 (limits)
- **What it does:** Keeps the balance between layers predictable, so turning rain up does not make the whole soundscape louder than the ceiling allows.
- **Rules and edge cases:**
  - 1. Layer gains are relative to a fixed mix reference, not absolute volumes, and the sum passes through one master gain.
  - 2. A layer's range is minus 24 to 0 dB relative to the reference, and the default for each layer is set by the pack author.
  - 3. Raising one layer never raises another; the master gain is unchanged by layer changes.
  - 4. If the sum would exceed the ceiling, the master limiter acts first and the layer gains are not automatically reduced, so the user's choice is preserved.
  - 5. Two layers at full gain are allowed; the result is louder but still under the ceiling.
  - 6. The mix reference is a pack level value, so a quiet pack stays quiet relative to a loud one.
  - 7. Measured loudness of each layer is stored with the pack, so the defaults are informed rather than guessed.
- **Data:** layer gains, mix reference, measured layer loudness.
- **API and events:** none.
- **UI:** per layer gain with a stated range.
- **Repo placement:** `audio-graph.ts`.
- **Dependencies:** AMB-200, AMB-2400.
- **Acceptance:**
  - [ ] Relative gains with a stated range.
  - [ ] Master gain untouched by layer changes.
  - [ ] Limiter acts before any automatic reduction.
  - [ ] Measured loudness per layer stored.
- **Test plan:** audio (measure sum at extremes), unit (gain range enforcement).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/audio/layering/levels.ts` holds relative gains against the pack reference with one master gain after them, the minus 24 to 0 dB layer range, one layer raised without touching another, the limiter acting rather than layer gains being pulled down, two layers allowed at full gain, and measured loudness stored with the pack; the engine does not read these yet.
- **Arabic and RTL:** Gain labels translated; values use locale digits.

### AMB-202 Switching a layer during a session

- **Parent / sub-features:** child of AMB-200, children AMB-202.1 (ramp), AMB-202.2 (state), AMB-202.3 (limits)
- **What it does:** Lets a user add or remove a layer mid session without a click, a gap or a change to the rest of the mix.
- **Rules and edge cases:**
  - 1. Adding a layer fades it in over 800 ms; removing fades it out over 800 ms.
  - 2. A removal does not stop the layer's node immediately, so there is no truncation artefact.
  - 3. The rest of the mix is untouched during the change.
  - 4. The change is remembered for this session only, unless the user saves it as the soundscape default.
  - 5. A layer switched off and on again within 2 seconds continues from where it was rather than restarting.
  - 6. Layer switching never pauses the session timer and never counts as an interaction that resets scene dimming (AMB-3002 rule 3).
  - 7. No more than one layer change per second is processed, so a fast series of taps cannot stack fades.
- **Data:** per session layer state.
- **API and events:** none.
- **UI:** layer toggles with no click artefact.
- **Repo placement:** `audio-engine.ts`.
- **Dependencies:** AMB-200, AMB-2401.
- **Acceptance:**
  - [ ] 800 ms fades both ways.
  - [ ] No truncation on removal.
  - [ ] Quick re-enable continues rather than restarts.
  - [ ] One change per second.
- **Test plan:** audio (record a layer change and inspect for clicks), unit (rate limit).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/audio/layering/layer-switch.ts` holds the 800 ms fade both ways with no immediate node stop, the rest of the mix untouched, one change per second, a layer re-enabled within 2 seconds continuing from its position, the timer and dimming untouched, and the change kept for the session unless saved as the default; the toggles are not built.
- **Arabic and RTL:** Toggle labels translated; the list mirrors.

### AMB-203 Ducking for chimes and speech

- **Parent / sub-features:** child of AMB-200, children AMB-203.1 (duck), AMB-203.2 (depth), AMB-203.3 (limits)
- **What it does:** Lowers the soundscape briefly when a chime or a spoken prompt plays, so the prompt is heard without turning anything up.
- **Rules and edge cases:**
  - 1. A chime ducks the mix by 9 dB with a 100 ms attack and a 500 ms release.
  - 2. A spoken prompt ducks by 12 dB and holds until speech ends, plus 300 ms.
  - 3. Ducking never lowers a layer to silence, so the soundscape stays present.
  - 4. Two overlapping prompts duck once, to the deeper of the two, and release when both have finished.
  - 5. Ducking applies to the mix after layer gains, so the balance between layers is unchanged.
  - 6. Ducking never affects a recording the user made or a sound they play through another app.
  - 7. The duck depth and timing are in the audio graph, not in the UI, and the pack test measures them.
- **Data:** duck depth and timing constants.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `audio-graph.ts`, `audio-engine.ts`.
- **Dependencies:** AMB-200, AMB-1903.
- **Acceptance:**
  - [ ] 9 dB for chimes, 12 dB for speech.
  - [ ] Never silent.
  - [ ] Overlap takes the deeper duck.
  - [ ] Measured by the pack test.
- **Test plan:** audio (measure duck depth and release), unit (overlap handling).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/audio/layering/ducking.ts` holds the 9 dB chime duck with a 100 ms attack and 500 ms release, the 12 dB speech duck held until speech ends plus 300 ms, a floor so the mix never falls silent, two overlapping prompts ducking once to the deeper, recordings and other apps never ducked, and the measurement left to the pack test; the graph nodes are not built.
- **Arabic and RTL:** Not applicable; ducking carries no text.

### AMB-204 Layering across a session boundary

- **Parent / sub-features:** child of AMB-200, children AMB-204.1 (start), AMB-204.2 (break), AMB-204.3 (limits)
- **What it does:** Decides which layers keep playing through a break or a session end, so a soundscape does not stop and restart abruptly.
- **Rules and edge cases:**
  - 1. At a session start every layer fades in together over the standard start ramp (AMB-2401 rule 2).
  - 2. A break keeps the base bed at 6 dB lower and fades out the other layers, per the user's choice, with the default being base bed only.
  - 3. Resuming after a break restores the previous layer gains with an 800 ms fade.
  - 4. At session end the mix fades out over 1 second, and no layer continues after it.
  - 5. A session that ends because the app closed has no fade, and the next session starts clean rather than resuming a stuck layer.
  - 6. Layer state is not carried between sessions unless the soundscape default was saved.
  - 7. Break audio settings are per soundscape, and the break panel states which layers will play.
- **Data:** per soundscape break layer choice.
- **API and events:** none.
- **UI:** a break audio section in soundscape settings.
- **Repo placement:** `audio-engine.ts`, session state.
- **Dependencies:** AMB-200, AMB-2500.
- **Acceptance:**
  - [ ] Layers fade in at start.
  - [ ] Break keeps the base bed by default.
  - [ ] Resume restores with a fade.
  - [ ] App close leaves no stuck layer.
- **Test plan:** audio (record a session with a break), failure test (kill the app during a break).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/audio/layering/boundary.ts` holds every layer fading in at the start, the base bed six decibels lower on a break by default with the other layers faded out, the previous gains restored with an 800 ms fade on resume, a one second fade at the end with nothing continuing, no fade when the app closed and a clean next start, layer state carried only when the default was saved, and the break panel line; the session state wiring is not built.
- **Arabic and RTL:** The break section is translated; the panel mirrors.

### AMB-205 Layer presets the user makes

- **Parent / sub-features:** child of AMB-200, children AMB-205.1 (save), AMB-205.2 (apply), AMB-205.3 (limits)
- **What it does:** Lets a user save their own layer mix and reuse it, without needing a marketplace sound pack to get a mix they like.
- **Rules and edge cases:**
  - 1. A saved mix stores the layer set, each layer's gain and on off state, and nothing about the scene or the timer.
  - 2. Up to 10 saved mixes, and saving an 11th requires removing one first.
  - 3. Applying a saved mix fades from the current mix over 800 ms rather than switching instantly.
  - 4. Applying a mix that references a layer the current pack does not have skips that layer and names it once.
  - 5. A saved mix never changes the master ceiling or the volume profile.
  - 6. Saved mixes are per device and local, because layer files may not exist elsewhere.
  - 7. Deleting a mix asks once and says it cannot be recovered.
- **Data:** saved mixes per device.
- **API and events:** none.
- **UI:** a saved mixes list in the soundscape panel.
- **Repo placement:** soundscape panel, local store.
- **Dependencies:** AMB-200, AMB-202.
- **Acceptance:**
  - [ ] Stores layers, gains and states only.
  - [ ] 10 mix cap.
  - [ ] Fades when applying.
  - [ ] Missing layers skipped and named.
- **Test plan:** unit (cap and storage), audio (apply and measure the fade).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/audio/layering/presets.ts` holds a saved mix of layers, gains and states only, the ten mix cap with its stated refusal, an 800 ms fade on apply, a missing layer skipped and named once, no change to the ceiling or the volume profile, per device storage with no sync, and a delete that asks once and says it cannot be recovered; the saved mixes list is not built.
- **Arabic and RTL:** Mix names are user text and keep their direction; labels translated.

### AMB-206 What layering does not promise

- **Parent / sub-features:** child of AMB-200, children AMB-206.1 (no masking claim), AMB-206.2 (wording), AMB-206.3 (review)
- **What it does:** Keeps the app from claiming that layering masks noise, blocks distractions or improves concentration, since it cannot know what a user hears.
- **Rules and edge cases:**
  - 1. No copy claims a soundscape masks background noise or makes a room quieter.
  - 2. No copy claims layering improves concentration, sleep or relaxation.
  - 3. Descriptions describe what the sound is, in plain words, and nothing about its effect on a person.
  - 4. The help text says the app cannot hear the room and does not adapt to it.
  - 5. Wording is checked by the prohibited terms test used for the other statements in this folder.
  - 6. A pack submitted with a masking or benefit claim in its description is rejected at review with the sentence named.
  - 7. The app never measures or claims to measure a user's environment.
- **Data:** help text.
- **API and events:** none.
- **UI:** two sentences in the soundscape panel help.
- **Repo placement:** soundscape panel, strings file.
- **Dependencies:** AMB-200.
- **Acceptance:**
  - [ ] No masking or benefit claim.
  - [ ] Descriptions describe sound only.
  - [ ] Claims rejected at review.
  - [ ] No environment measurement.
- **Test plan:** copy review, unit (wording test), review (pack description check).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/audio/layering/layering-statement.ts` holds the prohibited claims list, the review that rejects a pack description naming one and returns the failing sentence, the plain description rule, and the sentence that the app cannot hear the room and does not adapt to it; the help text placement is not built.
- **Arabic and RTL:** The sentences are translated with the same restraint; no benefit is added in translation.
