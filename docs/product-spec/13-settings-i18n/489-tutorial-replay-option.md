# 13.489 Tutorial replay option (detailed entries)

Header: repo checked at commit e792099. Template: `../00-entry-template.md`. Entry ids: NTV-001+.

This file details the NTV block: whether first-use tips can be shown again. Every entry follows the entry template.

### NTV-001 Style choices

- **Parent / sub-features:** Settings -> Help -> Tutorial replay option
- **What it does:** tips stay off, replay on request or show again after updates.
- **Rules and edge cases:**
  1. Replay on request is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Help; help.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### NTV-002 Control

- **Parent / sub-features:** Settings -> Help -> Tutorial replay option
- **What it does:** replay is one labelled action.
- **Rules and edge cases:**
  1. Skipping is always possible, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Help; help.
- **Dependencies:** NTV-001, the Settings interface options.
- **Acceptance:**
  - [ ] Control behavior (unit tests).
  - [ ] Control display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Tips follow the reading direction.

### NTV-003 Scope

- **Parent / sub-features:** Settings -> Help -> Tutorial replay option
- **What it does:** replay covers tips, not data.
- **Rules and edge cases:**
  1. No settings change, tested.
  2. The scope is stated in text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Help; help.
- **Dependencies:** NTV-001, the Settings interface options.
- **Acceptance:**
  - [ ] Scope behavior (unit tests).
  - [ ] Scope display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Tips follow the reading direction.

### NTV-004 Accessibility

- **Parent / sub-features:** Settings -> Help -> Tutorial replay option
- **What it does:** tips work with every input method.
- **Rules and edge cases:**
  1. Keyboard use is complete, tested.
  2. Screen readers hear each tip, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Help; help.
- **Dependencies:** NTV-001, the Settings interface options.
- **Acceptance:**
  - [ ] Accessibility behavior (unit tests).
  - [ ] Accessibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Tips follow the reading direction.

### NTV-005 Reset

- **Parent / sub-features:** Settings -> Help -> Tutorial replay option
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
- **Repo placement:** Settings -> Help; help.
- **Dependencies:** NTV-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
