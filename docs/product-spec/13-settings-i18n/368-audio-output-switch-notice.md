# 13.368 Audio output switch notice (detailed entries)

Header: repo checked at commit f242682. Template: `../00-entry-template.md`. Entry ids: FGB-001+.

This file details the FGB block: what happens when headphones connect or disconnect. Every entry follows the entry template.

### FGB-001 Style choices

- **Parent / sub-features:** Settings -> Media -> Audio output
- **What it does:** audio pauses, continues quietly or continues as is on a change.
- **Rules and edge cases:**
  1. Pauses is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Media; playback.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### FGB-002 Notice

- **Parent / sub-features:** Settings -> Media -> Audio output
- **What it does:** a short text says what changed.
- **Rules and edge cases:**
  1. Text names the output, tested.
  2. Spoken once, tested.
  3. Tests cover each, tested.
  4. Dismiss is one action, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Media; playback.
- **Dependencies:** FGB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Notice behavior (unit tests).
  - [ ] Notice display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### FGB-003 Volume safety

- **Parent / sub-features:** Settings -> Media -> Audio output
- **What it does:** a new output starts at a safe volume.
- **Rules and edge cases:**
  1. Volume follows the volume mixer setting, tested.
  2. No sudden jumps, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Media; playback.
- **Dependencies:** FGB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Volume safety behavior (unit tests).
  - [ ] Volume safety display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### FGB-004 Resume

- **Parent / sub-features:** Settings -> Media -> Audio output
- **What it does:** resuming is a deliberate action.
- **Rules and edge cases:**
  1. Resume is a labeled button, tested.
  2. Position is kept, tested.
  3. Tests cover each, tested.
  4. Keyboard use is complete, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Media; playback.
- **Dependencies:** FGB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Resume behavior (unit tests).
  - [ ] Resume display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### FGB-005 Reset

- **Parent / sub-features:** Settings -> Media -> Audio output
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
- **Repo placement:** Settings -> Media; playback.
- **Dependencies:** FGB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
