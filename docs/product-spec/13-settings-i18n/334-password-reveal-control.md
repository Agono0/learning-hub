# 13.334 Password reveal control (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: TKB-002, TKB-003, TKB-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the TKB block: how a show-password control behaves. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### TKB-002 Auto hide

- **Parent / sub-features:** Settings -> Interface -> Password fields
- **What it does:** revealed text hides again.
- **Rules and edge cases:**
  1. It hides on leaving the field, tested.
  2. Hide time is shown as text, tested.
  3. Tests cover each, tested.
  4. Screen readers hear the state, tested.
  5. The choice persists per device, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Auto hide behavior (unit tests).
  - [ ] Auto hide display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### TKB-003 Reveal control name

- **Parent / sub-features:** Settings -> Interface -> Password fields
- **What it does:** the control has a text name.
- **Rules and edge cases:**
  1. Name says show or hide, tested.
  2. Name localizes, tested.
  3. Tests cover each, tested.
  4. State is spoken, tested.
  5. Touch target keeps the minimum, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Reveal control name behavior (unit tests).
  - [ ] Reveal control name display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Control sits on the reading end side.

### TKB-004 Password direction

- **Parent / sub-features:** Settings -> Interface -> Password fields
- **What it does:** typed text keeps its own direction.
- **Rules and edge cases:**
  1. Mixed scripts display in order, tested.
  2. Tests cover each, tested.
  3. Digits in either set are kept as typed, tested.
  4. Paste is not altered, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Password direction behavior (unit tests).
  - [ ] Password direction display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Typed text keeps its direction.
