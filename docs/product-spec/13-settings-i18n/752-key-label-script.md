# 13.752 Key label script (detailed entries)

Header: repo checked at commit 23bbae5. Template: `../00-entry-template.md`. Entry ids: UPA-001+.

This file details the UPA block: which script keys are labelled with. Every entry follows the entry template.

### UPA-001 Style choices

- **Parent / sub-features:** Settings -> Input -> Key label script
- **What it does:** input language, Latin or both.
- **Rules and edge cases:**
  1. Input language is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Input; keyboard.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### UPA-002 Languages

- **Parent / sub-features:** Settings -> Input -> Key label script
- **What it does:** Arabic and Latin labels are both available.
- **Rules and edge cases:**
  1. Layouts per language are proposals [unverified], tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Input; keyboard.
- **Dependencies:** UPA-001, the Settings interface options.
- **Acceptance:**
  - [ ] Languages behavior (unit tests).
  - [ ] Languages display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Labels keep their own direction.

### UPA-003 Motor access

- **Parent / sub-features:** Settings -> Input -> Key label script
- **What it does:** values stay inside a usable range.
- **Rules and edge cases:**
  1. The range is stated in text, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Input; keyboard.
- **Dependencies:** UPA-001, the Settings interface options.
- **Acceptance:**
  - [ ] Motor access behavior (unit tests).
  - [ ] Motor access display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Labels keep their own direction.

### UPA-004 Scope

- **Parent / sub-features:** Settings -> Input -> Key label script
- **What it does:** the setting is separate from the system setting.
- **Rules and edge cases:**
  1. The system rule wins when stricter, tested.
  2. Preview shows each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Input; keyboard.
- **Dependencies:** UPA-001, the Settings interface options.
- **Acceptance:**
  - [ ] Scope behavior (unit tests).
  - [ ] Scope display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Labels keep their own direction.

### UPA-005 Reset

- **Parent / sub-features:** Settings -> Input -> Key label script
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
- **Repo placement:** Settings -> Input; keyboard.
- **Dependencies:** UPA-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
