# 13.674 Modal backdrop dim (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: NHM-002, NHM-003, NHM-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the NHM block: how dark the area behind a dialog is. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### NHM-002 Focus

- **Parent / sub-features:** Settings -> Appearance -> Modal backdrop dim
- **What it does:** focus stays inside the dialog.
- **Rules and edge cases:**
  1. Tests cover each, tested.
  2. Escape closes it, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; dialogs.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Focus behavior (unit tests).
  - [ ] Focus display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### NHM-003 Contrast

- **Parent / sub-features:** Settings -> Appearance -> Modal backdrop dim
- **What it does:** the dialog keeps contrast.
- **Rules and edge cases:**
  1. Both themes are tested, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; dialogs.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Contrast behavior (unit tests).
  - [ ] Contrast display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### NHM-004 Motion

- **Parent / sub-features:** Settings -> Appearance -> Modal backdrop dim
- **What it does:** dimming does not animate.
- **Rules and edge cases:**
  1. Reduced motion rules apply, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; dialogs.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Motion behavior (unit tests).
  - [ ] Motion display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
