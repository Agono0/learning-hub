# 13.386 Autofocus on open (detailed entries)

Header: repo checked at commit 6875932. Template: `../00-entry-template.md`. Entry ids: BHK-001+.

This file details the BHK block: where focus goes when a page or dialog opens. Every entry follows the entry template.

### BHK-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Focus on open
- **What it does:** focus goes to the first field, to the title or stays where it was.
- **Rules and edge cases:**
  1. To the title is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### BHK-002 Screen readers

- **Parent / sub-features:** Settings -> Interface -> Focus on open
- **What it does:** focus order is announced once.
- **Rules and edge cases:**
  1. The title is spoken first, tested.
  2. Fields follow in order, tested.
  3. Tests cover each, tested.
  4. No repeated reading, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** BHK-001, the Settings interface options.
- **Acceptance:**
  - [ ] Screen readers behavior (unit tests).
  - [ ] Screen readers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### BHK-003 Touch keyboards

- **Parent / sub-features:** Settings -> Interface -> Focus on open
- **What it does:** a keyboard does not pop up uninvited.
- **Rules and edge cases:**
  1. Focus on a field opens the keyboard only on tap, tested.
  2. The choice is stated in text, tested.
  3. Tests cover each, tested.
  4. The choice persists per device, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** BHK-001, the Settings interface options.
- **Acceptance:**
  - [ ] Touch keyboards behavior (unit tests).
  - [ ] Touch keyboards display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### BHK-004 Return

- **Parent / sub-features:** Settings -> Interface -> Focus on open
- **What it does:** closing returns focus to the opener.
- **Rules and edge cases:**
  1. The opener is kept, tested.
  2. Tests cover each, tested.
  3. Scroll position is kept, tested.
  4. No lost focus, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** BHK-001, the Settings interface options.
- **Acceptance:**
  - [ ] Return behavior (unit tests).
  - [ ] Return display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### BHK-005 Reset

- **Parent / sub-features:** Settings -> Interface -> Focus on open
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
- **Dependencies:** BHK-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
