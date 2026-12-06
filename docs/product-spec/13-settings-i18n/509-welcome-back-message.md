# 13.509 Welcome back message (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: PWX-002, PWX-003. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the PWX block: whether a greeting shows when you return. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### PWX-002 Tone

- **Parent / sub-features:** Settings -> Appearance -> Welcome back message
- **What it does:** wording is short and plain.
- **Rules and edge cases:**
  1. No streak pressure, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; home.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Tone behavior (unit tests).
  - [ ] Tone display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text follows the reading direction.

### PWX-003 Language

- **Parent / sub-features:** Settings -> Appearance -> Welcome back message
- **What it does:** the greeting follows the app language.
- **Rules and edge cases:**
  1. Honorific style follows its setting, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; home.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Language behavior (unit tests).
  - [ ] Language display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text follows the reading direction.
