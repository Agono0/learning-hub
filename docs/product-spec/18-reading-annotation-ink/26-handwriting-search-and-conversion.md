# 18.26 Handwriting search and conversion

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover finding, correcting and converting handwriting, shapes, math and text export. Ink basics are 18.1.

### HWR-001 Handwriting search
- **Parent / sub-features:** HWR-000 handwriting find. Children HWR-002 to HWR-008.
- **What it does:** Search finds recognized handwriting, with results marked as recognized text and linked to the stroke area.
- **Rules and edge cases:**
  1. Only recognized text is searchable; raw strokes are not.
  2. Results show the page and a thumbnail of the region.
  3. Recognition confidence below a limit hides the hit by default (limit is a proposal).
  4. A toggle shows low confidence hits.
  5. Results state recognized text may be wrong.
  6. Search works offline.
- **Data:** derived index.
- **API and events:** none.
- **UI:** a results list with thumbnails.
- **Repo placement:** `packages/core/src/reading/handwriting-search.ts` (new), tests `packages/core/tests/handwriting-search.test.ts` (new)
- **Dependencies:** ['TLR-001', 'QRY-006']
- **Acceptance:**
  - [ ] Recognized text only.
  - [ ] Thumbnails show.
  - [ ] Low confidence toggle.
  - [ ] Offline.
- **Test plan:** fixture test.
- **Sources:** `apps/web/src/ui/InkPad.tsx` (verified) has no recognition today.
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** Arabic handwriting recognition quality is unverified; the setting says so.

### HWR-002 Correct recognized text
- **Parent / sub-features:** HWR-001.
- **What it does:** A user can correct recognized text for search, without changing the ink.
- **Rules and edge cases:**
  1. Edit opens a small field under the thumbnail.
  2. Corrected text is used for search first.
  3. The original recognition is kept.
  4. Reset restores recognition.
  5. Corrections sync.
  6. Corrections never alter the strokes.
- **Data:** `ink_text_overrides`, migration `071` (placeholder).
- **API and events:** event `ink.text_corrected`.
- **UI:** a correct action.
- **Repo placement:** `packages/core/src/reading/ink-correct.ts` (new), tests `packages/core/tests/ink-correct.test.ts` (new)
- **Dependencies:** ['HWR-001']
- **Acceptance:**
  - [ ] Corrections win in search.
  - [ ] Original kept.
  - [ ] Strokes unchanged.
  - [ ] Syncs.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** the field takes the text's own direction.

### HWR-003 Convert ink to text block
- **Parent / sub-features:** HWR-001.
- **What it does:** A selection of ink can be turned into a typed text block, keeping the ink as an option.
- **Rules and edge cases:**
  1. Convert shows a preview.
  2. Original ink can be kept hidden or deleted.
  3. Undo restores it.
  4. The block is marked converted.
  5. Low confidence parts are highlighted for review.
  6. Conversion works on selections of up to 500 strokes (proposal).
- **Data:** object rows.
- **API and events:** event `ink.converted`.
- **UI:** a convert action.
- **Repo placement:** `packages/core/src/reading/ink-convert.ts` (new), tests `packages/core/tests/ink-convert.test.ts` (new)
- **Dependencies:** ['LYR-003', 'HWR-001']
- **Acceptance:**
  - [ ] Preview first.
  - [ ] Ink kept or deleted by choice.
  - [ ] Undo works.
  - [ ] Low confidence marked.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** converted Arabic text is right to left.

### HWR-004 Handwriting language settings
- **Parent / sub-features:** HWR-001.
- **What it does:** The user picks recognition languages, and the app says which ones work on device.
- **Rules and edge cases:**
  1. A list shows languages with an on device status.
  2. Unsupported languages say so.
  3. No handwriting leaves the device for recognition.
  4. Switching languages never alters old text.
  5. Two languages can be chosen for mixed text.
  6. The default follows the interface language.
- **Data:** prefs.
- **API and events:** none.
- **UI:** a language list.
- **Repo placement:** `packages/core/src/reading/ink-lang.ts` (new), tests `packages/core/tests/ink-lang.test.ts` (new)
- **Dependencies:** ['HWR-001', 'PRF-001']
- **Acceptance:**
  - [ ] Status per language.
  - [ ] No handwriting leaves device.
  - [ ] Old text unchanged.
  - [ ] Mixed allowed.
