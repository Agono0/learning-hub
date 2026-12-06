# 13.217 Scroll speed setting (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: CJX-001, CJX-002, CJX-003, CJX-004, CJX-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the CJX block: how fast keyboard, wheel and auto-scroll move long content. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### CJX-001 Scroll speed levels

- **Parent / sub-features:** Settings -> Reading -> Scrolling
- **What it does:** three levels of wheel and key scroll distance: slow, normal, fast.
- **Rules and edge cases:**
  1. Normal is the default, tested.
  2. Levels scale line distance only; touch drag is never changed, tested.
  3. The setting applies to reading surfaces, not editors, stated, tested.
  4. It persists per device, tested.
  5. A preview area scrolls a sample, tested.
- **Data:** Per-device level.
- **API and events:** Local persistence; no network calls.
- **UI:** Level picker with preview.
- **Repo placement:** Settings -> Reading; scrollable surfaces.
- **Dependencies:** the Settings reading options.
- **Acceptance:**
  - [ ] Scroll speed levels behavior (unit tests).
  - [ ] Scroll speed levels display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Preview sample in both locales.

### CJX-002 Auto-scroll for reading

- **Parent / sub-features:** Settings -> Reading -> Scrolling
- **What it does:** an optional auto-scroll moves content at a steady pace the learner controls.
- **Rules and edge cases:**
  1. Auto-scroll is off until the learner starts it, tested.
  2. Speed adjusts live from slow to fast, tested.
  3. Any touch, key or wheel input pauses it at once, tested.
  4. It stops at the end of the content, tested.
  5. It stops when the app loses focus, tested.
- **Data:** None persisted except last speed.
- **API and events:** Local persistence; no network calls.
- **UI:** Play control with speed.
- **Repo placement:** Settings -> Reading; scrollable surfaces.
- **Dependencies:** CJX-001, the Settings reading options.
- **Acceptance:**
  - [ ] Auto-scroll for reading behavior (unit tests).
  - [ ] Auto-scroll for reading display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Controls mirror in RTL.

### CJX-003 Smooth scrolling choice

- **Parent / sub-features:** Settings -> Reading -> Scrolling
- **What it does:** smooth scrolling can be turned off.
- **Rules and edge cases:**
  1. Smooth is on by default unless reduced motion is on, tested.
  2. Reduced motion forces off unless the learner overrides, documented, tested.
  3. The choice applies to anchors and page-jump keys, tested.
  4. No content changes with the choice, tested.
  5. The preview shows both behaviors, tested.
- **Data:** Per-device boolean.
- **API and events:** Local persistence; no network calls.
- **UI:** Toggle with preview.
- **Repo placement:** Settings -> Reading; scrollable surfaces.
- **Dependencies:** CJX-001, the Settings reading options.
- **Acceptance:**
  - [ ] Smooth scrolling choice behavior (unit tests).
  - [ ] Smooth scrolling choice display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Behavior is direction independent.

### CJX-004 Page-jump key distance

- **Parent / sub-features:** Settings -> Reading -> Scrolling
- **What it does:** Page Up and Page Down jump a fixed share of the view.
- **Rules and edge cases:**
  1. Choices are a full view, nine tenths or half a view, tested.
  2. The default is nine tenths, tested.
  3. The jump never skips past a heading without showing it, tested, tested.
  4. The setting applies to reading surfaces only, tested.
  5. It persists per device, tested.
- **Data:** Per-device distance.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker.
- **Repo placement:** Settings -> Reading; scrollable surfaces.
- **Dependencies:** CJX-001, the Settings reading options.
- **Acceptance:**
  - [ ] Page-jump key distance behavior (unit tests).
  - [ ] Page-jump key distance display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Jump direction is vertical, unchanged by locale.

### CJX-005 Scroll position restore

- **Parent / sub-features:** Settings -> Reading -> Scrolling
- **What it does:** leaving and returning to a document restores the scroll position on the same device.
- **Rules and edge cases:**
  1. Restore is on by default, tested.
  2. Positions stay on the device and never sync, stated, tested.
  3. A cap on stored positions evicts the oldest, tested.
  4. Clearing local data clears positions, tested.
  5. A shared document restores only the learner's own position, tested.
- **Data:** Local positions with cap.
- **API and events:** Local persistence; no network calls.
- **UI:** Toggle.
- **Repo placement:** Settings -> Reading; scrollable surfaces.
- **Dependencies:** CJX-001, the Settings reading options.
- **Acceptance:**
  - [ ] Scroll position restore behavior (unit tests).
  - [ ] Scroll position restore display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Position stored in logical offsets so RTL works.
