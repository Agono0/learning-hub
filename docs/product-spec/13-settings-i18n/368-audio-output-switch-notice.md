# 13.368 Audio output switch notice (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: FGB-002, FGB-003, FGB-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the FGB block: what happens when headphones connect or disconnect. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### FGB-002 Notice

- **Parent / sub-features:** Settings -> Media -> Audio output
- **What it does:** a short text says what changed.
- **Rules and edge cases:**
  1. Text names the output, tested.
  2. Spoken once, tested.
  3. Tests cover each, tested.
  4. Dismiss is one action, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Media; playback.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Notice behavior (unit tests).
  - [ ] Notice display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### FGB-003 Volume safety

- **Parent / sub-features:** Settings -> Media -> Audio output
- **What it does:** a new output starts at a safe volume.
- **Rules and edge cases:**
  1. Volume follows the volume mixer setting, tested.
  2. No sudden jumps, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Media; playback.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Volume safety behavior (unit tests).
  - [ ] Volume safety display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### FGB-004 Resume

- **Parent / sub-features:** Settings -> Media -> Audio output
- **What it does:** resuming is a deliberate action.
- **Rules and edge cases:**
  1. Resume is a labeled button, tested.
  2. Position is kept, tested.
  3. Tests cover each, tested.
  4. Keyboard use is complete, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Media; playback.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Resume behavior (unit tests).
  - [ ] Resume display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.
