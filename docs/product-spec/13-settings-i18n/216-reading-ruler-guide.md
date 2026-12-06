# 13.216 Reading ruler guide (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: BVH-001, BVH-002, BVH-003, BVH-004, BVH-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the BVH block: a highlight band that follows the reader's line to help focus on long text. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### BVH-001 Ruler on and off

- **Parent / sub-features:** Settings -> Reading -> Ruler
- **What it does:** the ruler is off by default and the learner turns it on per device.
- **Rules and edge cases:**
  1. Default is off, tested.
  2. The toggle lives in Settings -> Reading and in the reading toolbar, stated, tested.
  3. The setting persists per device and never syncs, documented, tested.
  4. Turning it off removes the band at once, tested.
  5. Editors never show the ruler, tested.
- **Data:** Per-device toggle.
- **API and events:** Local persistence; no network calls.
- **UI:** Switch with preview.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** the Settings reading options.
- **Acceptance:**
  - [ ] Ruler on and off behavior (unit tests).
  - [ ] Ruler on and off display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** The switch and preview mirror in RTL.

### BVH-002 Ruler height and tint

- **Parent / sub-features:** Settings -> Reading -> Ruler
- **What it does:** height covers one to three lines and the tint comes from a fixed list of low-contrast tints.
- **Rules and edge cases:**
  1. Height choices are one, two or three lines, tested.
  2. Tints are chosen from a fixed list; no free color input, stated, tested.
  3. Every tint keeps body text at the contrast the accessibility rules require, tested.
  4. A preview paragraph shows the choice inline, tested.
  5. Choices persist per device, tested.
- **Data:** Height and tint values.
- **API and events:** Local persistence; no network calls.
- **UI:** Pickers with preview.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** BVH-001, the Settings reading options.
- **Acceptance:**
  - [ ] Ruler height and tint behavior (unit tests).
  - [ ] Ruler height and tint display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Preview text renders in both locales.

### BVH-003 Ruler follow mode

- **Parent / sub-features:** Settings -> Reading -> Ruler
- **What it does:** the band follows the pointer, the touch point or the keyboard caret by the learner's choice.
- **Rules and edge cases:**
  1. Modes are pointer, touch and caret; the default matches the device input, tested.
  2. Pointer mode follows with no lag the tests can detect, measured, tested.
  3. Caret mode moves with arrow keys, tested, tested.
  4. If the input source is unavailable the band stays on the last line, documented, tested.
  5. The mode never records reading position off the device, tested.
- **Data:** Per-device mode value.
- **API and events:** Local persistence; no network calls.
- **UI:** Mode picker.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** BVH-001, the Settings reading options.
- **Acceptance:**
  - [ ] Ruler follow mode behavior (unit tests).
  - [ ] Ruler follow mode display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** The band keeps the reading direction in RTL text.

### BVH-004 Ruler and reduced motion

- **Parent / sub-features:** Settings -> Reading -> Ruler
- **What it does:** the band moves without animation when reduced motion is on.
- **Rules and edge cases:**
  1. Reduced motion makes the band jump rather than glide, tested.
  2. The operating system setting is read at start and on change, tested.
  3. An in-app override exists and is documented, tested.
  4. No flashing or blinking at any setting, tested.
  5. The reduced-motion state shows in the preview, tested.
- **Data:** None beyond the toggle.
- **API and events:** Local persistence; no network calls.
- **UI:** Preview with motion state.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** BVH-001, the Settings reading options.
- **Acceptance:**
  - [ ] Ruler and reduced motion behavior (unit tests).
  - [ ] Ruler and reduced motion display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction of jumps follows locale.

### BVH-005 Ruler reset and defaults

- **Parent / sub-features:** Settings -> Reading -> Ruler
- **What it does:** one action returns every ruler option to its default.
- **Rules and edge cases:**
  1. Reset is a single labeled button, tested.
  2. Reset needs no confirmation because it only touches ruler options, stated, tested.
  3. Reset leaves other reading options unchanged, tested.
  4. The reset is local and logs nothing about content, tested.
  5. After reset the preview shows the defaults, tested.
- **Data:** Defaults list.
- **API and events:** Local persistence; no network calls.
- **UI:** Reset button.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** BVH-001, the Settings reading options.
- **Acceptance:**
  - [ ] Ruler reset and defaults behavior (unit tests).
  - [ ] Ruler reset and defaults display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Button label localizes.
