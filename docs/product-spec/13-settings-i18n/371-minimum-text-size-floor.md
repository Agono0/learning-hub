# 13.371 Minimum text size floor (detailed entries)

Header: repo checked at commit f242682. Template: `../00-entry-template.md`. Entry ids: JLQ-001+.

This file details the JLQ block: the smallest size any text may shrink to. Every entry follows the entry template.

### JLQ-001 Style choices

- **Parent / sub-features:** Settings -> Accessibility -> Text size floor
- **What it does:** the floor is standard, larger or largest.
- **Rules and edge cases:**
  1. Standard is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Accessibility; text.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### JLQ-002 Dense views

- **Parent / sub-features:** Settings -> Accessibility -> Text size floor
- **What it does:** dense views respect the floor.
- **Rules and edge cases:**
  1. Tables and lists grow, not clip, tested.
  2. Horizontal scroll is a last resort, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; text.
- **Dependencies:** JLQ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Dense views behavior (unit tests).
  - [ ] Dense views display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### JLQ-003 Relation to text size

- **Parent / sub-features:** Settings -> Accessibility -> Text size floor
- **What it does:** the floor works with the text size setting.
- **Rules and edge cases:**
  1. The larger value wins, tested.
  2. The rule is stated in text, tested.
  3. Tests cover each, tested.
  4. Zoom keeps it usable, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; text.
- **Dependencies:** JLQ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Relation to text size behavior (unit tests).
  - [ ] Relation to text size display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### JLQ-004 Labels

- **Parent / sub-features:** Settings -> Accessibility -> Text size floor
- **What it does:** small labels follow the floor.
- **Rules and edge cases:**
  1. Captions and badges follow it, tested.
  2. Icons scale with it, tested.
  3. Tests cover each, tested.
  4. Truncation is the last resort, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; text.
- **Dependencies:** JLQ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Labels behavior (unit tests).
  - [ ] Labels display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### JLQ-005 Reset

- **Parent / sub-features:** Settings -> Accessibility -> Text size floor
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
- **Repo placement:** Settings -> Accessibility; text.
- **Dependencies:** JLQ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
