# 13.310 Breadcrumb style (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: PHV-002, PHV-003, PHV-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the PHV block: how the path to the current page is shown. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### PHV-002 Separators

- **Parent / sub-features:** Settings -> Interface -> Breadcrumbs
- **What it does:** separators mirror with the direction.
- **Rules and edge cases:**
  1. Separators are not read aloud, tested.
  2. Order follows the reading direction, tested.
  3. Tests cover each, tested.
  4. The current page is not a link, tested.
  5. Long names truncate with a full-name tip, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; navigation.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Separators behavior (unit tests).
  - [ ] Separators display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Separators mirror.

### PHV-003 Breadcrumb keyboard use

- **Parent / sub-features:** Settings -> Interface -> Breadcrumbs
- **What it does:** links work by keyboard.
- **Rules and edge cases:**
  1. Tab moves along the path, tested.
  2. Enter opens, tested.
  3. Focus ring is visible, tested.
  4. The landmark has a name, tested.
  5. Tests cover each, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; navigation.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Breadcrumb keyboard use behavior (unit tests).
  - [ ] Breadcrumb keyboard use display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Tab order follows the reading direction.

### PHV-004 Shortened form

- **Parent / sub-features:** Settings -> Interface -> Breadcrumbs
- **What it does:** the shortened path keeps the key steps.
- **Rules and edge cases:**
  1. First and last items stay, tested.
  2. Middle items go to a menu, tested.
  3. The menu is a text list, tested.
  4. Tests cover each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; navigation.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Shortened form behavior (unit tests).
  - [ ] Shortened form display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Menu side follows the reading direction.
