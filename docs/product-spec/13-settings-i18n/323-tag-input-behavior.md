# 13.323 Tag input behavior (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: GKT-002, GKT-003, GKT-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the GKT block: how tags are typed and added. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### GKT-002 Arabic comma

- **Parent / sub-features:** Settings -> Interface -> Tag fields
- **What it does:** the Arabic comma counts as a separator.
- **Rules and edge cases:**
  1. Both comma forms work, tested.
  2. Pasted lists are split, tested.
  3. Tests cover each, tested.
  4. Duplicates are merged, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Arabic comma behavior (unit tests).
  - [ ] Arabic comma display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic comma is read [unverified].

### GKT-003 Tag removal

- **Parent / sub-features:** Settings -> Interface -> Tag fields
- **What it does:** tags can be removed by keyboard.
- **Rules and edge cases:**
  1. Backspace selects then removes, tested.
  2. Each tag has a text name for remove, tested.
  3. Tests cover each, tested.
  4. Undo is offered, tested.
  5. Focus is kept, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Tag removal behavior (unit tests).
  - [ ] Tag removal display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Tag order follows the reading direction.

### GKT-004 Tag limits

- **Parent / sub-features:** Settings -> Interface -> Tag fields
- **What it does:** limits are shown.
- **Rules and edge cases:**
  1. Limit is text, tested.
  2. Reaching it is announced, tested.
  3. Tests cover each, tested.
  4. Digits follow the numeral setting, tested.
  5. Nothing is dropped silently, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Tag limits behavior (unit tests).
  - [ ] Tag limits display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.
