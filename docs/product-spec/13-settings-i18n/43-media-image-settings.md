# 13.43 Media and image settings (detailed entries)

**Status:** reachable - `packages/core/src/media.ts` exists and the import graph reaches it; `packages/core/tests/media.test.ts` imports it; not driven in a browser.

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: MED-001, MED-002, MED-003, MED-004, MED-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### MED-001 Upload compression

- **Parent / sub-features:** DGN-003.
- **What it does:** the user picks how images compress on upload: balanced (default), original quality, or maximum savings.
- **Rules and edge cases:**
  1. The screen shows what each mode does to file size and quality in plain words.
  2. Original-quality mode warns about storage use with the BAK-005 link.
  3. Compression never applies to images already inside exam papers exported for print (ARE-246 needs full fidelity).
  4. The choice applies to new uploads only; existing media stays as stored.
- **Data:** Compression preference per device.
- **API and events:** Media pipeline.
- **UI:** Compression picker.
- **Repo placement:** Media pipeline; settings.
- **Dependencies:** ARE-246, BAK-005, DGN-003.
- **Acceptance:**
  - [ ] A fixture image uploads at each mode with expected size ordering (unit test).
- **Test plan:** Unit; manual.
- **Sources:** Repo code (media module verified to exist).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### MED-002 Alt text requirement

- **Parent / sub-features:** ACC-003.
- **What it does:** the user sets whether image fields require alt text before save: off, remind (default), or require.
- **Rules and edge cases:**
  1. Remind shows a dismissible nudge per image; require blocks save with the field named.
  2. Alt text renders for screen readers in the image's content direction (ARB-003).
  3. The rule applies to cards, notes and exam questions alike.
  4. Existing images without alt text list in a fix-up view under ADV-005 tools.
- **Data:** Alt text fields on media rows.
- **API and events:** Media pipeline; editor layer.
- **UI:** Alt text setting; fix-up view.
- **Repo placement:** Media pipeline; settings.
- **Dependencies:** ACC-003, ADV-005, ARB-003, MED-001.
- **Acceptance:**
  - [ ] Require mode blocks a save without alt text (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Alt text direction is the Arabic-specific rule.

### MED-003 Media viewer behavior

- **Parent / sub-features:** MED-001.
- **What it does:** the user tunes the media viewer: tap to zoom (default) versus pinch only, and whether the viewer opens fullscreen.
- **Rules and edge cases:**
  1. Double-tap zoom is toggleable to avoid accidental zooms while grading.
  2. Fullscreen default is on for images, off for audio.
  3. Viewer chrome (captions, alt text button) follows ACC-022 contrast.
  4. The settings are per device.
- **Data:** Viewer preferences.
- **API and events:** Local store.
- **UI:** Viewer settings.
- **Repo placement:** Media pipeline; settings.
- **Dependencies:** ACC-022, MED-001.
- **Acceptance:**
  - [ ] Double-tap disabled produces no zoom on double-tap (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Viewer controls mirror in RTL (LAN-002).

### MED-004 Media provenance on import

- **Parent / sub-features:** ARC-003.
- **What it does:** imported media keeps its source note (which archive, which deck) so the user can trace and clean it later.
- **Rules and edge cases:**
  1. The media list groups by source with counts and sizes.
  2. Deleting by source asks once and lists what goes (ARE-093 rules).
  3. Media referenced by several items deletes only when the last reference goes.
  4. The storage screen (BAK-005) links this view.
- **Data:** Media rows with source fields.
- **API and events:** Media pipeline.
- **UI:** Media by source view.
- **Repo placement:** Media pipeline; settings.
- **Dependencies:** ARC-003, ARE-093, BAK-005, MED-001.
- **Acceptance:**
  - [ ] Shared media survives deletion of one referencing item (unit test).
- **Test plan:** Unit; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Source names render bidi-safe.

### MED-005 Camera and scan quality

- **Parent / sub-features:** MED-001.
- **What it does:** capturing documents or whiteboards offers quality choices sized for OCR and print, with edge detection on by default.
- **Rules and edge cases:**
  1. Quality choices: document (default, high contrast), photo, whiteboard (glare reduction, `proposal`).
  2. Captured images land as card or question media with the MED-001 compression applied after processing.
  3. Edge detection failures fall back to the raw photo with a note.
  4. Captures store like any other media (ARE-093 rules).
- **Data:** Capture preferences; media rows.
- **API and events:** Media pipeline.
- **UI:** Capture settings.
- **Repo placement:** Media pipeline; capture surfaces.
- **Dependencies:** ARE-093, MED-001, MED-004.
- **Acceptance:**
  - [ ] A failed detection keeps the raw capture (unit test).
- **Test plan:** Unit; manual.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic handwriting captures follow the same pipeline.
