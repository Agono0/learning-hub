# 13.364 Language change confirmation (detailed entries)

Header: repo checked at commit 65d4bb8. Template: `../00-entry-template.md`. Entry ids: SNT-001+.

This file details the SNT block: what happens when the interface language changes. Every entry follows the entry template.

### SNT-001 Style choices

- **Parent / sub-features:** Settings -> Language -> Changing language
- **What it does:** a change applies at once, after a preview, or after a restart.
- **Rules and edge cases:**
  1. After a preview is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Language; wording.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### SNT-002 Preview

- **Parent / sub-features:** Settings -> Language -> Changing language
- **What it does:** the preview shows a sample screen.
- **Rules and edge cases:**
  1. A sample uses the new language and direction, tested.
  2. Cancel is one action, tested.
  3. Tests cover each, tested.
  4. Focus is kept, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; wording.
- **Dependencies:** SNT-001, the Settings interface options.
- **Acceptance:**
  - [ ] Preview behavior (unit tests).
  - [ ] Preview display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### SNT-003 Keeping place

- **Parent / sub-features:** Settings -> Language -> Changing language
- **What it does:** the learner keeps their place.
- **Rules and edge cases:**
  1. Open screens reload in place, tested.
  2. Typed text is kept, tested.
  3. Tests cover each, tested.
  4. Scroll position is kept, tested.
  5. No data is lost, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; wording.
- **Dependencies:** SNT-001, the Settings interface options.
- **Acceptance:**
  - [ ] Keeping place behavior (unit tests).
  - [ ] Keeping place display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### SNT-004 Safe return

- **Parent / sub-features:** Settings -> Language -> Changing language
- **What it does:** a bad choice is easy to undo.
- **Rules and edge cases:**
  1. A text line explains how to go back, tested.
  2. Back is a labeled button, tested.
  3. Tests cover each, tested.
  4. The old language shows a short hint, tested.
  5. The setting is reachable in either language, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; wording.
- **Dependencies:** SNT-001, the Settings interface options.
- **Acceptance:**
  - [ ] Safe return behavior (unit tests).
  - [ ] Safe return display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### SNT-005 Reset

- **Parent / sub-features:** Settings -> Language -> Changing language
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
- **Repo placement:** Settings -> Language; wording.
- **Dependencies:** SNT-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
