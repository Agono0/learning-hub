# 13.411 Selected row style (detailed entries)

Header: repo checked at commit 3dd521d. Template: `../00-entry-template.md`. Entry ids: HQV-001+.

This file details the HQV block: how a selected row looks. Every entry follows the entry template.

### HQV-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Lists
- **What it does:** a selected row shows a fill, an outline or a mark.
- **Rules and edge cases:**
  1. Fill and mark is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### HQV-002 Not color alone

- **Parent / sub-features:** Settings -> Interface -> Lists
- **What it does:** selection is not shown by color alone.
- **Rules and edge cases:**
  1. A mark or outline is always present, tested.
  2. State is spoken, tested.
  3. Tests cover each, tested.
  4. Contrast is kept, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** HQV-001, the Settings interface options.
- **Acceptance:**
  - [ ] Not color alone behavior (unit tests).
  - [ ] Not color alone display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### HQV-003 Edge

- **Parent / sub-features:** Settings -> Interface -> Lists
- **What it does:** the mark sits on the reading start side.
- **Rules and edge cases:**
  1. Side mirrors, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. Touch targets keep the minimum, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** HQV-001, the Settings interface options.
- **Acceptance:**
  - [ ] Edge behavior (unit tests).
  - [ ] Edge display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Side mirrors.

### HQV-004 Multiple selection

- **Parent / sub-features:** Settings -> Interface -> Lists
- **What it does:** many selected rows stay readable.
- **Rules and edge cases:**
  1. Count is text, tested.
  2. Focus ring differs from selection, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** HQV-001, the Settings interface options.
- **Acceptance:**
  - [ ] Multiple selection behavior (unit tests).
  - [ ] Multiple selection display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### HQV-005 Reset

- **Parent / sub-features:** Settings -> Interface -> Lists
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
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** HQV-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
