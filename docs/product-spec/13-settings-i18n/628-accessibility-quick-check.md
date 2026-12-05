# 13.628 Accessibility quick check (detailed entries)

Header: repo checked at commit 92bfbf1. Template: `../00-entry-template.md`. Entry ids: LGY-001+.

This file details the LGY block: whether a short guided check suggests settings. Every entry follows the entry template.

### LGY-001 Style choices

- **Parent / sub-features:** Settings -> Accessibility -> Accessibility quick check
- **What it does:** off or offered once.
- **Rules and edge cases:**
  1. Offered once is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Accessibility; help.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### LGY-002 Choice

- **Parent / sub-features:** Settings -> Accessibility -> Accessibility quick check
- **What it does:** the check is opt in after the offer.
- **Rules and edge cases:**
  1. Skipping is always possible, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; help.
- **Dependencies:** LGY-001, the Settings interface options.
- **Acceptance:**
  - [ ] Choice behavior (unit tests).
  - [ ] Choice display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Steps follow the reading direction.

### LGY-003 Privacy

- **Parent / sub-features:** Settings -> Accessibility -> Accessibility quick check
- **What it does:** answers stay on the device.
- **Rules and edge cases:**
  1. Nothing is sent, tested.
  2. The scope is stated in text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; help.
- **Dependencies:** LGY-001, the Settings interface options.
- **Acceptance:**
  - [ ] Privacy behavior (unit tests).
  - [ ] Privacy display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Steps follow the reading direction.

### LGY-004 Result

- **Parent / sub-features:** Settings -> Accessibility -> Accessibility quick check
- **What it does:** suggestions are never applied silently.
- **Rules and edge cases:**
  1. Each is a clear choice, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; help.
- **Dependencies:** LGY-001, the Settings interface options.
- **Acceptance:**
  - [ ] Result behavior (unit tests).
  - [ ] Result display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Steps follow the reading direction.

### LGY-005 Reset

- **Parent / sub-features:** Settings -> Accessibility -> Accessibility quick check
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
- **Repo placement:** Settings -> Accessibility; help.
- **Dependencies:** LGY-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
