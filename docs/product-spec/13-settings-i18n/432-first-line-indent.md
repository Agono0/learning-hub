# 13.432 First line indent (detailed entries)

Header: repo checked at commit 2c87261. Template: `../00-entry-template.md`. Entry ids: LBG-001+.

This file details the LBG block: whether paragraphs start with an indent. Every entry follows the entry template.

### LBG-001 Style choices

- **Parent / sub-features:** Settings -> Reading -> Paragraph indent
- **What it does:** paragraphs have no indent, a small indent or a large indent.
- **Rules and edge cases:**
  1. No indent is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Reading; text.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### LBG-002 Direction

- **Parent / sub-features:** Settings -> Reading -> Paragraph indent
- **What it does:** the indent sits on the reading start side.
- **Rules and edge cases:**
  1. Side mirrors, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. Lists and quotes keep their own indent, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; text.
- **Dependencies:** LBG-001, the Settings interface options.
- **Acceptance:**
  - [ ] Direction behavior (unit tests).
  - [ ] Direction display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Side mirrors.

### LBG-003 Spacing link

- **Parent / sub-features:** Settings -> Reading -> Paragraph indent
- **What it does:** indent and paragraph spacing do not stack.
- **Rules and edge cases:**
  1. An indent turns spacing down, tested.
  2. The rule is stated in text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; text.
- **Dependencies:** LBG-001, the Settings interface options.
- **Acceptance:**
  - [ ] Spacing link behavior (unit tests).
  - [ ] Spacing link display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### LBG-004 Headings

- **Parent / sub-features:** Settings -> Reading -> Paragraph indent
- **What it does:** headings never indent.
- **Rules and edge cases:**
  1. Only body paragraphs indent, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. Quotes keep their style, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; text.
- **Dependencies:** LBG-001, the Settings interface options.
- **Acceptance:**
  - [ ] Headings behavior (unit tests).
  - [ ] Headings display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### LBG-005 Reset

- **Parent / sub-features:** Settings -> Reading -> Paragraph indent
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
- **Repo placement:** Settings -> Reading; text.
- **Dependencies:** LBG-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
