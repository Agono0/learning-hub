# 13.300 Dropdown search threshold (detailed entries)

Header: repo checked at commit 9708152. Template: `../00-entry-template.md`. Entry ids: MTW-001+.

This file details the MTW block: when long dropdown lists gain a search box. Every entry follows the entry template.

### MTW-001 Threshold choices

- **Parent / sub-features:** Settings -> Interface -> Dropdowns
- **What it does:** dropdowns gain a search box above ten, twenty or fifty items.
- **Rules and edge cases:**
  1. Twenty is the default, tested.
  2. Values are proposals [unverified], tested.
  3. The choice persists per device, tested.
  4. A preview list shows each, tested.
  5. Short lists never show a search box, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Threshold choices behavior (unit tests).
  - [ ] Threshold choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### MTW-002 Search behavior

- **Parent / sub-features:** Settings -> Interface -> Dropdowns
- **What it does:** the search filters as the learner types.
- **Rules and edge cases:**
  1. Matching ignores case, tested.
  2. Matching ignores direction marks, tested.
  3. Results keep the original order, tested.
  4. Tests cover each, tested.
  5. Empty results say so, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** MTW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Search behavior behavior (unit tests).
  - [ ] Search behavior display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic matching rules follow the platform [unverified].

### MTW-003 Dropdown keyboard use

- **Parent / sub-features:** Settings -> Interface -> Dropdowns
- **What it does:** dropdowns work by keyboard.
- **Rules and edge cases:**
  1. Arrow keys move through items, tested.
  2. Type-ahead jumps to items, tested.
  3. Enter picks the item, tested.
  4. Escape closes and returns focus, tested.
  5. Screen readers hear the count, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** MTW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Dropdown keyboard use behavior (unit tests).
  - [ ] Dropdown keyboard use display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arrow keys follow list order.

### MTW-004 Dropdown on touch

- **Parent / sub-features:** Settings -> Interface -> Dropdowns
- **What it does:** touch devices use the system picker for short lists.
- **Rules and edge cases:**
  1. System picker is used under the threshold, tested.
  2. The app list is used above it, tested.
  3. Tests cover each, tested.
  4. Search never covers the list, tested.
  5. Selected items are marked in text, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** MTW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Dropdown on touch behavior (unit tests).
  - [ ] Dropdown on touch display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** List direction follows the locale.

### MTW-005 Dropdown settings reset

- **Parent / sub-features:** Settings -> Interface -> Dropdowns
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
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** MTW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Dropdown settings reset behavior (unit tests).
  - [ ] Dropdown settings reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
