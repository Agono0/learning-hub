# 13.193 Audio waveform display (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: WVN-001, WVN-002, WVN-003, WVN-004, WVN-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the WVN block: the waveform rendering on audio recordings and voice memos, its scrubbing interaction, performance and accessibility alternatives. Recording itself lives in the AUR block; this file covers the waveform surface. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### WVN-001 Waveform rendering contract

- **Parent / sub-features:** Parent surface: Settings -> Audio -> Waveforms.
- **What it does:** audio recordings render a waveform overview; the rendering is approximate by design and states so.
- **Rules and edge cases:**
  1. The waveform renders amplitude over time at a fixed resolution budget per duration bucket, documented.
  2. The rendering states in help that it is a visual aid, not a precise meter.
  3. Waveforms render identically in both locales; time axis follows reading direction (RTL rules), tested.
  4. The waveform colors come from the theme tokens and meet contrast minimums (ACC rules), tested.
  5. Recordings too short to render meaningfully show a flat line with a note, tested.
- **Data:** Computed amplitude buckets (cache).
- **API and events:** Local persistence.
- **UI:** Waveform view.
- **Repo placement:** Recording surfaces; voice memos.
- **Dependencies:** ACC-001, AUR-001, RTL-001.
- **Acceptance:**
  - [ ] Rendering (UI test).
  - [ ] Short-recording case (UI test).
- **Test plan:** UI.
- **Sources:** Our design; platform audio knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Time axis mirrors under Arabic locale; labels localize.

### WVN-002 Scrubbing interaction

- **Parent / sub-features:** Parent surface: Settings -> Audio -> Waveforms.
- **What it does:** dragging on the waveform seeks playback; the playhead and time readout track the drag precisely.
- **Rules and edge cases:**
  1. Drag anywhere on the waveform to seek; the playhead follows the finger without a jump on touch-down, tested.
  2. A time readout shows the position during the drag in the locale's time format, tested.
  3. Scrubbing works while paused or playing; playback resumes from the drop point, documented.
  4. Keyboard seeking follows the media keyboard contract (KBD rules) with documented step sizes.
  5. The interaction avoids accidental seeks from vertical scrolling, tested.
- **Data:** None.
- **API and events:** Local persistence.
- **UI:** Scrub control.
- **Repo placement:** Recording surfaces; voice memos.
- **Dependencies:** KBD-001, WVN-001.
- **Acceptance:**
  - [ ] Seek behavior (UI tests).
  - [ ] Scroll disambiguation (UI test).
- **Test plan:** UI.
- **Sources:** Our design; platform knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Time readout localizes; drag direction natural in RTL.

### WVN-003 Waveform computation and performance

- **Parent / sub-features:** Parent surface: Settings -> Audio -> Waveforms.
- **What it does:** waveform data computes once per recording and caches; long recordings compute in the background with a progressive render.
- **Rules and edge cases:**
  1. Computation runs once per recording and caches beside the media, documented.
  2. Long recordings show a progressive waveform that fills in; playback and scrubbing work during computation, tested.
  3. The cache clears with media deletion and data-clearing rules (RCL), enforced.
  4. Computation pauses under low-power rules and resumes after, documented.
  5. The budget: waveform ready within a documented time per hour of audio on the reference device.
- **Data:** Amplitude bucket cache.
- **API and events:** Local persistence.
- **UI:** Progressive render.
- **Repo placement:** Recording surfaces.
- **Dependencies:** LMP-001, RCL-002, WVN-001.
- **Acceptance:**
  - [ ] Progressive behavior (UI test).
  - [ ] Cache lifecycle (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design; platform audio knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** No locale-specific behavior.

### WVN-004 Accessibility alternative to the waveform

- **Parent / sub-features:** Parent surface: Settings -> Audio -> Waveforms.
- **What it does:** the waveform's information has a non-visual equivalent: a time ruler with announced positions and chapter marks where present.
- **Rules and edge cases:**
  1. Assistive tech announces position as time while scrubbing, never percentages alone, tested.
  2. The time ruler lists elapsed and remaining time in text alongside the waveform, tested.
  3. Where recordings carry chapter marks (AUR rules), the marks expose as a navigable list, tested.
  4. Amplitude shape itself is decorative for accessibility purposes; nothing essential lives only in the shape, documented.
  5. The behaviors list in the accessibility help article.
- **Data:** None.
- **API and events:** Local persistence.
- **UI:** Time ruler; chapter list.
- **Repo placement:** Recording surfaces.
- **Dependencies:** ACC-002, AUR-001, WVN-001.
- **Acceptance:**
  - [ ] Announcements (manual scripted pass).
  - [ ] Chapter list (UI test).
- **Test plan:** Manual; UI.
- **Sources:** WCAG knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Announcements and ruler labels localize.

### WVN-005 Waveforms in lists and shares

- **Parent / sub-features:** Parent surface: Settings -> Audio -> Waveforms.
- **What it does:** audio rows in lists render a mini waveform for recognition; exported audio never embeds the waveform image.
- **Rules and edge cases:**
  1. List rows render a compact waveform strip beside the duration; strips reuse the cached buckets (WVN-003), tested.
  2. Mini waveforms are decorative and hidden from assistive tech, which gets the duration instead (WVN-004), tested.
  3. Sharing or exporting the audio sends the audio file only; waveform images never attach, enforced.
  4. List strips degrade to a plain duration label when the cache is not ready, tested.
  5. The behaviors list in the audio help article.
- **Data:** Cache reuse.
- **API and events:** Local persistence.
- **UI:** List strips.
- **Repo placement:** Library lists; shares.
- **Dependencies:** SHS-001, WVN-001, WVN-003, WVN-004.
- **Acceptance:**
  - [ ] Strip rendering (UI test).
  - [ ] Export exclusion (code review check).
- **Test plan:** UI; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Duration labels localize.
