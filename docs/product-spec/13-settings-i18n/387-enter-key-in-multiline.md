# 13.387 Enter key in multiline fields (detailed entries)

Header: repo checked at commit 6875932. Template: `../00-entry-template.md`. Entry ids: CJL-001+.

This file details the CJL block: what the Enter key does in multi-line fields. Every entry follows the entry template.

### CJL-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Enter key
- **What it does:** Enter adds a line, sends, or sends with a modifier.
- **Rules and edge cases:**
  1. Adds a line is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; text.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### CJL-002 Mistakes

- **Parent / sub-features:** Settings -> Interface -> Enter key
- **What it does:** sending never happens by accident.
- **Rules and edge cases:**
  1. A modifier is shown in text, tested.
  2. Undo or a short hold is offered, tested.
  3. Tests cover each, tested.
  4. Drafts are kept, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; text.
- **Dependencies:** CJL-001, the Settings interface options.
- **Acceptance:**
  - [ ] Mistakes behavior (unit tests).
  - [ ] Mistakes display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### CJL-003 Shortcut text

- **Parent / sub-features:** Settings -> Interface -> Enter key
- **What it does:** shortcut hints follow the platform.
- **Rules and edge cases:**
  1. Keys are named in words, tested.
  2. Names localize, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; text.
- **Dependencies:** CJL-001, the Settings interface options.
- **Acceptance:**
  - [ ] Shortcut text behavior (unit tests).
  - [ ] Shortcut text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### CJL-004 Input methods

- **Parent / sub-features:** Settings -> Interface -> Enter key
- **What it does:** composition input is never cut off.
- **Rules and edge cases:**
  1. Enter confirms composition first, tested.
  2. Tests cover each, tested.
  3. Arabic and Latin keyboards behave the same, tested.
  4. No lost text, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; text.
- **Dependencies:** CJL-001, the Settings interface options.
- **Acceptance:**
  - [ ] Input methods behavior (unit tests).
  - [ ] Input methods display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### CJL-005 Reset

- **Parent / sub-features:** Settings -> Interface -> Enter key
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
- **Repo placement:** Settings -> Interface; text.
- **Dependencies:** CJL-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
