# 13.604 Scroll wheel direction (detailed entries)

Header: repo checked at commit 9c036d3. Template: `../00-entry-template.md`. Entry ids: RKC-001+.

This file details the RKC block: which way content moves with the wheel. Every entry follows the entry template.

### RKC-001 Style choices

- **Parent / sub-features:** Settings -> Accessibility -> Scroll wheel direction
- **What it does:** follow the system, natural or classic.
- **Rules and edge cases:**
  1. Follow the system is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Accessibility; pointer.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### RKC-002 Scope

- **Parent / sub-features:** Settings -> Accessibility -> Scroll wheel direction
- **What it does:** the setting covers app scroll areas.
- **Rules and edge cases:**
  1. System behavior is untouched, tested.
  2. The scope is stated in text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; pointer.
- **Dependencies:** RKC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Scope behavior (unit tests).
  - [ ] Scope display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Horizontal scroll respects the reading direction [unverified].

### RKC-003 Horizontal

- **Parent / sub-features:** Settings -> Accessibility -> Scroll wheel direction
- **What it does:** horizontal scroll follows the same choice.
- **Rules and edge cases:**
  1. Mirrored layouts are tested, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; pointer.
- **Dependencies:** RKC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Horizontal behavior (unit tests).
  - [ ] Horizontal display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Horizontal scroll respects the reading direction [unverified].

### RKC-004 Preview

- **Parent / sub-features:** Settings -> Accessibility -> Scroll wheel direction
- **What it does:** a test area shows the direction.
- **Rules and edge cases:**
  1. The test area logs nothing, tested.
  2. Labels localize, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; pointer.
- **Dependencies:** RKC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Preview behavior (unit tests).
  - [ ] Preview display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Horizontal scroll respects the reading direction [unverified].

### RKC-005 Reset

- **Parent / sub-features:** Settings -> Accessibility -> Scroll wheel direction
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
- **Repo placement:** Settings -> Accessibility; pointer.
- **Dependencies:** RKC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
