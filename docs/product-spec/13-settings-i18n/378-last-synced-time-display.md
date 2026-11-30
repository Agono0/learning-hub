# 13.378 Last synced time display (detailed entries)

Header: repo checked at commit f242682. Template: `../00-entry-template.md`. Entry ids: RTC-001+.

This file details the RTC block: how the time of the last sync is shown. Every entry follows the entry template.

### RTC-001 Style choices

- **Parent / sub-features:** Settings -> Data -> Sync status
- **What it does:** time shows as relative words, an exact time or both.
- **Rules and edge cases:**
  1. Both is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Data; sync.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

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
- **Dependencies:** RTC-001, the Settings interface options.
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
- **Dependencies:** RTC-001, the Settings interface options.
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
- **Dependencies:** RTC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Offline behavior (unit tests).
  - [ ] Offline display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### RTC-005 Reset

- **Parent / sub-features:** Settings -> Data -> Sync status
- **What it does:** one action restores defaults.
- **Rules and edge cases:**
  1. Reset is a labeled button, tested.
  2. It needs no confirmation, tested.
  3. Other options stay unchanged, tested.
  4. Reset is local, tested.
  5. The preview updates, tested.
- **Data:** Defaults.
- **API and events:** Local persistence; no network calls.
- **UI:** Button.
- **Repo placement:** Settings -> Data; sync.
- **Dependencies:** RTC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
