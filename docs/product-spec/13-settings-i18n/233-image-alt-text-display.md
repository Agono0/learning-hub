# 13.233 Image alt text display (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: ZPT-001, ZPT-002, ZPT-003, ZPT-004, ZPT-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the ZPT block: whether image descriptions show beside pictures. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### ZPT-001 Alt text display choice

- **Parent / sub-features:** Settings -> Reading -> Images
- **What it does:** descriptions show never, on request or always.
- **Rules and edge cases:**
  1. On request is the default, tested.
  2. The choice applies to reading surfaces, tested.
  3. It persists per device, tested.
  4. A preview image shows each, tested.
  5. Screen readers always get the description, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** the Settings reading options.
- **Acceptance:**
  - [ ] Alt text display choice behavior (unit tests).
  - [ ] Alt text display choice display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Description text follows its own language.

### ZPT-002 Missing descriptions

- **Parent / sub-features:** Settings -> Reading -> Images
- **What it does:** images with no description say so.
- **Rules and edge cases:**
  1. A neutral notice shows when asked, tested.
  2. The notice offers to report to the author where roles allow, tested.
  3. Decorative images are marked as such, tested.
  4. Screen readers skip decorative images, tested.
  5. Tests cover each state, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Notice.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** ZPT-001, the Settings reading options.
- **Acceptance:**
  - [ ] Missing descriptions behavior (unit tests).
  - [ ] Missing descriptions display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Notice localizes.

### ZPT-003 Description length

- **Parent / sub-features:** Settings -> Reading -> Images
- **What it does:** long descriptions fold behind a more link.
- **Rules and edge cases:**
  1. The fold sits after about two lines, tested.
  2. Opening shows the full text, tested.
  3. Closing returns focus to the link, tested.
  4. Keyboard use is complete, tested.
  5. Tests cover long text, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Fold.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** ZPT-001, the Settings reading options.
- **Acceptance:**
  - [ ] Description length behavior (unit tests).
  - [ ] Description length display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Fold direction follows text.

### ZPT-004 Images off mode

- **Parent / sub-features:** Settings -> Reading -> Images
- **What it does:** text-only mode shows the description in place of the picture.
- **Rules and edge cases:**
  1. Text-only is a choice for low data, tested.
  2. The description replaces the image, tested.
  3. A tap loads the picture where allowed, tested.
  4. Layout does not jump, tested.
  5. Tests cover loading, tested.
- **Data:** Per-device toggle.
- **API and events:** Local persistence; no network calls.
- **UI:** Toggle.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** ZPT-001, the Settings reading options.
- **Acceptance:**
  - [ ] Images off mode behavior (unit tests).
  - [ ] Images off mode display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### ZPT-005 Image settings reset

- **Parent / sub-features:** Settings -> Reading -> Images
- **What it does:** one action restores defaults.
- **Rules and edge cases:**
  1. Reset is a labeled button, tested.
  2. It needs no confirmation, tested.
  3. Other options stay unchanged, tested.
  4. Reset is local, tested.
  5. The preview updates, tested.
- **Data:** Defaults.
- **API and events:** Local persistence; no network calls.
- **UI:** Button.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** ZPT-001, the Settings reading options.
- **Acceptance:**
  - [ ] Image settings reset behavior (unit tests).
  - [ ] Image settings reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
