# 13.468 Link new tab hint (detailed entries)

Header: repo checked at commit d204e39. Template: `../00-entry-template.md`. Entry ids: HKY-001+.

This file details the HKY block: whether links that open elsewhere carry a hint. Every entry follows the entry template.

### HKY-001 Style choices

- **Parent / sub-features:** Settings -> Reading -> Link new tab hint
- **What it does:** a small icon, a text hint or no hint.
- **Rules and edge cases:**
  1. Icon is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Reading; links.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### HKY-002 Screen readers

- **Parent / sub-features:** Settings -> Reading -> Link new tab hint
- **What it does:** the hint is read in plain words.
- **Rules and edge cases:**
  1. Labels localize, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; links.
- **Dependencies:** HKY-001, the Settings interface options.
- **Acceptance:**
  - [ ] Screen readers behavior (unit tests).
  - [ ] Screen readers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Icon sits on the end side.

### HKY-003 Not icon alone

- **Parent / sub-features:** Settings -> Reading -> Link new tab hint
- **What it does:** the icon has a text alternative.
- **Rules and edge cases:**
  1. Contrast is kept, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; links.
- **Dependencies:** HKY-001, the Settings interface options.
- **Acceptance:**
  - [ ] Not icon alone behavior (unit tests).
  - [ ] Not icon alone display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Icon sits on the end side.

### HKY-004 Scope

- **Parent / sub-features:** Settings -> Reading -> Link new tab hint
- **What it does:** the hint covers links to other sites.
- **Rules and edge cases:**
  1. In-app links carry none, tested.
  2. The scope is stated in text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; links.
- **Dependencies:** HKY-001, the Settings interface options.
- **Acceptance:**
  - [ ] Scope behavior (unit tests).
  - [ ] Scope display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Icon sits on the end side.

### HKY-005 Reset

- **Parent / sub-features:** Settings -> Reading -> Link new tab hint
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
- **Repo placement:** Settings -> Reading; links.
- **Dependencies:** HKY-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
