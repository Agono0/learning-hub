# 13.364 Language change confirmation (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: SNT-002, SNT-003, SNT-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the SNT block: what happens when the interface language changes. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### SNT-002 Preview

- **Parent / sub-features:** Settings -> Language -> Changing language
- **What it does:** the preview shows a sample screen.
- **Rules and edge cases:**
  1. A sample uses the new language and direction, tested.
  2. Cancel is one action, tested.
  3. Tests cover each, tested.
  4. Focus is kept, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; wording.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Preview behavior (unit tests).
  - [ ] Preview display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### SNT-003 Keeping place

- **Parent / sub-features:** Settings -> Language -> Changing language
- **What it does:** the learner keeps their place.
- **Rules and edge cases:**
  1. Open screens reload in place, tested.
  2. Typed text is kept, tested.
  3. Tests cover each, tested.
  4. Scroll position is kept, tested.
  5. No data is lost, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; wording.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Keeping place behavior (unit tests).
  - [ ] Keeping place display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### SNT-004 Safe return

- **Parent / sub-features:** Settings -> Language -> Changing language
- **What it does:** a bad choice is easy to undo.
- **Rules and edge cases:**
  1. A text line explains how to go back, tested.
  2. Back is a labeled button, tested.
  3. Tests cover each, tested.
  4. The old language shows a short hint, tested.
  5. The setting is reachable in either language, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; wording.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Safe return behavior (unit tests).
  - [ ] Safe return display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.
