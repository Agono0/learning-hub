# 13.873 Bookmark title length (detailed entries)

Header: repo checked at commit 6db62a4. Template: `../00-entry-template.md`. Entry ids: PSU-001+.

This file details the PSU block: how many characters bookmark titles show. Every entry follows the entry template.

### PSU-001 Style choices

- **Parent / sub-features:** Settings -> Library -> Bookmark title length
- **What it does:** short, standard or full.
- **Rules and edge cases:**
  1. Standard is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Library; bookmarks.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### PSU-002 Cuts

- **Parent / sub-features:** Settings -> Library -> Bookmark title length
- **What it does:** cuts happen at word ends.
- **Rules and edge cases:**
  1. Arabic letters are never split, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Library; bookmarks.
- **Dependencies:** PSU-001, the Settings interface options.
- **Acceptance:**
  - [ ] Cuts behavior (unit tests).
  - [ ] Cuts display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Cuts happen at the end of the line in reading order.

### PSU-003 Screen readers

- **Parent / sub-features:** Settings -> Library -> Bookmark title length
- **What it does:** names and states are read in order.
- **Rules and edge cases:**
  1. Labels localize, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Library; bookmarks.
- **Dependencies:** PSU-001, the Settings interface options.
- **Acceptance:**
  - [ ] Screen readers behavior (unit tests).
  - [ ] Screen readers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Cuts happen at the end of the line in reading order.

### PSU-004 Scope

- **Parent / sub-features:** Settings -> Library -> Bookmark title length
- **What it does:** the setting is separate from the sort and filter memory.
- **Rules and edge cases:**
  1. The scope is stated in text, tested.
  2. Preview shows each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Library; bookmarks.
- **Dependencies:** PSU-001, the Settings interface options.
- **Acceptance:**
  - [ ] Scope behavior (unit tests).
  - [ ] Scope display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Cuts happen at the end of the line in reading order.

### PSU-005 Reset

- **Parent / sub-features:** Settings -> Library -> Bookmark title length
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
- **Repo placement:** Settings -> Library; bookmarks.
- **Dependencies:** PSU-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
