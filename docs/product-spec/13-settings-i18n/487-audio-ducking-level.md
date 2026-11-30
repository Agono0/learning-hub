# 13.487 Audio ducking level (detailed entries)

Header: repo checked at commit e792099. Template: `../00-entry-template.md`. Entry ids: KQR-001+.

This file details the KQR block: how much other sound is lowered during speech. Every entry follows the entry template.

### KQR-001 Style choices

- **Parent / sub-features:** Settings -> Accessibility -> Audio ducking level
- **What it does:** other sound is lowered a little, a lot, or not at all.
- **Rules and edge cases:**
  1. A little is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Accessibility; audio.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### KQR-002 Scope

- **Parent / sub-features:** Settings -> Accessibility -> Audio ducking level
- **What it does:** the setting covers app audio only.
- **Rules and edge cases:**
  1. System audio is untouched, tested.
  2. The scope is stated in text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; audio.
- **Dependencies:** KQR-001, the Settings interface options.
- **Acceptance:**
  - [ ] Scope behavior (unit tests).
  - [ ] Scope display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### KQR-003 Screen readers

- **Parent / sub-features:** Settings -> Accessibility -> Audio ducking level
- **What it does:** speech from assistive tools wins.
- **Rules and edge cases:**
  1. App audio yields, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; audio.
- **Dependencies:** KQR-001, the Settings interface options.
- **Acceptance:**
  - [ ] Screen readers behavior (unit tests).
  - [ ] Screen readers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### KQR-004 Preview

- **Parent / sub-features:** Settings -> Accessibility -> Audio ducking level
- **What it does:** a short sample shows the level.
- **Rules and edge cases:**
  1. Preview respects silent mode, tested.
  2. Labels localize, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; audio.
- **Dependencies:** KQR-001, the Settings interface options.
- **Acceptance:**
  - [ ] Preview behavior (unit tests).
  - [ ] Preview display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### KQR-005 Reset

- **Parent / sub-features:** Settings -> Accessibility -> Audio ducking level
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
- **Repo placement:** Settings -> Accessibility; audio.
- **Dependencies:** KQR-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
