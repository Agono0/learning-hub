# 13.770 Read aloud background playback (detailed entries)

Header: repo checked at commit 20b7f44. Template: `../00-entry-template.md`. Entry ids: YWS-001+.

This file details the YWS block: whether reading continues when the app is not shown. Every entry follows the entry template.

### YWS-001 Style choices

- **Parent / sub-features:** Settings -> Listening -> Read aloud background playback
- **What it does:** stop or continue.
- **Rules and edge cases:**
  1. Stop is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Listening; read aloud.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### YWS-002 Battery

- **Parent / sub-features:** Settings -> Listening -> Read aloud background playback
- **What it does:** the cost is stated in plain words.
- **Rules and edge cases:**
  1. Help text explains, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Listening; read aloud.
- **Dependencies:** YWS-001, the Settings interface options.
- **Acceptance:**
  - [ ] Battery behavior (unit tests).
  - [ ] Battery display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### YWS-003 Control

- **Parent / sub-features:** Settings -> Listening -> Read aloud background playback
- **What it does:** values stay inside a usable range.
- **Rules and edge cases:**
  1. The range is stated in text, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Listening; read aloud.
- **Dependencies:** YWS-001, the Settings interface options.
- **Acceptance:**
  - [ ] Control behavior (unit tests).
  - [ ] Control display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### YWS-004 Scope

- **Parent / sub-features:** Settings -> Listening -> Read aloud background playback
- **What it does:** the setting is separate from the system setting.
- **Rules and edge cases:**
  1. The system rule wins when stricter, tested.
  2. Preview shows each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Listening; read aloud.
- **Dependencies:** YWS-001, the Settings interface options.
- **Acceptance:**
  - [ ] Scope behavior (unit tests).
  - [ ] Scope display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### YWS-005 Reset

- **Parent / sub-features:** Settings -> Listening -> Read aloud background playback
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
- **Repo placement:** Settings -> Listening; read aloud.
- **Dependencies:** YWS-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
