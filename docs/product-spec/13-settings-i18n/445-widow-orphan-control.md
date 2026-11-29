# 13.445 Widow and orphan control (detailed entries)

Header: repo checked at commit 771e095. Template: `../00-entry-template.md`. Entry ids: FAS-001+.

This file details the FAS block: how paragraphs split across pages. Every entry follows the entry template.

### FAS-001 Style choices

- **Parent / sub-features:** Settings -> Reading -> Paragraph breaks
- **What it does:** a paragraph may split anywhere or keep short last lines together.
- **Rules and edge cases:**
  1. Keep together is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Reading; layout.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### FAS-002 Print and export

- **Parent / sub-features:** Settings -> Reading -> Paragraph breaks
- **What it does:** paged output follows the choice.
- **Rules and edge cases:**
  1. Print uses the same rule, tested.
  2. Exports state the rule, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; layout.
- **Dependencies:** FAS-001, the Settings interface options.
- **Acceptance:**
  - [ ] Print and export behavior (unit tests).
  - [ ] Print and export display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Rule follows the reading direction.

### FAS-003 Short pages

- **Parent / sub-features:** Settings -> Reading -> Paragraph breaks
- **What it does:** short pages are never left empty.
- **Rules and edge cases:**
  1. A limit stops endless pushing, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; layout.
- **Dependencies:** FAS-001, the Settings interface options.
- **Acceptance:**
  - [ ] Short pages behavior (unit tests).
  - [ ] Short pages display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Rule follows the reading direction.

### FAS-004 Scrolling views

- **Parent / sub-features:** Settings -> Reading -> Paragraph breaks
- **What it does:** scrolling views ignore the setting.
- **Rules and edge cases:**
  1. The note is plain text, tested.
  2. Help text explains scope, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; layout.
- **Dependencies:** FAS-001, the Settings interface options.
- **Acceptance:**
  - [ ] Scrolling views behavior (unit tests).
  - [ ] Scrolling views display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Rule follows the reading direction.

### FAS-005 Reset

- **Parent / sub-features:** Settings -> Reading -> Paragraph breaks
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
- **Repo placement:** Settings -> Reading; layout.
- **Dependencies:** FAS-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
