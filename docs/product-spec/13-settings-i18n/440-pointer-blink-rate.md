# 13.440 Caret blink rate (detailed entries)

Header: repo checked at commit 2c87261. Template: `../00-entry-template.md`. Entry ids: ZQW-001+.

This file details the ZQW block: how fast the text caret blinks. Every entry follows the entry template.

### ZQW-001 Style choices

- **Parent / sub-features:** Settings -> Accessibility -> Caret blink
- **What it does:** the caret follows the system, blinks slowly or does not blink.
- **Rules and edge cases:**
  1. Follows the system is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Accessibility; input.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### ZQW-002 Motion

- **Parent / sub-features:** Settings -> Accessibility -> Caret blink
- **What it does:** reduced motion stops blinking.
- **Rules and edge cases:**
  1. A steady caret stays visible, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. No flashing, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; input.
- **Dependencies:** ZQW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Motion behavior (unit tests).
  - [ ] Motion display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### ZQW-003 Visibility

- **Parent / sub-features:** Settings -> Accessibility -> Caret blink
- **What it does:** the caret stays easy to see.
- **Rules and edge cases:**
  1. Contrast is kept, tested.
  2. Width follows the caret style setting, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; input.
- **Dependencies:** ZQW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Visibility behavior (unit tests).
  - [ ] Visibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### ZQW-004 Scope

- **Parent / sub-features:** Settings -> Accessibility -> Caret blink
- **What it does:** the setting covers app text fields.
- **Rules and edge cases:**
  1. System fields are untouched, tested.
  2. The scope is stated in text, tested.
  3. Tests cover each, tested.
  4. Reset restores the default, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; input.
- **Dependencies:** ZQW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Scope behavior (unit tests).
  - [ ] Scope display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### ZQW-005 Reset

- **Parent / sub-features:** Settings -> Accessibility -> Caret blink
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
- **Repo placement:** Settings -> Accessibility; input.
- **Dependencies:** ZQW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
