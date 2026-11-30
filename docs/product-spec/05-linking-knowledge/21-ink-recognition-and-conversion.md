# 05.21 Ink recognition and conversion

Turning handwriting and drawn shapes into text and clean shapes on a canvas or page: modes, languages, confidence, correction and privacy. KNW-050 owns the whiteboard and ink base. This file owns recognition and conversion rules. Recognition runs on the device; no cloud service is used.

Research: `../research/notability-inventory-01-ink-audio-math.md` (handwriting conversion), `../research/onenote-inventory-01-ink-audio-search-ocr.md` (ink to text, search in ink), `../research/audit-learning-ink.md` (ink in learning flows). Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- The canvas can store strokes as drawings. No recognition, no shape cleanup and no text search over ink exists.

### KNW-350 [ ] Convert handwriting to text

- **Parent / sub-features:** parent KNW-350. Children .1 select, .2 convert, .3 undo.
- **What it does:** Selected handwriting becomes typed text in place.
- **Rules and edge cases:**
  1. A person draws a lasso around strokes and picks Convert to text.
  2. The result is a text node at the position of the strokes with the font size matched to the stroke height, within 10 to 48 px.
  3. The original strokes are hidden and kept for 10 minutes so undo returns them.
  4. Convert is on device; if the recognizer is not ready, the action says it is loading.
  5. A selection with no recognizable text shows a short message and changes nothing.
  6. Mixed lines are converted line by line, keeping line breaks.
  7. Converted text can be edited as normal text at once.
  8. A selection over 500 strokes is converted in chunks with progress.
- **Data:** none new; strokes stay in the canvas document.
- **API and events:** client side.
- **UI:** a lasso and a convert action.
- **Repo placement:** `apps/web/src/lib/ink/convert.ts` (new).
- **Dependencies:** KNW-050.
- **Acceptance:**
  - [ ] Undo restores strokes.
  - [ ] Failure changes nothing.
  - [ ] Chunks show progress.
- **Test plan:** fixture strokes; undo test; chunk test.
- **Sources:** `../research/onenote-inventory-01-ink-audio-search-ocr.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** The recognizer language set includes Arabic with right to left line order.

### KNW-351 [ ] Recognition languages

- **Parent / sub-features:** parent KNW-350. Children .1 set, .2 auto, .3 mixed.
- **What it does:** A person picks the languages the recognizer should expect.
- **Rules and edge cases:**
  1. The language list has English and Arabic at first, each marked ready or download needed with a size.
  2. A model download is optional, shows its size and can be cancelled.
  3. The person can pick up to 2 languages at a time.
  4. Auto detect chooses between the picked languages per line and shows the chosen one.
  5. A mixed line of Arabic and Latin is converted with each run in its own direction and the line direction follows the first strong character.
  6. Digits convert as Western digits unless the digit setting asks for Arabic Indic.
  7. The setting is stored per device.
  8. A language not downloaded is never used silently.
- **Data:** `user_settings.ink_languages` per device. New migration, number assigned at implementation.
- **API and events:** none.
- **UI:** a language picker with download states.
- **Repo placement:** `apps/web/src/components/settings/InkLanguages.tsx` (new).
- **Dependencies:** KNW-350.
- **Acceptance:**
  - [ ] Max 2 languages.
  - [ ] Digits follow the setting.
  - [ ] No silent use of undownloaded models.
- **Test plan:** language choice test; digit test.
- **Sources:** `../research/onenote-inventory-01-ink-audio-search-ocr.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Arabic recognition handles joined letters and diacritic marks; the list shows names in their own script.

### KNW-352 [ ] Confidence and correction

- **Parent / sub-features:** parent KNW-350. Children .1 score, .2 alternates, .3 review.
- **What it does:** Low confidence words are marked and offer alternatives.
- **Rules and edge cases:**
  1. Each word has a confidence score from 0 to 1 returned by the recognizer.
  2. Words under 0.6 are underlined with a dotted line and a word label to assistive technology, never color alone.
  3. Tapping a marked word shows up to 3 alternates and a keep as ink action.
  4. Choosing an alternate replaces the word and removes the mark.
  5. Keep as ink restores the strokes for that word as a small ink node inline.
  6. A review mode steps through marked words with next and previous.
  7. The threshold can be set between 0.3 and 0.9 in settings.
  8. Scores are not stored after conversion.
- **Data:** none.
- **API and events:** none.
- **UI:** dotted marks and a popup.
- **Repo placement:** `apps/web/src/components/ink/Review.tsx` (new).
- **Dependencies:** KNW-350, KNW-351.
- **Acceptance:**
  - [ ] Marks are not color only.
  - [ ] Keep as ink works.
  - [ ] Threshold is bounded.
