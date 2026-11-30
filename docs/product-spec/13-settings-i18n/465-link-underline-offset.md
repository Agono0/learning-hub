# 13.465 Link underline offset (detailed entries)

Header: repo checked at commit d204e39. Template: `../00-entry-template.md`. Entry ids: DGV-001+.

This file details the DGV block: how far an underline sits from the text. Every entry follows the entry template.

### DGV-001 Style choices

- **Parent / sub-features:** Settings -> Reading -> Link underline offset
- **What it does:** the underline sits close, standard or far.
- **Rules and edge cases:**
  1. Standard is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Reading; links.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### DGV-002 Arabic text

- **Parent / sub-features:** Settings -> Reading -> Link underline offset
- **What it does:** underlines never cross letter marks.
- **Rules and edge cases:**
  1. Marks are tested with each offset, tested.
  2. Line height allows it, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; links.
- **Dependencies:** DGV-001, the Settings interface options.
- **Acceptance:**
  - [ ] Arabic text behavior (unit tests).
  - [ ] Arabic text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Underline suits Arabic letters.

### DGV-003 Descenders

- **Parent / sub-features:** Settings -> Reading -> Link underline offset
- **What it does:** underlines skip descenders where supported.
- **Rules and edge cases:**
  1. Fallback is a plain line [unverified], tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; links.
- **Dependencies:** DGV-001, the Settings interface options.
- **Acceptance:**
  - [ ] Descenders behavior (unit tests).
  - [ ] Descenders display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Underline suits Arabic letters.

### DGV-004 Scope

- **Parent / sub-features:** Settings -> Reading -> Link underline offset
- **What it does:** the setting needs underlines to be on.
- **Rules and edge cases:**
  1. The link underline setting is separate, tested.
  2. Help text explains, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; links.
- **Dependencies:** DGV-001, the Settings interface options.
- **Acceptance:**
  - [ ] Scope behavior (unit tests).
  - [ ] Scope display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Underline suits Arabic letters.

### DGV-005 Reset

- **Parent / sub-features:** Settings -> Reading -> Link underline offset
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
- **Repo placement:** Settings -> Reading; links.
- **Dependencies:** DGV-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
