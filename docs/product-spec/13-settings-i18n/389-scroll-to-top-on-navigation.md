# 13.389 Scroll to top on navigation (detailed entries)

Header: repo checked at commit 6875932. Template: `../00-entry-template.md`. Entry ids: FLN-001+.

This file details the FLN block: where the view starts after opening a page. Every entry follows the entry template.

### FLN-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> New pages
- **What it does:** new pages start at the top, restore the last place or start at the content.
- **Rules and edge cases:**
  1. Start at the content is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; navigation.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### FLN-002 Skip links

- **Parent / sub-features:** Settings -> Interface -> New pages
- **What it does:** a skip link reaches the content.
- **Rules and edge cases:**
  1. Skip link is the first focus stop, tested.
  2. Its text localizes, tested.
  3. Tests cover each, tested.
  4. It is visible on focus, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; navigation.
- **Dependencies:** FLN-001, the Settings interface options.
- **Acceptance:**
  - [ ] Skip links behavior (unit tests).
  - [ ] Skip links display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### FLN-003 Back and forward

- **Parent / sub-features:** Settings -> Interface -> New pages
- **What it does:** returning restores the place.
- **Rules and edge cases:**
  1. Place is kept per page, tested.
  2. Forms keep typed text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; navigation.
- **Dependencies:** FLN-001, the Settings interface options.
- **Acceptance:**
  - [ ] Back and forward behavior (unit tests).
  - [ ] Back and forward display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### FLN-004 Announcements

- **Parent / sub-features:** Settings -> Interface -> New pages
- **What it does:** page changes are announced once.
- **Rules and edge cases:**
  1. The title is spoken, tested.
  2. No duplicate speech, tested.
  3. Tests cover each, tested.
  4. Focus follows the choice, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; navigation.
- **Dependencies:** FLN-001, the Settings interface options.
- **Acceptance:**
  - [ ] Announcements behavior (unit tests).
  - [ ] Announcements display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### FLN-005 Reset

- **Parent / sub-features:** Settings -> Interface -> New pages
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
- **Repo placement:** Settings -> Interface; navigation.
- **Dependencies:** FLN-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
