# 13.366 Caption background style (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: CTW-002, CTW-003, CTW-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the CTW block: how captions sit against the picture. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### CTW-002 Contrast

- **Parent / sub-features:** Settings -> Media -> Captions
- **What it does:** captions keep enough contrast.
- **Rules and edge cases:**
  1. Solid box guarantees contrast, tested.
  2. Contrast is checked against the minimum, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Media; captions.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Contrast behavior (unit tests).
  - [ ] Contrast display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### CTW-003 Position

- **Parent / sub-features:** Settings -> Media -> Captions
- **What it does:** captions stay clear of controls.
- **Rules and edge cases:**
  1. Captions move up when controls show, tested.
  2. They never cover key text, tested.
  3. Tests cover each, tested.
  4. Position follows the caption position setting, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Media; captions.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Position behavior (unit tests).
  - [ ] Position display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### CTW-004 Right to left text

- **Parent / sub-features:** Settings -> Media -> Captions
- **What it does:** Arabic captions keep their order.
- **Rules and edge cases:**
  1. Lines align to the reading start side, tested.
  2. Mixed script lines keep order, tested.
  3. Tests cover each, tested.
  4. Punctuation stays in place, tested.
  5. Preview shows each, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Media; captions.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Right to left text behavior (unit tests).
  - [ ] Right to left text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Alignment follows the writing direction.
