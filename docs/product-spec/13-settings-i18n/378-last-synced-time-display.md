# 13.378 Last synced time display (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: RTC-002, RTC-003, RTC-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the RTC block: how the time of the last sync is shown. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### RTC-002 Wording

- **Parent / sub-features:** Settings -> Data -> Sync status
- **What it does:** wording is plain.
- **Rules and edge cases:**
  1. Text says last synced, tested.
  2. Relative words follow the relative time setting, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Data; sync.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Wording behavior (unit tests).
  - [ ] Wording display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### RTC-003 Stale cue

- **Parent / sub-features:** Settings -> Data -> Sync status
- **What it does:** a long gap shows a note in text.
- **Rules and edge cases:**
  1. The gap limit is a proposal [unverified], tested.
  2. The note offers a sync button, tested.
  3. Tests cover each, tested.
  4. Spoken once, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Data; sync.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Stale cue behavior (unit tests).
  - [ ] Stale cue display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### RTC-004 Offline

- **Parent / sub-features:** Settings -> Data -> Sync status
- **What it does:** offline states are named.
- **Rules and edge cases:**
  1. Offline is text, tested.
  2. Pending changes show as a count, tested.
  3. Digits follow the numeral setting, tested.
  4. Tests cover each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Data; sync.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Offline behavior (unit tests).
  - [ ] Offline display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.
