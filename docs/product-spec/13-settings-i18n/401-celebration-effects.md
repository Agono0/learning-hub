# 13.401 Celebration effects (detailed entries)

Header: repo checked at commit e70a565. Template: `../00-entry-template.md`. Entry ids: THD-001+.

This file details the THD block: whether finishing something is marked with an effect. Every entry follows the entry template.

### THD-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Celebrations
- **What it does:** effects are off, small or full.
- **Rules and edge cases:**
  1. Small is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; feedback.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### THD-002 Motion

- **Parent / sub-features:** Settings -> Interface -> Celebrations
- **What it does:** reduced motion removes effects.
- **Rules and edge cases:**
  1. A text message stays, tested.
  2. No flashing, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; feedback.
- **Dependencies:** THD-001, the Settings interface options.
- **Acceptance:**
  - [ ] Motion behavior (unit tests).
  - [ ] Motion display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### THD-003 Timing

- **Parent / sub-features:** Settings -> Interface -> Celebrations
- **What it does:** effects never appear during exams or timers.
- **Rules and edge cases:**
  1. The rule is stated in text, tested.
  2. Tests cover each, tested.
  3. Focus is never moved, tested.
  4. Dismiss is one action, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; feedback.
- **Dependencies:** THD-001, the Settings interface options.
- **Acceptance:**
  - [ ] Timing behavior (unit tests).
  - [ ] Timing display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### THD-004 Wording

- **Parent / sub-features:** Settings -> Interface -> Celebrations
- **What it does:** messages are plain and short.
- **Rules and edge cases:**
  1. No pressure wording, tested.
  2. Text localizes, tested.
  3. Tests cover each, tested.
  4. Spoken once, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; feedback.
- **Dependencies:** THD-001, the Settings interface options.
- **Acceptance:**
  - [ ] Wording behavior (unit tests).
  - [ ] Wording display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### THD-005 Reset

- **Parent / sub-features:** Settings -> Interface -> Celebrations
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
- **Repo placement:** Settings -> Interface; feedback.
- **Dependencies:** THD-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
