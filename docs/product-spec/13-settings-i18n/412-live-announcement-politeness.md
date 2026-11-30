# 13.412 Live announcement politeness (detailed entries)

Header: repo checked at commit 3dd521d. Template: `../00-entry-template.md`. Entry ids: JRX-001+.

This file details the JRX block: how screen readers hear updates. Every entry follows the entry template.

### JRX-001 Style choices

- **Parent / sub-features:** Settings -> Accessibility -> Announcements
- **What it does:** updates are announced politely, urgently only or not at all.
- **Rules and edge cases:**
  1. Politely is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Accessibility; speech.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### JRX-002 Urgent only

- **Parent / sub-features:** Settings -> Accessibility -> Announcements
- **What it does:** urgent items interrupt, others wait.
- **Rules and edge cases:**
  1. The list of urgent items is stated in text, tested.
  2. Errors are urgent, tested.
  3. Tests cover each, tested.
  4. Preview plays each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; speech.
- **Dependencies:** JRX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Urgent only behavior (unit tests).
  - [ ] Urgent only display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### JRX-003 Timers

- **Parent / sub-features:** Settings -> Accessibility -> Announcements
- **What it does:** timers announce at set steps.
- **Rules and edge cases:**
  1. Steps are proposals [unverified], tested.
  2. Exam timers keep their own rule, tested.
  3. Tests cover each, tested.
  4. No per-second speech, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; speech.
- **Dependencies:** JRX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Timers behavior (unit tests).
  - [ ] Timers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### JRX-004 Duplicates

- **Parent / sub-features:** Settings -> Accessibility -> Announcements
- **What it does:** the same message is never read twice.
- **Rules and edge cases:**
  1. Repeats are merged, tested.
  2. Tests cover each, tested.
  3. Words localize, tested.
  4. Spoken once, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; speech.
- **Dependencies:** JRX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Duplicates behavior (unit tests).
  - [ ] Duplicates display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### JRX-005 Reset

- **Parent / sub-features:** Settings -> Accessibility -> Announcements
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
- **Repo placement:** Settings -> Accessibility; speech.
- **Dependencies:** JRX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
