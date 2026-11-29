# 13.443 Drop cap style (detailed entries)

Header: repo checked at commit 771e095. Template: `../00-entry-template.md`. Entry ids: DYQ-001+.

This file details the DYQ block: whether long text starts with a large first letter. Every entry follows the entry template.

### DYQ-001 Style choices

- **Parent / sub-features:** Settings -> Reading -> Drop caps
- **What it does:** drop caps are off or on for long articles.
- **Rules and edge cases:**
  1. Off is the default, tested.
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

### DYQ-002 Arabic text

- **Parent / sub-features:** Settings -> Reading -> Drop caps
- **What it does:** Arabic letters join, so a large first letter is risky.
- **Rules and edge cases:**
  1. Arabic text never gets a drop cap [unverified], tested.
  2. The rule is stated in text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; text.
- **Dependencies:** DYQ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Arabic text behavior (unit tests).
  - [ ] Arabic text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic joins stay intact.

### DYQ-003 Screen readers

- **Parent / sub-features:** Settings -> Reading -> Drop caps
- **What it does:** the first letter is read as part of the word.
- **Rules and edge cases:**
  1. No split text nodes, tested.
  2. Tests cover reading order, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; text.
- **Dependencies:** DYQ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Screen readers behavior (unit tests).
  - [ ] Screen readers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic joins stay intact.

### DYQ-004 Reduced layout

- **Parent / sub-features:** Settings -> Reading -> Drop caps
- **What it does:** small screens skip drop caps.
- **Rules and edge cases:**
  1. The limit is stated in text, tested.
  2. Zoom keeps it usable, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; text.
- **Dependencies:** DYQ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reduced layout behavior (unit tests).
  - [ ] Reduced layout display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic joins stay intact.

### DYQ-005 Reset

- **Parent / sub-features:** Settings -> Reading -> Drop caps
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
- **Dependencies:** DYQ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
