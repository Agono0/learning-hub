# 13.226 Media caption text size (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: NQF-001, NQF-002, NQF-003, NQF-004, NQF-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the NQF block: the size and background of captions on audio and video. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### NQF-001 Caption size choices

- **Parent / sub-features:** Settings -> Reading -> Captions
- **What it does:** caption size is small, standard, large or extra large.
- **Rules and edge cases:**
  1. Standard is the default, tested.
  2. Size applies to captions only, tested.
  3. It persists per device, tested.
  4. A preview caption shows the choice, tested.
  5. Extra large never covers more than a third of the picture, tested.
- **Data:** Per-device size.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Reading; media surfaces.
- **Dependencies:** the Settings reading options.
- **Acceptance:**
  - [ ] Caption size choices behavior (unit tests).
  - [ ] Caption size choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Preview caption in both locales.

### NQF-002 Caption background

- **Parent / sub-features:** Settings -> Reading -> Captions
- **What it does:** the caption background is none, shaded or solid.
- **Rules and edge cases:**
  1. Shaded is the default, tested.
  2. Every choice keeps text contrast above the accessibility minimum, tested.
  3. The choice persists per device, tested.
  4. The preview shows it over a sample picture, tested.
  5. Solid is the choice for high-contrast mode, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Reading; media surfaces.
- **Dependencies:** NQF-001, the Settings reading options.
- **Acceptance:**
  - [ ] Caption background behavior (unit tests).
  - [ ] Caption background display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### NQF-003 Caption position

- **Parent / sub-features:** Settings -> Reading -> Captions
- **What it does:** captions sit at the bottom, or move up when controls show.
- **Rules and edge cases:**
  1. Controls never cover captions, tested.
  2. The position resets when the player is closed, tested.
  3. No free drag in this entry, stated, tested.
  4. Tests cover control show and hide, tested.
  5. Position follows the safe area on phones, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Preview.
- **Repo placement:** Settings -> Reading; media surfaces.
- **Dependencies:** NQF-001, the Settings reading options.
- **Acceptance:**
  - [ ] Caption position behavior (unit tests).
  - [ ] Caption position display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Alignment follows the caption language direction.

### NQF-004 Caption font family

- **Parent / sub-features:** Settings -> Reading -> Captions
- **What it does:** captions use a readable family from a fixed list.
- **Rules and edge cases:**
  1. Choices are the system default and one high-legibility face, tested.
  2. Arabic captions use an Arabic-capable face, tested.
  3. Missing glyphs fall back with no boxes, tested.
  4. The choice persists per device, tested.
  5. The preview shows both scripts, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker.
- **Repo placement:** Settings -> Reading; media surfaces.
- **Dependencies:** NQF-001, the Settings reading options.
- **Acceptance:**
  - [ ] Caption font family behavior (unit tests).
  - [ ] Caption font family display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic face is chosen by content language.

### NQF-005 Caption settings reset

- **Parent / sub-features:** Settings -> Reading -> Captions
- **What it does:** one action restores caption defaults.
- **Rules and edge cases:**
  1. Reset is a labeled button, tested.
  2. It needs no confirmation, tested.
  3. Other options stay unchanged, tested.
  4. Reset is local, tested.
  5. The preview updates, tested.
- **Data:** Defaults.
- **API and events:** Local persistence; no network calls.
- **UI:** Button.
- **Repo placement:** Settings -> Reading; media surfaces.
- **Dependencies:** NQF-001, the Settings reading options.
- **Acceptance:**
  - [ ] Caption settings reset behavior (unit tests).
  - [ ] Caption settings reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
