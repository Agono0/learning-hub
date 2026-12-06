# 13.278 Compact header mode (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: GLR-001, GLR-002, GLR-003, GLR-004, GLR-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the GLR block: a smaller header to leave more room for content. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### GLR-001 Header size

- **Parent / sub-features:** Settings -> Interface -> Header
- **What it does:** the header is standard or compact.
- **Rules and edge cases:**
  1. Standard is the default, tested.
  2. Compact keeps all actions reachable, tested.
  3. The choice persists per device, tested.
  4. A preview shows each, tested.
  5. Touch targets stay at the minimum size, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; page headers.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Header size behavior (unit tests).
  - [ ] Header size display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Header actions mirror in RTL.

### GLR-002 Header hide on scroll

- **Parent / sub-features:** Settings -> Interface -> Header
- **What it does:** the header can hide while scrolling down.
- **Rules and edge cases:**
  1. Off by default, tested.
  2. On shows it again on scroll up, tested.
  3. Reduced motion removes animation, tested.
  4. Focus shows the header, tested.
  5. Tests cover keyboard use, tested.
- **Data:** Per-device toggle.
- **API and events:** Local persistence; no network calls.
- **UI:** Toggle.
- **Repo placement:** Settings -> Interface; page headers.
- **Dependencies:** GLR-001, the Settings interface options.
- **Acceptance:**
  - [ ] Header hide on scroll behavior (unit tests).
  - [ ] Header hide on scroll display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### GLR-003 Header titles

- **Parent / sub-features:** Settings -> Interface -> Header
- **What it does:** long titles shorten safely.
- **Rules and edge cases:**
  1. Titles truncate with a tooltip, tested.
  2. The full title is in the page, tested.
  3. Screen readers read the full title, tested.
  4. Tests cover long titles, tested.
  5. No title is cut mid-word, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; page headers.
- **Dependencies:** GLR-001, the Settings interface options.
- **Acceptance:**
  - [ ] Header titles behavior (unit tests).
  - [ ] Header titles display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Truncation respects the text direction.

### GLR-004 Header search

- **Parent / sub-features:** Settings -> Interface -> Header
- **What it does:** search stays reachable in compact mode.
- **Rules and edge cases:**
  1. A search icon opens the field, tested.
  2. A shortcut opens it, tested.
  3. Escape closes it, tested.
  4. Focus returns to the icon, tested.
  5. Tests cover each, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; page headers.
- **Dependencies:** GLR-001, the Settings interface options.
- **Acceptance:**
  - [ ] Header search behavior (unit tests).
  - [ ] Header search display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Icon sits on the reading-end side.

### GLR-005 Header reset

- **Parent / sub-features:** Settings -> Interface -> Header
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
- **Repo placement:** Settings -> Interface; page headers.
- **Dependencies:** GLR-001, the Settings interface options.
- **Acceptance:**
  - [ ] Header reset behavior (unit tests).
  - [ ] Header reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
