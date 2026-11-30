# 13.326 Time picker style (detailed entries)

Header: repo checked at commit 7b9de55. Template: `../00-entry-template.md`. Entry ids: KSL-001+.

This file details the KSL block: how time fields let the learner choose a time. Every entry follows the entry template.

### KSL-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Time fields
- **What it does:** times use a list, a wheel or typed digits.
- **Rules and edge cases:**
  1. List is the default, tested.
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

### KSL-002 Clock format

- **Parent / sub-features:** Settings -> Interface -> Time fields
- **What it does:** 12 or 24 hour display follows the setting.
- **Rules and edge cases:**
  1. Format follows the time format setting, tested.
  2. AM and PM words localize, tested.
  3. Tests cover each, tested.
  4. Typed input accepts either, tested.
  5. Ambiguous input asks for a confirm, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** KSL-001, the Settings interface options.
- **Acceptance:**
  - [ ] Clock format behavior (unit tests).
  - [ ] Clock format display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Words localize.

### KSL-003 Time keyboard use

- **Parent / sub-features:** Settings -> Interface -> Time fields
- **What it does:** time fields work by keyboard.
- **Rules and edge cases:**
  1. Arrow keys step, tested.
  2. Typing jumps between parts, tested.
  3. Focus ring is visible, tested.
  4. Value is spoken, tested.
  5. Tests cover each key, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** KSL-001, the Settings interface options.
- **Acceptance:**
  - [ ] Time keyboard use behavior (unit tests).
  - [ ] Time keyboard use display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Part order follows the locale.

### KSL-004 Step size

- **Parent / sub-features:** Settings -> Interface -> Time fields
- **What it does:** minutes step in five, fifteen or one.
- **Rules and edge cases:**
  1. Five is the default [unverified], tested.
  2. Typed values are never rounded silently, tested.
  3. Tests cover each, tested.
  4. The choice persists per device, tested.
  5. Preview shows each, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** KSL-001, the Settings interface options.
- **Acceptance:**
  - [ ] Step size behavior (unit tests).
  - [ ] Step size display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### KSL-005 Reset

- **Parent / sub-features:** Settings -> Interface -> Time fields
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
- **Dependencies:** KSL-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
