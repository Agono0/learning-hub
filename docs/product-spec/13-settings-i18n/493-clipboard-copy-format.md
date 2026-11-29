# 13.493 Clipboard copy format (detailed entries)

Header: repo checked at commit e792099. Template: `../00-entry-template.md`. Entry ids: TZB-001+.

This file details the TZB block: what formatting copied text carries. Every entry follows the entry template.

### TZB-001 Style choices

- **Parent / sub-features:** Settings -> Reading -> Clipboard copy format
- **What it does:** copy gives plain text, or text with styles.
- **Rules and edge cases:**
  1. Plain text is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Reading; copy.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### TZB-002 Plain default

- **Parent / sub-features:** Settings -> Reading -> Clipboard copy format
- **What it does:** plain text avoids surprises.
- **Rules and edge cases:**
  1. Styles are opt in, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; copy.
- **Dependencies:** TZB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Plain default behavior (unit tests).
  - [ ] Plain default display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction is preserved.

### TZB-003 Direction

- **Parent / sub-features:** Settings -> Reading -> Clipboard copy format
- **What it does:** Arabic text keeps its order.
- **Rules and edge cases:**
  1. Direction marks are not added silently, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; copy.
- **Dependencies:** TZB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Direction behavior (unit tests).
  - [ ] Direction display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction is preserved.

### TZB-004 Scope

- **Parent / sub-features:** Settings -> Reading -> Clipboard copy format
- **What it does:** the setting covers app copy only.
- **Rules and edge cases:**
  1. System copy is untouched, tested.
  2. The scope is stated in text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; copy.
- **Dependencies:** TZB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Scope behavior (unit tests).
  - [ ] Scope display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction is preserved.

### TZB-005 Reset

- **Parent / sub-features:** Settings -> Reading -> Clipboard copy format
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
- **Repo placement:** Settings -> Reading; copy.
- **Dependencies:** TZB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
