# 08.43 Ambient focus: scene previews and trying before starting

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/audio-engine.ts`, `apps/web/src/components/.../SoundscapeBar.tsx` and `packages/core/src/focus-soundscape.ts`. Everything below is our design unless a Sources line says otherwise.

### AMB-4100 Hearing a scene before choosing it

- **Parent / sub-features:** child of AMB-1000, children AMB-4100.1 (preview), AMB-4100.2 (length), AMB-4100.3 (limits)
- **What it does:** Lets a user hear a short sample of a scene's sound without starting a session or affecting any record.
- **Rules and edge cases:**
  - 1. Every scene with sound has a preview of 10 seconds, played from the scene's own audio.
  - 2. A preview never starts a session, never writes a record and never counts toward any total (AMB-4000).
  - 3. Only one preview plays at a time, and starting a second stops the first.
  - 4. A preview fades in over 300 milliseconds and out over the same, respecting the fade rule (AMB-3902 rule 3).
  - 5. The preview respects the peak volume cap and the user's current volume.
  - 6. A scene whose sound needs a longer loop to be representative uses a 10 second excerpt chosen by the author at submission.
  - 7. A test asserts a preview writes no session record.
- **Data:** preview excerpt per scene.
- **API and events:** none.
- **UI:** a play control on scene details and in the picker.
- **Repo placement:** audio engine, scene catalog.
- **Dependencies:** AMB-1000.
- **Acceptance:**
  - [ ] 10 second preview per scene with sound.
  - [ ] No session, no record.
  - [ ] One at a time.
  - [ ] Fades and volume cap respected.
- **Test plan:** unit (no record on preview), manual audio check.
- **Sources:** our design.
- **Baseline:** `[ ]` no scene previews.
- **Arabic and RTL:** The play control mirrors; the excerpt itself is unchanged.

### AMB-4101 Seeing a scene before choosing it

- **Parent / sub-features:** child of AMB-4100, children AMB-4101.1 (still), AMB-4101.2 (motion), AMB-4101.3 (limits)
- **What it does:** Shows what a scene looks like before it is chosen, with a still frame by default and motion only on request.
- **Rules and edge cases:**
  - 1. Scene details show one still frame from the scene, at the block's own size.
  - 2. A motion preview of up to 5 seconds plays only when the user asks for it, never automatically.
  - 3. Motion previews are not shown at all while the visuals-off setting is on (AMB-3900).
  - 4. The still frame is stored with the pack, so it shows with no connection once installed.
  - 5. A scene with flashing content shows the flashing marker beside the still (AMB-3902 rule 2).
  - 6. The preview never plays sound; sound is the separate control (AMB-4100).
  - 7. A test asserts no motion preview starts without a user action.
- **Data:** still frame, optional motion excerpt.
- **API and events:** none.
- **UI:** a still frame and a play motion control.
- **Repo placement:** scene catalog.
- **Dependencies:** AMB-4100, AMB-3900.
- **Acceptance:**
  - [ ] Still frame by default.
  - [ ] Motion only on request, 5 seconds max.
  - [ ] No motion when visuals are off.
  - [ ] Flashing marker beside the still.
- **Test plan:** unit (no autoplay), visual check with visuals off.
- **Sources:** our design.
- **Baseline:** `[ ]` no scene stills.
- **Arabic and RTL:** The frame is not mirrored; controls mirror.

### AMB-4102 Trying a scene for one minute

- **Parent / sub-features:** child of AMB-4100, children AMB-4102.1 (trial), AMB-4102.2 (record), AMB-4102.3 (limits)
- **What it does:** Lets a user run a scene for a minute to see how it feels, without it becoming a session in their history.
- **Rules and edge cases:**
  - 1. A trial runs for 60 seconds with the scene's real sound and visuals, and ends on its own.
  - 2. A trial is not recorded and not counted in any total (AMB-4001 rule 5).
  - 3. A trial can be ended early and the end is not treated as a failed session.
  - 4. Starting a real session during a trial ends the trial and starts the session cleanly, with no overlap in sound.
  - 5. A trial is available before a scene is installed only when the pack is bundled; a marketplace scene is tried after install (MKT-3000).
  - 6. One trial per scene per visit to its details, so it is a check rather than a way to use the app unrecorded.
  - 7. A test asserts a trial produces no record and no total change.
- **Data:** trial state.
- **API and events:** none.
- **UI:** a one minute trial control on scene details.
- **Repo placement:** focus session, scene catalog.
- **Dependencies:** AMB-4101, AMB-4000.
- **Acceptance:**
  - [ ] 60 second trial, ends on its own.
  - [ ] Not recorded, not counted.
  - [ ] Ending early is neutral.
  - [ ] Real session starts cleanly during a trial.
- **Test plan:** integration (trial then session), unit (no record).
- **Sources:** our design.
- **Baseline:** `[ ]` no trial mode.
- **Arabic and RTL:** Labels translated; the trial screen mirrors.

### AMB-4103 Previews on a metered connection

- **Parent / sub-features:** child of AMB-4100, children AMB-4103.1 (data), AMB-4103.2 (behaviour), AMB-4103.3 (limits)
- **What it does:** Keeps previews from using data the user did not agree to spend, since a preview is not worth a download.
- **Rules and edge cases:**
  - 1. A preview uses only audio already on the device; it never downloads the pack to play a sample.
  - 2. A scene that is not installed shows the still frame and the size, with no sound preview.
  - 3. The play control for an uninstalled scene is absent rather than disabled with a download prompt.
  - 4. Once a pack is installed, previews work with no connection at all.
  - 5. No preview downloads artwork beyond the still frame that ships with the catalog entry.
  - 6. The catalog's still frames are small enough to load with the list, and a scene without one shows a plain placeholder.
  - 7. A test asserts no network request occurs when previewing an installed scene.
- **Data:** installed state, still frame size.
- **API and events:** none.
- **UI:** preview controls depend on installed state.
- **Repo placement:** scene catalog, pack loader.
- **Dependencies:** AMB-4100.
- **Acceptance:**
  - [ ] Previews use local audio only.
  - [ ] Uninstalled scenes have no play control.
  - [ ] Installed previews work offline.
  - [ ] No network request on preview.
- **Test plan:** unit (no request), manual check with a scene not installed.
- **Sources:** our design.
- **Baseline:** `[ ]` no metered rules for previews.
- **Arabic and RTL:** Placeholder and labels are translated.

### AMB-4104 What a preview is not

- **Parent / sub-features:** child of AMB-4100, children AMB-4104.1 (no promise), AMB-4104.2 (wording), AMB-4104.3 (limits)
- **What it does:** States that a preview is a sample and that the full scene may differ, so a user is not surprised.
- **Rules and edge cases:**
  - 1. The details page says a preview is a short sample of the scene, in one line.
  - 2. No copy says a preview is the full experience, a demo or a trial of the product.
  - 3. No copy promises the preview sounds the same on every device or speaker.
  - 4. A preview is never described as a guarantee of focus or calm.
  - 5. The line sits next to the preview control, not in a help page.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no string calls a preview a demo or a free trial.
- **Data:** statement text.
- **API and events:** none.
- **UI:** one line beside the preview control.
- **Repo placement:** strings, scene catalog.
- **Dependencies:** AMB-4100.
- **Acceptance:**
  - [ ] Sample stated in one line.
  - [ ] No demo or trial wording.
  - [ ] No device sound promise.
  - [ ] No focus or calm claim.
- **Test plan:** copy review, unit (string test).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The line is translated with the same limits.
