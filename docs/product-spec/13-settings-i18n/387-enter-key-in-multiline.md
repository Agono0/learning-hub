# 13.387 Enter key in multiline fields (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: CJL-002, CJL-003, CJL-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the CJL block: what the Enter key does in multi-line fields. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### CJL-002 Mistakes

- **Parent / sub-features:** Settings -> Interface -> Enter key
- **What it does:** sending never happens by accident.
- **Rules and edge cases:**
  1. A modifier is shown in text, tested.
  2. Undo or a short hold is offered, tested.
  3. Tests cover each, tested.
  4. Drafts are kept, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; text.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Mistakes behavior (unit tests).
  - [ ] Mistakes display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### CJL-003 Shortcut text

- **Parent / sub-features:** Settings -> Interface -> Enter key
- **What it does:** shortcut hints follow the platform.
- **Rules and edge cases:**
  1. Keys are named in words, tested.
  2. Names localize, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; text.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Shortcut text behavior (unit tests).
  - [ ] Shortcut text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### CJL-004 Input methods

- **Parent / sub-features:** Settings -> Interface -> Enter key
- **What it does:** composition input is never cut off.
- **Rules and edge cases:**
  1. Enter confirms composition first, tested.
  2. Tests cover each, tested.
  3. Arabic and Latin keyboards behave the same, tested.
  4. No lost text, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; text.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Input methods behavior (unit tests).
  - [ ] Input methods display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
