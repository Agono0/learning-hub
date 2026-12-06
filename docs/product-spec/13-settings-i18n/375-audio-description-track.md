# 13.375 Audio description track (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: NQY-002, NQY-003, NQY-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the NQY block: whether an extra spoken description plays with video. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### NQY-002 Availability

- **Parent / sub-features:** Settings -> Media -> Audio description
- **What it does:** the app says whether a track exists.
- **Rules and edge cases:**
  1. A text label shows it, tested.
  2. Missing tracks are stated, tested.
  3. Tests cover each, tested.
  4. Language follows the interface language, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Media; accessibility.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Availability behavior (unit tests).
  - [ ] Availability display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### NQY-003 Mixing

- **Parent / sub-features:** Settings -> Media -> Audio description
- **What it does:** description never covers speech.
- **Rules and edge cases:**
  1. Volume is balanced, tested.
  2. Pauses are used where the track allows, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Media; accessibility.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Mixing behavior (unit tests).
  - [ ] Mixing display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### NQY-004 Language

- **Parent / sub-features:** Settings -> Media -> Audio description
- **What it does:** the track follows the language choice.
- **Rules and edge cases:**
  1. Fallback order follows the language fallback setting, tested.
  2. The chosen language is named, tested.
  3. Tests cover each, tested.
  4. Help text explains, tested.
  5. Direction independent, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Media; accessibility.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Language behavior (unit tests).
  - [ ] Language display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.
