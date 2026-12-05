# 13.479 File name display length (detailed entries)

Header: repo checked at commit 85ed296. Template: `../00-entry-template.md`. Entry ids: ZAM-001+.

This file details the ZAM block: how long file names are shown. Every entry follows the entry template.

### ZAM-001 Style choices

- **Parent / sub-features:** Settings -> Reading -> File name display length
- **What it does:** names show in full, shortened in the middle or at the end.
- **Rules and edge cases:**
  1. Shortened in the middle is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Reading; files.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### ZAM-002 Extension

- **Parent / sub-features:** Settings -> Reading -> File name display length
- **What it does:** the extension is always kept.
- **Rules and edge cases:**
  1. Short forms never hide it, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; files.
- **Dependencies:** ZAM-001, the Settings interface options.
- **Acceptance:**
  - [ ] Extension behavior (unit tests).
  - [ ] Extension display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Names are isolated from surrounding text.

### ZAM-003 Mixed text

- **Parent / sub-features:** Settings -> Reading -> File name display length
- **What it does:** Arabic names keep their order.
- **Rules and edge cases:**
  1. Direction isolation applies, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; files.
- **Dependencies:** ZAM-001, the Settings interface options.
- **Acceptance:**
  - [ ] Mixed text behavior (unit tests).
  - [ ] Mixed text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Names are isolated from surrounding text.

### ZAM-004 Full name

- **Parent / sub-features:** Settings -> Reading -> File name display length
- **What it does:** the full name is always reachable.
- **Rules and edge cases:**
  1. Tooltip or detail shows it, tested.
  2. Screen readers hear it, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; files.
- **Dependencies:** ZAM-001, the Settings interface options.
- **Acceptance:**
  - [ ] Full name behavior (unit tests).
  - [ ] Full name display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Names are isolated from surrounding text.

### ZAM-005 Reset

- **Parent / sub-features:** Settings -> Reading -> File name display length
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
- **Repo placement:** Settings -> Reading; files.
- **Dependencies:** ZAM-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
