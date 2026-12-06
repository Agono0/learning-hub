# 13.367 Autoplay media policy (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: DXN-002, DXN-003, DXN-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the DXN block: whether audio and video start by themselves. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### DXN-002 Wording

- **Parent / sub-features:** Settings -> Media -> Autoplay
- **What it does:** the setting names each media kind.
- **Rules and edge cases:**
  1. Audio and video are separate, tested.
  2. Text is plain, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Media; playback.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Wording behavior (unit tests).
  - [ ] Wording display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### DXN-003 Data use

- **Parent / sub-features:** Settings -> Media -> Autoplay
- **What it does:** autoplay respects the data saver.
- **Rules and edge cases:**
  1. Data saver turns autoplay off, tested.
  2. The reason is shown as text, tested.
  3. Tests cover each, tested.
  4. Learners can override per item, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Media; playback.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Data use behavior (unit tests).
  - [ ] Data use display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### DXN-004 Interruptions

- **Parent / sub-features:** Settings -> Media -> Autoplay
- **What it does:** autoplay never interrupts other audio.
- **Rules and edge cases:**
  1. Other audio keeps priority, tested.
  2. Screen reader speech is never covered, tested.
  3. Tests cover each, tested.
  4. Stop is one action, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Media; playback.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Interruptions behavior (unit tests).
  - [ ] Interruptions display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
