# 13.349 Error page detail level (detailed entries)

Header: repo checked at commit 344d1fc. Template: `../00-entry-template.md`. Entry ids: MQX-001+.

This file details the MQX block: how much detail an error page gives. Every entry follows the entry template.

### MQX-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Error pages
- **What it does:** errors show a short message, steps, or technical detail.
- **Rules and edge cases:**
  1. Short message is the default, tested.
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

### MQX-002 Plain wording

- **Parent / sub-features:** Settings -> Interface -> Error pages
- **What it does:** the message says what to do.
- **Rules and edge cases:**
  1. Text is short, tested.
  2. Text localizes, tested.
  3. Tests cover each, tested.
  4. Retry is a labeled button, tested.
  5. No blame wording, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; feedback.
- **Dependencies:** MQX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Plain wording behavior (unit tests).
  - [ ] Plain wording display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### MQX-003 Technical detail

- **Parent / sub-features:** Settings -> Interface -> Error pages
- **What it does:** technical detail is on request.
- **Rules and edge cases:**
  1. A details control reveals it, tested.
  2. Details hold no personal data, tested.
  3. Tests cover each, tested.
  4. Copy is offered, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; feedback.
- **Dependencies:** MQX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Technical detail behavior (unit tests).
  - [ ] Technical detail display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### MQX-004 Error focus

- **Parent / sub-features:** Settings -> Interface -> Error pages
- **What it does:** focus lands on the message.
- **Rules and edge cases:**
  1. Screen readers hear it once, tested.
  2. Focus is kept after retry, tested.
  3. Tests cover each, tested.
  4. Back works, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; feedback.
- **Dependencies:** MQX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Error focus behavior (unit tests).
  - [ ] Error focus display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### MQX-005 Reset

- **Parent / sub-features:** Settings -> Interface -> Error pages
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
- **Dependencies:** MQX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
