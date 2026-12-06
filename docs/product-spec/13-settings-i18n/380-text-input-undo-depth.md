# 13.380 Text input undo depth (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: TXH-003, TXH-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the TXH block: how many typing steps can be undone. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### TXH-003 Shortcuts

- **Parent / sub-features:** Settings -> Interface -> Text editing
- **What it does:** undo and redo have clear keys.
- **Rules and edge cases:**
  1. Keys are shown in text, tested.
  2. Keys follow the platform [unverified], tested.
  3. Tests cover each, tested.
  4. Menus offer both, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Shortcuts behavior (unit tests).
  - [ ] Shortcuts display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### TXH-004 Grouping

- **Parent / sub-features:** Settings -> Interface -> Text editing
- **What it does:** fast typing groups into one step.
- **Rules and edge cases:**
  1. Pauses split steps, tested.
  2. Paste is one step, tested.
  3. Tests cover each, tested.
  4. Arabic joining is never split mid-word [unverified], tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Grouping behavior (unit tests).
  - [ ] Grouping display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Steps respect Arabic words.