- **Test plan:** manual.
- **Sources:** platform recognition APIs (unverified, not fetched).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HWR-005 Shape and diagram snap
- **Parent / sub-features:** HWR-001.
- **What it does:** Drawn shapes can snap to clean lines, circles and arrows on request.
- **Rules and edge cases:**
  1. Snap happens on hold at stroke end, not always.
  2. Undo restores the raw stroke.
  3. Detected shape is shown before it snaps.
  4. Snap can be off in settings.
  5. Connectors stay attached to moved shapes.
  6. Detection runs on device.
- **Data:** object rows.
- **API and events:** event `ink.snapped`.
- **UI:** a snap indicator.
- **Repo placement:** `packages/core/src/reading/ink-snap.ts` (new), tests `packages/core/tests/ink-snap.test.ts` (new)
- **Dependencies:** ['SHE-001']
- **Acceptance:**
  - [ ] Hold to snap.
  - [ ] Undo restores.
  - [ ] Setting off works.
  - [ ] Device only.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HWR-006 Math handwriting to formula
- **Parent / sub-features:** HWR-001.
- **What it does:** Handwritten math converts to a formula with a preview and a correction step.
- **Rules and edge cases:**
  1. The preview shows rendered formula and the raw LaTeX like text.
  2. Corrections edit the text, not the strokes.
  3. Unrecognized symbols are marked.
  4. The formula has a spoken label (VCT-008).
  5. Quality is not promised; the UI says check the result.
  6. Works offline if the model runs on device (unverified).
- **Data:** object row.
- **API and events:** event `ink.math_converted`.
- **UI:** a preview card.
- **Repo placement:** `packages/core/src/reading/ink-math.ts` (new), tests `packages/core/tests/ink-math.test.ts` (new)
- **Dependencies:** ['TLR-001', 'VCT-008']
- **Acceptance:**
  - [ ] Preview and raw text.
  - [ ] Marked unknown symbols.
  - [ ] Spoken label.
  - [ ] Check notice shown.
- **Test plan:** fixture test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** Arabic math notation support is unverified and listed as open.

### HWR-007 Handwriting export as text
- **Parent / sub-features:** HWR-001.
- **What it does:** A page can be exported as text built from recognized handwriting, with a note about accuracy.
- **Rules and edge cases:**
  1. Export header states recognized text may contain errors.
  2. Corrections are used.
  3. Unrecognized regions appear as image references.
  4. Layout order is top to bottom then by direction.
  5. Export is Markdown.
  6. Done in the background above 100 pages.
- **Data:** none.
- **API and events:** `POST /api/ink/pages/:id/text`.
- **UI:** an export action.
- **Repo placement:** `packages/core/src/reading/ink-text-export.ts` (new), tests `packages/core/tests/ink-text-export.test.ts` (new)
- **Dependencies:** ['HWR-002', 'INX-001']
- **Acceptance:**
  - [ ] Header states accuracy.
  - [ ] Corrections used.
  - [ ] Unrecognized as images.
  - [ ] Markdown.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** line order is right to left within a line for Arabic.

### HWR-008 Recognition evidence and limits
- **Parent / sub-features:** HWR-001.
- **What it does:** The spec table lists what recognition features are verified, what is open, and a test set size.
- **Rules and edge cases:**
  1. Table lists feature, state and evidence.
  2. A test set of 200 handwriting samples is the target (proposal).
  3. Collected samples need consent and are local fixtures only.
  4. Accuracy numbers are reported only from real runs.
  5. Until run, state is unverified.
  6. The table is kept in the folder index.
- **Data:** markdown.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/reading/ink-evidence.ts` (new), tests `packages/core/tests/ink-evidence.test.ts` (new)
- **Dependencies:** ['HWR-001']
- **Acceptance:**
  - [ ] Table exists.
  - [ ] Consent for samples.
  - [ ] Real runs only.
  - [ ] Unverified default.
- **Test plan:** process.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
