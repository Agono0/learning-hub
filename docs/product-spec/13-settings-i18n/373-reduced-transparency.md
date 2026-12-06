# 13.373 Reduced transparency (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: LNV-002, LNV-003, LNV-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the LNV block: whether panels use see-through effects. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### LNV-002 Readability

- **Parent / sub-features:** Settings -> Accessibility -> Transparency
- **What it does:** text over blurred areas stays readable.
- **Rules and edge cases:**
  1. Solid mode removes blur, tested.
  2. Contrast is checked, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; visuals.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Readability behavior (unit tests).
  - [ ] Readability display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### LNV-003 Performance

- **Parent / sub-features:** Settings -> Accessibility -> Transparency
- **What it does:** solid mode also saves battery.
- **Rules and edge cases:**
  1. The note is plain text, tested.
  2. No claim is made about speed [unverified], tested.
  3. Tests cover each, tested.
  4. The choice persists per device, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; visuals.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Performance behavior (unit tests).
  - [ ] Performance display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### LNV-004 Surfaces

- **Parent / sub-features:** Settings -> Accessibility -> Transparency
- **What it does:** the choice covers every panel.
- **Rules and edge cases:**
  1. Menus, sheets and bars follow it, tested.
  2. Tests list each, tested.
  3. Preview shows each, tested.
  4. No surface is left out, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; visuals.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Surfaces behavior (unit tests).
  - [ ] Surfaces display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
