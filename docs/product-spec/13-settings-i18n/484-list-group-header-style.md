# 13.484 List group header style (detailed entries)

Header: repo checked at commit 85ed296. Template: `../00-entry-template.md`. Entry ids: GHS-001+.

This file details the GHS block: how group headings look in long lists. Every entry follows the entry template.

### GHS-001 Style choices

- **Parent / sub-features:** Settings -> Appearance -> List group header style
- **What it does:** headings are plain, tinted or sticky.
- **Rules and edge cases:**
  1. Plain is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Appearance; lists.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### GHS-002 Sticky

- **Parent / sub-features:** Settings -> Appearance -> List group header style
- **What it does:** sticky headings never hide rows.
- **Rules and edge cases:**
  1. Focus scrolls clear of them, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; lists.
- **Dependencies:** GHS-001, the Settings interface options.
- **Acceptance:**
  - [ ] Sticky behavior (unit tests).
  - [ ] Sticky display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Heading alignment follows the reading direction.

### GHS-003 Contrast

- **Parent / sub-features:** Settings -> Appearance -> List group header style
- **What it does:** headings keep contrast.
- **Rules and edge cases:**
  1. Both themes are tested, tested.
  2. Not color alone, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; lists.
- **Dependencies:** GHS-001, the Settings interface options.
- **Acceptance:**
  - [ ] Contrast behavior (unit tests).
  - [ ] Contrast display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Heading alignment follows the reading direction.

### GHS-004 Screen readers

- **Parent / sub-features:** Settings -> Appearance -> List group header style
- **What it does:** headings are announced as headings.
- **Rules and edge cases:**
  1. Level is correct, tested.
  2. Labels localize, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; lists.
- **Dependencies:** GHS-001, the Settings interface options.
- **Acceptance:**
  - [ ] Screen readers behavior (unit tests).
  - [ ] Screen readers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Heading alignment follows the reading direction.

### GHS-005 Reset

- **Parent / sub-features:** Settings -> Appearance -> List group header style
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
- **Repo placement:** Settings -> Appearance; lists.
- **Dependencies:** GHS-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
