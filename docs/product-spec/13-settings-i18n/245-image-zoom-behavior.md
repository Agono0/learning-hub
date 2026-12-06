# 13.245 Image zoom behavior (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: RWB-001, RWB-002, RWB-003, RWB-004, RWB-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the RWB block: how pictures open and zoom in text. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### RWB-001 Zoom trigger

- **Parent / sub-features:** Settings -> Reading -> Image zoom
- **What it does:** images zoom on tap, double tap or never.
- **Rules and edge cases:**
  1. Tap is the default, tested.
  2. Never leaves images in place, tested.
  3. The choice persists per device, tested.
  4. A preview image shows each, tested.
  5. Keyboard users can always open an image, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** the Settings reading options.
- **Acceptance:**
  - [ ] Zoom trigger behavior (unit tests).
  - [ ] Zoom trigger display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### RWB-002 Zoom level limits

- **Parent / sub-features:** Settings -> Reading -> Image zoom
- **What it does:** zoom has a minimum and maximum.
- **Rules and edge cases:**
  1. The maximum is four times, a proposal [unverified], tested.
  2. The minimum is the fit-to-width size, tested.
  3. Pinch and keys both work, tested.
  4. Reset zoom returns to fit, tested.
  5. Tests cover limits, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** RWB-001, the Settings reading options.
- **Acceptance:**
  - [ ] Zoom level limits behavior (unit tests).
  - [ ] Zoom level limits display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### RWB-003 Image viewer controls

- **Parent / sub-features:** Settings -> Reading -> Image zoom
- **What it does:** the viewer shows close, next and description.
- **Rules and edge cases:**
  1. Close is always visible, tested.
  2. Next and previous follow reading order, tested.
  3. The description shows on request, tested.
  4. Escape closes, tested.
  5. Focus returns to the image, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Viewer.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** RWB-001, the Settings reading options.
- **Acceptance:**
  - [ ] Image viewer controls behavior (unit tests).
  - [ ] Image viewer controls display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Next and previous mirror in RTL.

### RWB-004 Image viewer motion

- **Parent / sub-features:** Settings -> Reading -> Image zoom
- **What it does:** opening and swiping animations respect reduced motion.
- **Rules and edge cases:**
  1. Reduced motion removes the animation, tested.
  2. The system setting is read at start and on change, tested.
  3. An in-app override exists, tested.
  4. No flashing, tested.
  5. Tests cover the switch, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Notice.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** RWB-001, the Settings reading options.
- **Acceptance:**
  - [ ] Image viewer motion behavior (unit tests).
  - [ ] Image viewer motion display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Notice localizes.

### RWB-005 Image zoom reset

- **Parent / sub-features:** Settings -> Reading -> Image zoom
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
- **Dependencies:** RWB-001, the Settings reading options.
- **Acceptance:**
  - [ ] Image zoom reset behavior (unit tests).
  - [ ] Image zoom reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
