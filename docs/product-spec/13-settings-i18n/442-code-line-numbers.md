# 13.442 Code line numbers (detailed entries)

Header: repo checked at commit 771e095. Template: `../00-entry-template.md`. Entry ids: CWP-001+.

This file details the CWP block: whether code blocks show line numbers. Every entry follows the entry template.

### CWP-001 Style choices

- **Parent / sub-features:** Settings -> Reading -> Code line numbers
- **What it does:** line numbers are off, on, or on for long blocks.
- **Rules and edge cases:**
  1. Off is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Reading; code.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### CWP-002 Copying

- **Parent / sub-features:** Settings -> Reading -> Code line numbers
- **What it does:** numbers are never copied with the text.
- **Rules and edge cases:**
  1. Selection skips the number column, tested.
  2. Copy gives plain lines, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; code.
- **Dependencies:** CWP-001, the Settings interface options.
- **Acceptance:**
  - [ ] Copying behavior (unit tests).
  - [ ] Copying display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** The number column sits on the start side of the block.

### CWP-003 Screen readers

- **Parent / sub-features:** Settings -> Reading -> Code line numbers
- **What it does:** numbers are not read unless asked.
- **Rules and edge cases:**
  1. An option reads line numbers, tested.
  2. Labels localize, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; code.
- **Dependencies:** CWP-001, the Settings interface options.
- **Acceptance:**
  - [ ] Screen readers behavior (unit tests).
  - [ ] Screen readers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** The number column sits on the start side of the block.

### CWP-004 Wrapped lines

- **Parent / sub-features:** Settings -> Reading -> Code line numbers
- **What it does:** a wrapped line keeps one number.
- **Rules and edge cases:**
  1. Continuation lines show no number, tested.
  2. Numbers use the numeral setting, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; code.
- **Dependencies:** CWP-001, the Settings interface options.
- **Acceptance:**
  - [ ] Wrapped lines behavior (unit tests).
  - [ ] Wrapped lines display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** The number column sits on the start side of the block.

### CWP-005 Reset

- **Parent / sub-features:** Settings -> Reading -> Code line numbers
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
- **Repo placement:** Settings -> Reading; code.
- **Dependencies:** CWP-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
