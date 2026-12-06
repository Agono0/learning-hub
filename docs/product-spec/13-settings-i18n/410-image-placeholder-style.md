# 13.410 Image placeholder style (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: GTQ-002, GTQ-003, GTQ-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the GTQ block: what shows while an image loads. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### GTQ-002 Alt text

- **Parent / sub-features:** Settings -> Interface -> Images
- **What it does:** alt text shows if loading fails.
- **Rules and edge cases:**
  1. Text is the alt text, tested.
  2. Tests cover each, tested.
  3. Retry is a labeled button, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; images.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Alt text behavior (unit tests).
  - [ ] Alt text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### GTQ-003 Motion

- **Parent / sub-features:** Settings -> Interface -> Images
- **What it does:** fade-in follows the motion setting.
- **Rules and edge cases:**
  1. Reduced motion removes it, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. No layout jump, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; images.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Motion behavior (unit tests).
  - [ ] Motion display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### GTQ-004 Data saver

- **Parent / sub-features:** Settings -> Interface -> Images
- **What it does:** data saver keeps placeholders.
- **Rules and edge cases:**
  1. Images load on request, tested.
  2. A text button loads them, tested.
  3. Tests cover each, tested.
  4. Size is stated in text, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; images.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Data saver behavior (unit tests).
  - [ ] Data saver display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.
