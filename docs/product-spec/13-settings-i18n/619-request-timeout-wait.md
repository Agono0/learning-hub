# 13.619 Request timeout wait (detailed entries)

Header: repo checked at commit 3317f96. Template: `../00-entry-template.md`. Entry ids: TNH-001+.

This file details the TNH block: how long the app waits before giving up on a request. Every entry follows the entry template.

### TNH-001 Style choices

- **Parent / sub-features:** Settings -> Performance -> Request timeout wait
- **What it does:** short, standard or long.
- **Rules and edge cases:**
  1. Standard is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Performance; network.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### TNH-002 Notice

- **Parent / sub-features:** Settings -> Performance -> Request timeout wait
- **What it does:** a plain message follows a timeout.
- **Rules and edge cases:**
  1. Retry is one action, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Performance; network.
- **Dependencies:** TNH-001, the Settings interface options.
- **Acceptance:**
  - [ ] Notice behavior (unit tests).
  - [ ] Notice display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### TNH-003 Slow links

- **Parent / sub-features:** Settings -> Performance -> Request timeout wait
- **What it does:** long waits help slow connections.
- **Rules and edge cases:**
  1. A note says so, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Performance; network.
- **Dependencies:** TNH-001, the Settings interface options.
- **Acceptance:**
  - [ ] Slow links behavior (unit tests).
  - [ ] Slow links display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### TNH-004 Saving

- **Parent / sub-features:** Settings -> Performance -> Request timeout wait
- **What it does:** work is kept either way.
- **Rules and edge cases:**
  1. Drafts are kept, tested.
  2. The scope is stated in text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Performance; network.
- **Dependencies:** TNH-001, the Settings interface options.
- **Acceptance:**
  - [ ] Saving behavior (unit tests).
  - [ ] Saving display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### TNH-005 Reset

- **Parent / sub-features:** Settings -> Performance -> Request timeout wait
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
- **Repo placement:** Settings -> Performance; network.
- **Dependencies:** TNH-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
