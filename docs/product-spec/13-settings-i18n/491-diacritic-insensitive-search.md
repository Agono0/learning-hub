# 13.491 Diacritic insensitive search (detailed entries)

Header: repo checked at commit e792099. Template: `../00-entry-template.md`. Entry ids: RXY-001+.

This file details the RXY block: whether marks on letters matter in search. Every entry follows the entry template.

### RXY-001 Style choices

- **Parent / sub-features:** Settings -> Language -> Diacritic insensitive search
- **What it does:** marks are ignored, matched or preferred.
- **Rules and edge cases:**
  1. Ignored is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Language; search.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### RXY-002 Matching

- **Parent / sub-features:** Settings -> Language -> Diacritic insensitive search
- **What it does:** typing without marks finds marked text.
- **Rules and edge cases:**
  1. Typing marks narrows results, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; search.
- **Dependencies:** RXY-001, the Settings interface options.
- **Acceptance:**
  - [ ] Matching behavior (unit tests).
  - [ ] Matching display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Matching follows Arabic letter rules [unverified].

### RXY-003 Letter variants

- **Parent / sub-features:** Settings -> Language -> Diacritic insensitive search
- **What it does:** common variants match.
- **Rules and edge cases:**
  1. The variant list is documented [unverified], tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; search.
- **Dependencies:** RXY-001, the Settings interface options.
- **Acceptance:**
  - [ ] Letter variants behavior (unit tests).
  - [ ] Letter variants display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Matching follows Arabic letter rules [unverified].

### RXY-004 Highlighting

- **Parent / sub-features:** Settings -> Language -> Diacritic insensitive search
- **What it does:** matches highlight the whole word.
- **Rules and edge cases:**
  1. Highlight follows the match highlight setting, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; search.
- **Dependencies:** RXY-001, the Settings interface options.
- **Acceptance:**
  - [ ] Highlighting behavior (unit tests).
  - [ ] Highlighting display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Matching follows Arabic letter rules [unverified].

### RXY-005 Reset

- **Parent / sub-features:** Settings -> Language -> Diacritic insensitive search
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
- **Repo placement:** Settings -> Language; search.
- **Dependencies:** RXY-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
