# 13.524 Wi-Fi only downloads (detailed entries)

Header: repo checked at commit 815de96. Template: `../00-entry-template.md`. Entry ids: MVW-001+.

This file details the MVW block: whether large downloads wait for Wi-Fi. Every entry follows the entry template.

### MVW-001 Style choices

- **Parent / sub-features:** Settings -> Performance -> Wi-Fi only downloads
- **What it does:** large downloads wait for Wi-Fi, ask first or always go.
- **Rules and edge cases:**
  1. Ask first is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Performance; data.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### MVW-002 Size

- **Parent / sub-features:** Settings -> Performance -> Wi-Fi only downloads
- **What it does:** the size is shown before asking.
- **Rules and edge cases:**
  1. Units follow the file size units setting, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Performance; data.
- **Dependencies:** MVW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Size behavior (unit tests).
  - [ ] Size display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### MVW-003 Queue

- **Parent / sub-features:** Settings -> Performance -> Wi-Fi only downloads
- **What it does:** waiting items show their state.
- **Rules and edge cases:**
  1. The state is plain text, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Performance; data.
- **Dependencies:** MVW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Queue behavior (unit tests).
  - [ ] Queue display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### MVW-004 Override

- **Parent / sub-features:** Settings -> Performance -> Wi-Fi only downloads
- **What it does:** one action downloads now.
- **Rules and edge cases:**
  1. The override is per item, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Performance; data.
- **Dependencies:** MVW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Override behavior (unit tests).
  - [ ] Override display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### MVW-005 Reset

- **Parent / sub-features:** Settings -> Performance -> Wi-Fi only downloads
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
- **Repo placement:** Settings -> Performance; data.
- **Dependencies:** MVW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
