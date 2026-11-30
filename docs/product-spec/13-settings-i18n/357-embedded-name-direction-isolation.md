# 13.357 Embedded name direction isolation (detailed entries)

Header: repo checked at commit 65d4bb8. Template: `../00-entry-template.md`. Entry ids: KDS-001+.

This file details the KDS block: how Latin names inside Arabic text keep their order. Every entry follows the entry template.

### KDS-001 Style choices

- **Parent / sub-features:** Settings -> Language -> Mixed text
- **What it does:** embedded names are isolated automatically, with a visible mark, or left as typed.
- **Rules and edge cases:**
  1. Isolated automatically is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Language; direction.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### KDS-002 Isolation rule

- **Parent / sub-features:** Settings -> Language -> Mixed text
- **What it does:** names keep their own order inside a sentence.
- **Rules and edge cases:**
  1. Isolation follows the Unicode rules [unverified], tested.
  2. Punctuation stays outside the name, tested.
  3. Tests cover each, tested.
  4. Numbers keep their order, tested.
  5. Preview shows each, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; direction.
- **Dependencies:** KDS-001, the Settings interface options.
- **Acceptance:**
  - [ ] Isolation rule behavior (unit tests).
  - [ ] Isolation rule display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Isolation is the point of this entry.

### KDS-003 Copy and paste

- **Parent / sub-features:** Settings -> Language -> Mixed text
- **What it does:** copied text keeps its marks.
- **Rules and edge cases:**
  1. Marks are kept on copy, tested.
  2. Paste is not altered, tested.
  3. Tests cover each, tested.
  4. Exports keep the order, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; direction.
- **Dependencies:** KDS-001, the Settings interface options.
- **Acceptance:**
  - [ ] Copy and paste behavior (unit tests).
  - [ ] Copy and paste display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Marks are kept.

### KDS-004 Screen readers

- **Parent / sub-features:** Settings -> Language -> Mixed text
- **What it does:** readers say names in their language.
- **Rules and edge cases:**
  1. Language tags are set, tested.
  2. Fallback is the interface language, tested.
  3. Tests cover each, tested.
  4. No letter-by-letter reading, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; direction.
- **Dependencies:** KDS-001, the Settings interface options.
- **Acceptance:**
  - [ ] Screen readers behavior (unit tests).
  - [ ] Screen readers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### KDS-005 Reset

- **Parent / sub-features:** Settings -> Language -> Mixed text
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
- **Repo placement:** Settings -> Language; direction.
- **Dependencies:** KDS-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
