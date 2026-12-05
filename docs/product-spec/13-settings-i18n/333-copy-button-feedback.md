# 13.333 Copy button feedback (detailed entries)

Header: repo checked at commit 7b9de55. Template: `../00-entry-template.md`. Entry ids: SJV-001+.

This file details the SJV block: how copy buttons confirm. Every entry follows the entry template.

### SJV-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Copy buttons
- **What it does:** a copy confirms with a text label, a short message or a sound.
- **Rules and edge cases:**
  1. Text label is the default, tested.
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

### SJV-002 Spoken confirmation

- **Parent / sub-features:** Settings -> Interface -> Copy buttons
- **What it does:** screen readers hear the result.
- **Rules and edge cases:**
  1. Result is announced once, tested.
  2. Failure is announced, tested.
  3. Tests cover each, tested.
  4. Text localizes, tested.
  5. No sound is the only cue, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; feedback.
- **Dependencies:** SJV-001, the Settings interface options.
- **Acceptance:**
  - [ ] Spoken confirmation behavior (unit tests).
  - [ ] Spoken confirmation display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### SJV-003 Copy failure

- **Parent / sub-features:** Settings -> Interface -> Copy buttons
- **What it does:** failure explains what to do.
- **Rules and edge cases:**
  1. Text is plain, tested.
  2. A select-all fallback is offered, tested.
  3. Tests cover each, tested.
  4. Focus is kept, tested.
  5. No data is lost, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; feedback.
- **Dependencies:** SJV-001, the Settings interface options.
- **Acceptance:**
  - [ ] Copy failure behavior (unit tests).
  - [ ] Copy failure display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### SJV-004 Copy keyboard use

- **Parent / sub-features:** Settings -> Interface -> Copy buttons
- **What it does:** copy buttons work by keyboard.
- **Rules and edge cases:**
  1. Enter and Space copy, tested.
  2. Focus ring is visible, tested.
  3. Tests cover each key, tested.
  4. Label names what is copied, tested.
  5. Tab order is logical, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; feedback.
- **Dependencies:** SJV-001, the Settings interface options.
- **Acceptance:**
  - [ ] Copy keyboard use behavior (unit tests).
  - [ ] Copy keyboard use display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Tab order follows the reading direction.

### SJV-005 Reset

- **Parent / sub-features:** Settings -> Interface -> Copy buttons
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
- **Dependencies:** SJV-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
