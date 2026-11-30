# 13.424 Disabled control explanation (detailed entries)

Header: repo checked at commit 3dd521d. Template: `../00-entry-template.md`. Entry ids: YHN-001+.

This file details the YHN block: how disabled controls explain themselves. Every entry follows the entry template.

### YHN-001 Style choices

- **Parent / sub-features:** Settings -> Accessibility -> Disabled controls
- **What it does:** disabled controls say why, stay quiet or are hidden.
- **Rules and edge cases:**
  1. Say why is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Accessibility; forms.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### YHN-002 Reachable

- **Parent / sub-features:** Settings -> Accessibility -> Disabled controls
- **What it does:** disabled controls can still be focused for the reason.
- **Rules and edge cases:**
  1. The reason is linked to the control, tested.
  2. Tests cover each, tested.
  3. Spoken once, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; forms.
- **Dependencies:** YHN-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reachable behavior (unit tests).
  - [ ] Reachable display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### YHN-003 Wording

- **Parent / sub-features:** Settings -> Accessibility -> Disabled controls
- **What it does:** reasons are short and plain.
- **Rules and edge cases:**
  1. Text names what to do, tested.
  2. Text localizes, tested.
  3. Tests cover each, tested.
  4. No blame wording, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; forms.
- **Dependencies:** YHN-001, the Settings interface options.
- **Acceptance:**
  - [ ] Wording behavior (unit tests).
  - [ ] Wording display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### YHN-004 Hidden option

- **Parent / sub-features:** Settings -> Accessibility -> Disabled controls
- **What it does:** hidden controls are listed on request.
- **Rules and edge cases:**
  1. A text list is available, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. Nothing is hidden from screen readers by mistake, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; forms.
- **Dependencies:** YHN-001, the Settings interface options.
- **Acceptance:**
  - [ ] Hidden option behavior (unit tests).
  - [ ] Hidden option display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### YHN-005 Reset

- **Parent / sub-features:** Settings -> Accessibility -> Disabled controls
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
- **Repo placement:** Settings -> Accessibility; forms.
- **Dependencies:** YHN-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
