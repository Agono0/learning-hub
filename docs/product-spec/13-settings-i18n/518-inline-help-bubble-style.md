# 13.518 Inline help bubble style (detailed entries)

Header: repo checked at commit 815de96. Template: `../00-entry-template.md`. Entry ids: FNP-001+.

This file details the FNP block: how small help notes appear next to fields. Every entry follows the entry template.

### FNP-001 Style choices

- **Parent / sub-features:** Settings -> Help -> Inline help bubble style
- **What it does:** notes show as text below, a bubble or an icon with a bubble.
- **Rules and edge cases:**
  1. Text below is the default, tested.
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

### FNP-002 Reading

- **Parent / sub-features:** Settings -> Help -> Inline help bubble style
- **What it does:** text below is always visible.
- **Rules and edge cases:**
  1. Bubbles open on focus and tap, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Help; help.
- **Dependencies:** FNP-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reading behavior (unit tests).
  - [ ] Reading display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Bubbles open toward the reading start side [unverified].

### FNP-003 Screen readers

- **Parent / sub-features:** Settings -> Help -> Inline help bubble style
- **What it does:** notes are linked to their field.
- **Rules and edge cases:**
  1. Labels localize, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Help; help.
- **Dependencies:** FNP-001, the Settings interface options.
- **Acceptance:**
  - [ ] Screen readers behavior (unit tests).
  - [ ] Screen readers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Bubbles open toward the reading start side [unverified].

### FNP-004 Dismissal

- **Parent / sub-features:** Settings -> Help -> Inline help bubble style
- **What it does:** bubbles close with one action.
- **Rules and edge cases:**
  1. Escape closes them, tested.
  2. Focus returns to the field, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Help; help.
- **Dependencies:** FNP-001, the Settings interface options.
- **Acceptance:**
  - [ ] Dismissal behavior (unit tests).
  - [ ] Dismissal display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Bubbles open toward the reading start side [unverified].

### FNP-005 Reset

- **Parent / sub-features:** Settings -> Help -> Inline help bubble style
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
- **Dependencies:** FNP-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
