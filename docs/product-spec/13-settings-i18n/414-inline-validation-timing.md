# 13.414 Inline validation timing (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: LTZ-002, LTZ-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the LTZ block: when fields check what was typed. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### LTZ-002 Calm wording

- **Parent / sub-features:** Settings -> Interface -> Validation
- **What it does:** messages are not shown mid-word.
- **Rules and edge cases:**
  1. A pause rule is stated in text, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. Messages are plain, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Calm wording behavior (unit tests).
  - [ ] Calm wording display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### LTZ-004 Arabic input

- **Parent / sub-features:** Settings -> Interface -> Validation
- **What it does:** composition is never interrupted.
- **Rules and edge cases:**
  1. Checks wait for the end of composition, tested.
  2. Tests cover each, tested.
  3. Mixed scripts behave the same, tested.
  4. No lost text, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Arabic input behavior (unit tests).
  - [ ] Arabic input display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Composition is respected.
