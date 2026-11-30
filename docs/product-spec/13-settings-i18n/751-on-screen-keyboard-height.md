# 13.751 On screen keyboard height (detailed entries)

Header: repo checked at commit 23bbae5. Template: `../00-entry-template.md`. Entry ids: NHJ-001+.

This file details the NHJ block: how tall the on screen keyboard is. Every entry follows the entry template.

### NHJ-001 Style choices

- **Parent / sub-features:** Settings -> Input -> On screen keyboard height
- **What it does:** compact, standard or tall.
- **Rules and edge cases:**
  1. Standard is the default, tested.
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

### NHJ-002 Layout

- **Parent / sub-features:** Settings -> Input -> On screen keyboard height
- **What it does:** the field stays visible above the keyboard.
- **Rules and edge cases:**
  1. Layouts are tested, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Input; keyboard.
- **Dependencies:** NHJ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Layout behavior (unit tests).
  - [ ] Layout display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Keyboard layout follows the input language.

### NHJ-003 Motor access

- **Parent / sub-features:** Settings -> Input -> On screen keyboard height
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
- **Dependencies:** NHJ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Motor access behavior (unit tests).
  - [ ] Motor access display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Keyboard layout follows the input language.

### NHJ-004 Scope

- **Parent / sub-features:** Settings -> Input -> On screen keyboard height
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
- **Dependencies:** NHJ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Scope behavior (unit tests).
  - [ ] Scope display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Keyboard layout follows the input language.

### NHJ-005 Reset

- **Parent / sub-features:** Settings -> Input -> On screen keyboard height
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
- **Dependencies:** NHJ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
