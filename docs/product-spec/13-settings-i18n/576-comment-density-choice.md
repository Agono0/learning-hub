# 13.576 Comment density choice (detailed entries)

Header: repo checked at commit 015a201. Template: `../00-entry-template.md`. Entry ids: BSL-001+.

This file details the BSL block: how tightly comments are packed. Every entry follows the entry template.

### BSL-001 Style choices

- **Parent / sub-features:** Settings -> Appearance -> Comment density choice
- **What it does:** roomy, standard or compact.
- **Rules and edge cases:**
  1. Standard is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Appearance; comments.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### BSL-002 Touch

- **Parent / sub-features:** Settings -> Appearance -> Comment density choice
- **What it does:** compact keeps targets apart.
- **Rules and edge cases:**
  1. The minimum target gap holds, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; comments.
- **Dependencies:** BSL-001, the Settings interface options.
- **Acceptance:**
  - [ ] Touch behavior (unit tests).
  - [ ] Touch display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### BSL-003 Large text

- **Parent / sub-features:** Settings -> Appearance -> Comment density choice
- **What it does:** text size grows each comment.
- **Rules and edge cases:**
  1. No clipped text, tested.
  2. Zoom keeps it usable, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; comments.
- **Dependencies:** BSL-001, the Settings interface options.
- **Acceptance:**
  - [ ] Large text behavior (unit tests).
  - [ ] Large text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### BSL-004 Separate

- **Parent / sub-features:** Settings -> Appearance -> Comment density choice
- **What it does:** the setting is not row density.
- **Rules and edge cases:**
  1. Row density stays unchanged, tested.
  2. Help text explains, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; comments.
- **Dependencies:** BSL-001, the Settings interface options.
- **Acceptance:**
  - [ ] Separate behavior (unit tests).
  - [ ] Separate display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### BSL-005 Reset

- **Parent / sub-features:** Settings -> Appearance -> Comment density choice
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
- **Repo placement:** Settings -> Appearance; comments.
- **Dependencies:** BSL-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