- **Test plan:** threshold test; alternate test.
- **Sources:** `../research/onenote-inventory-01-ink-audio-search-ocr.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Alternates list in reading order; marks do not break joined letters.

### KNW-353 [ ] Shape cleanup

- **Parent / sub-features:** parent KNW-350. Children .1 shapes, .2 hold, .3 connectors.
- **What it does:** Drawn shapes snap to clean shapes.
- **Rules and edge cases:**
  1. Recognized shapes are rectangle, rounded rectangle, ellipse, triangle, diamond, line and arrow.
  2. Holding the pen still for 500 ms at the end of a stroke converts it, when hold to snap is on, which is the default.
  3. A shape is accepted only if the match score is at least 0.8, else the stroke stays as ink.
  4. The clean shape keeps position, size and rotation, and the stroke color and width.
  5. An arrow whose ends are near two nodes connects to them as an edge and moves with them.
  6. Undo restores the stroke.
  7. Hold to snap can be turned off.
  8. Shape cleanup works without hold by selecting strokes and choosing Clean up.
- **Data:** none.
- **API and events:** none.
- **UI:** a hold indicator and a clean up action.
- **Repo placement:** `apps/web/src/lib/ink/shapes.ts` (new).
- **Dependencies:** KNW-350.
- **Acceptance:**
  - [ ] Hold is 500 ms.
  - [ ] Match score is 0.8.
  - [ ] Arrows connect to nodes.
- **Test plan:** shape fixtures; hold timing test.
- **Sources:** `../research/onenote-inventory-01-ink-audio-search-ocr.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Arrow direction is shown by the head, never by text direction.

### KNW-354 [ ] Search inside ink

- **Parent / sub-features:** parent KNW-350. Children .1 index, .2 hit, .3 privacy.
- **What it does:** Handwriting becomes searchable without converting it.
- **Rules and edge cases:**
  1. A background job recognizes ink in idle time and stores recognized text as a hidden index per node.
  2. Search shows the page and highlights the strokes of the hit.
  3. The index is local to the device and not synced unless the person turns on sync of ink text.
  4. Turning off the index deletes the stored text.
  5. The index skips locked vault pages.
  6. The job runs at most on battery above 30 percent and pauses on low power mode.
  7. The index shows progress in the settings as a count of nodes indexed.
  8. Search over ink is marked by a pen glyph in results.
- **Data:** local index store `ink_text`; optional sync. New migration, number assigned at implementation.
- **API and events:** client side; `GET /api/search` merges synced text.
- **UI:** a pen glyph and a settings count.
- **Repo placement:** `apps/web/src/lib/ink/index.ts` (new).
- **Dependencies:** KNW-350, PGS-120.
- **Acceptance:**
  - [ ] Vault pages are skipped.
  - [ ] Disabling deletes the text.
  - [ ] Battery rules apply.
- **Test plan:** index test; vault test; power test.
- **Sources:** `../research/onenote-inventory-01-ink-audio-search-ocr.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Indexed Arabic text is normalized as in search.

### KNW-355 [ ] Handwriting to math and diagrams

- **Parent / sub-features:** parent KNW-350. Children .1 math, .2 diagram, .3 limits.
- **What it does:** Selected strokes can become a formula or a simple diagram.
- **Rules and edge cases:**
  1. Convert to math produces a formula block in the formula syntax of lane 02 and shows the source before accepting.
  2. A formula that fails to parse stays as ink and shows the parse error.
  3. Convert to diagram turns boxes and arrows into nodes and edges when at least 2 shapes and 1 arrow exist.
  4. Text inside shapes is recognized and becomes the node label.
  5. The result is a preview with accept and cancel, never applied silently.
  6. Limits are 200 strokes per conversion.
  7. Recognition stays on device.
  8. Accepted results are one undo step.
- **Data:** none.
- **API and events:** client side.
- **UI:** a preview dialog.
- **Repo placement:** `apps/web/src/lib/ink/math-diagram.ts` (new).
- **Dependencies:** KNW-350, KNW-353.
- **Acceptance:**
  - [ ] Preview is always shown.
  - [ ] Parse errors keep ink.
  - [ ] Max 200 strokes.
- **Test plan:** formula fixtures; diagram fixtures.
- **Sources:** `../research/onenote-inventory-01-ink-audio-search-ocr.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Math stays left to right inside RTL text and is isolated.

### KNW-356 [ ] Palm rejection and stylus settings

- **Parent / sub-features:** parent KNW-350. Children .1 palm, .2 pressure, .3 eraser.
- **What it does:** Settings keep drawing precise on touch and pen devices.
- **Rules and edge cases:**
  1. Palm rejection ignores touch contacts above 10 mm while a stylus is near.
  2. The setting has three modes: pen only, pen and finger, and finger only.
  3. Pressure maps stroke width between 1 and 8 px with a curve choice of light, normal and heavy.
  4. The stylus eraser end or button erases whole strokes by default, with a partial erase option.
  5. A double tap on the stylus switches between pen and eraser when the device reports it.
  6. Pen settings are stored per device.
  7. A pen preview shows the stroke width live.
  8. Finger drawing is off by default on tablets with a stylus.
- **Data:** `user_settings.pen_*` per device.
- **API and events:** none.
- **UI:** a pen settings panel.
- **Repo placement:** `apps/web/src/components/settings/PenSettings.tsx` (new).
- **Dependencies:** KNW-350.
- **Acceptance:**
  - [ ] Palm rejection modes work.
  - [ ] Default is pen only with a stylus.
  - [ ] Settings are per device.
- **Test plan:** pointer event simulation test.
- **Sources:** `../research/onenote-inventory-01-ink-audio-search-ocr.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Left handed mode mirrors the toolbar side.
