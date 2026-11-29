# 13.436 Ligature display (detailed entries)

Header: repo checked at commit 2c87261. Template: `../00-entry-template.md`. Entry ids: QGL-001+.

This file details the QGL block: whether joined letter forms are used. Every entry follows the entry template.

### QGL-001 Style choices

- **Parent / sub-features:** Settings -> Language -> Ligatures
- **What it does:** standard ligatures are on, off or full.
- **Rules and edge cases:**
  1. Standard is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Language; fonts.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### QGL-002 Not changing text

- **Parent / sub-features:** Settings -> Language -> Ligatures
- **What it does:** ligatures are display only.
- **Rules and edge cases:**
  1. Copy gives plain letters, tested.
  2. Search matches plain letters, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; fonts.
- **Dependencies:** QGL-001, the Settings interface options.
- **Acceptance:**
  - [ ] Not changing text behavior (unit tests).
  - [ ] Not changing text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text stays as typed.

### QGL-003 Fonts

- **Parent / sub-features:** Settings -> Language -> Ligatures
- **What it does:** support depends on the font.
- **Rules and edge cases:**
  1. Fallback is standard forms [unverified], tested.
  2. The note is plain text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; fonts.
- **Dependencies:** QGL-001, the Settings interface options.
- **Acceptance:**
  - [ ] Fonts behavior (unit tests).
  - [ ] Fonts display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Forms follow the font rules [unverified].

### QGL-004 Readability

- **Parent / sub-features:** Settings -> Language -> Ligatures
- **What it does:** off is available for learners who prefer it.
- **Rules and edge cases:**
  1. The choice persists per device, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. Help text explains, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; fonts.
- **Dependencies:** QGL-001, the Settings interface options.
- **Acceptance:**
  - [ ] Readability behavior (unit tests).
  - [ ] Readability display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### QGL-005 Reset

- **Parent / sub-features:** Settings -> Language -> Ligatures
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
- **Repo placement:** Settings -> Language; fonts.
- **Dependencies:** QGL-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
