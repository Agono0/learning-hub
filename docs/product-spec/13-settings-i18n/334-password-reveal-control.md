# 13.334 Password reveal control (detailed entries)

Header: repo checked at commit 7b9de55. Template: `../00-entry-template.md`. Entry ids: TKB-001+.

This file details the TKB block: how a show-password control behaves. Every entry follows the entry template.

### TKB-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Password fields
- **What it does:** the reveal control is a toggle, hold to show or off.
- **Rules and edge cases:**
  1. Toggle is the default, tested.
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

### TKB-002 Auto hide

- **Parent / sub-features:** Settings -> Interface -> Password fields
- **What it does:** revealed text hides again.
- **Rules and edge cases:**
  1. It hides on leaving the field, tested.
  2. Hide time is shown as text, tested.
  3. Tests cover each, tested.
  4. Screen readers hear the state, tested.
  5. The choice persists per device, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** TKB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Auto hide behavior (unit tests).
  - [ ] Auto hide display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### TKB-003 Reveal control name

- **Parent / sub-features:** Settings -> Interface -> Password fields
- **What it does:** the control has a text name.
- **Rules and edge cases:**
  1. Name says show or hide, tested.
  2. Name localizes, tested.
  3. Tests cover each, tested.
  4. State is spoken, tested.
  5. Touch target keeps the minimum, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** TKB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reveal control name behavior (unit tests).
  - [ ] Reveal control name display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Control sits on the reading end side.

### TKB-004 Password direction

- **Parent / sub-features:** Settings -> Interface -> Password fields
- **What it does:** typed text keeps its own direction.
- **Rules and edge cases:**
  1. Mixed scripts display in order, tested.
  2. Tests cover each, tested.
  3. Digits in either set are kept as typed, tested.
  4. Paste is not altered, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** TKB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Password direction behavior (unit tests).
  - [ ] Password direction display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Typed text keeps its direction.

### TKB-005 Reset

- **Parent / sub-features:** Settings -> Interface -> Password fields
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
- **Dependencies:** TKB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
