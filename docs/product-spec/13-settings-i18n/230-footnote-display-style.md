# 13.230 Footnote display style (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: TJW-001, TJW-002, TJW-003, TJW-004, TJW-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the TJW block: how footnotes show: inline, popup or at the page end. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### TJW-001 Footnote style choices

- **Parent / sub-features:** Settings -> Reading -> Footnotes
- **What it does:** styles are popup, inline expand or end of section.
- **Rules and edge cases:**
  1. Popup is the default, tested.
  2. The style applies to document surfaces only, tested.
  3. It persists per device, tested.
  4. A preview shows each style, tested.
  5. Keyboard users reach every style, tested.
- **Data:** Per-device style.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Reading; document surfaces.
- **Dependencies:** the Settings reading options.
- **Acceptance:**
  - [ ] Footnote style choices behavior (unit tests).
  - [ ] Footnote style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Markers sit at the end of the word in reading direction.

### TJW-002 Footnote marker look

- **Parent / sub-features:** Settings -> Reading -> Footnotes
- **What it does:** markers are numbers or symbols.
- **Rules and edge cases:**
  1. Numbers are the default, tested.
  2. Numerals follow the numeral setting, tested.
  3. Markers have a readable name, tested.
  4. Marker size scales with text zoom, tested.
  5. Tests cover long numbers, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker.
- **Repo placement:** Settings -> Reading; document surfaces.
- **Dependencies:** TJW-001, the Settings reading options.
- **Acceptance:**
  - [ ] Footnote marker look behavior (unit tests).
  - [ ] Footnote marker look display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Numerals follow the numeral setting.

### TJW-003 Footnote popup behavior

- **Parent / sub-features:** Settings -> Reading -> Footnotes
- **What it does:** the popup closes on outside tap or Escape.
- **Rules and edge cases:**
  1. Focus moves to the popup on open, tested.
  2. Focus returns to the marker on close, tested.
  3. The popup never covers its marker, tested.
  4. Long notes scroll inside the popup, tested.
  5. Tests cover keyboard use, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Popup.
- **Repo placement:** Settings -> Reading; document surfaces.
- **Dependencies:** TJW-001, the Settings reading options.
- **Acceptance:**
  - [ ] Footnote popup behavior behavior (unit tests).
  - [ ] Footnote popup behavior display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Popup mirrors in RTL.

### TJW-004 Footnote return link

- **Parent / sub-features:** Settings -> Reading -> Footnotes
- **What it does:** each note links back to its marker.
- **Rules and edge cases:**
  1. The return link is always shown, tested.
  2. It scrolls the marker into view, tested.
  3. It works in every style, tested.
  4. Screen readers name it, tested.
  5. Tests cover each style, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Link.
- **Repo placement:** Settings -> Reading; document surfaces.
- **Dependencies:** TJW-001, the Settings reading options.
- **Acceptance:**
  - [ ] Footnote return link behavior (unit tests).
  - [ ] Footnote return link display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Link label localizes.

### TJW-005 Footnote settings reset

- **Parent / sub-features:** Settings -> Reading -> Footnotes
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
- **Repo placement:** Settings -> Reading; document surfaces.
- **Dependencies:** TJW-001, the Settings reading options.
- **Acceptance:**
  - [ ] Footnote settings reset behavior (unit tests).
  - [ ] Footnote settings reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
