# 13.316 Loading spinner style (detailed entries)

Header: repo checked at commit eee9603. Template: `../00-entry-template.md`. Entry ids: WRH-001+.

This file details the WRH block: how waiting states look. Every entry follows the entry template.

### WRH-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Loading
- **What it does:** waiting shows a spinner, a skeleton or plain text.
- **Rules and edge cases:**
  1. Skeleton is the default, tested.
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

### WRH-002 Waiting text

- **Parent / sub-features:** Settings -> Interface -> Loading
- **What it does:** a text line says what is loading.
- **Rules and edge cases:**
  1. Text is short, tested.
  2. Text localizes, tested.
  3. Long waits show more detail, tested.
  4. Tests cover each, tested.
  5. Screen readers hear it once, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; feedback.
- **Dependencies:** WRH-001, the Settings interface options.
- **Acceptance:**
  - [ ] Waiting text behavior (unit tests).
  - [ ] Waiting text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### WRH-003 Motion

- **Parent / sub-features:** Settings -> Interface -> Loading
- **What it does:** spinners follow the motion setting.
- **Rules and edge cases:**
  1. Reduced motion shows static text, tested.
  2. No flashing, tested.
  3. Tests cover each, tested.
  4. Help text explains, tested.
  5. Skeletons stop pulsing, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; feedback.
- **Dependencies:** WRH-001, the Settings interface options.
- **Acceptance:**
  - [ ] Motion behavior (unit tests).
  - [ ] Motion display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### WRH-004 Timeouts

- **Parent / sub-features:** Settings -> Interface -> Loading
- **What it does:** long waits offer a retry.
- **Rules and edge cases:**
  1. Retry is a labeled button, tested.
  2. The wait limit is shown as text, tested.
  3. Tests cover each, tested.
  4. Errors are plain, tested.
  5. Focus is kept, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; feedback.
- **Dependencies:** WRH-001, the Settings interface options.
- **Acceptance:**
  - [ ] Timeouts behavior (unit tests).
  - [ ] Timeouts display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.

### WRH-005 Reset

- **Parent / sub-features:** Settings -> Interface -> Loading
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
- **Dependencies:** WRH-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
