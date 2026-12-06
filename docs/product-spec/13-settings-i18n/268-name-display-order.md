# 13.268 Name display order (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: TDG-001, TDG-002, TDG-003, TDG-004, TDG-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the TDG block: how personal names are ordered and shown. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### TDG-001 Order choices

- **Parent / sub-features:** Settings -> Language and region -> Names
- **What it does:** names show given then family, family then given, or as entered.
- **Rules and edge cases:**
  1. As entered is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows a sample name, tested.
  4. Stored names are never rewritten, tested.
  5. Sorting uses the sort field, not the display, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Language and region; people lists.
- **Dependencies:** the Settings language and region options.
- **Acceptance:**
  - [ ] Order choices behavior (unit tests).
  - [ ] Order choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Order is a display choice, not a language rule.

### TDG-002 Short names

- **Parent / sub-features:** Settings -> Language and region -> Names
- **What it does:** lists can show a short form.
- **Rules and edge cases:**
  1. Short is first name only or initials, tested.
  2. Off by default, tested.
  3. Short forms never hide duplicates, tested.
  4. A tap shows the full name, tested.
  5. Tests cover duplicates, tested.
- **Data:** Per-device toggle.
- **API and events:** Local persistence; no network calls.
- **UI:** Toggle.
- **Repo placement:** Settings -> Language and region; people lists.
- **Dependencies:** TDG-001, the Settings language and region options.
- **Acceptance:**
  - [ ] Short names behavior (unit tests).
  - [ ] Short names display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction follows the name's script.

### TDG-003 Titles and honorifics

- **Parent / sub-features:** Settings -> Language and region -> Names
- **What it does:** titles are optional text.
- **Rules and edge cases:**
  1. Titles show only if the person set them, tested.
  2. No title is added by the app, tested.
  3. Titles follow the name's language, tested.
  4. Sorting ignores titles, tested.
  5. Tests cover each, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language and region; people lists.
- **Dependencies:** TDG-001, the Settings language and region options.
- **Acceptance:**
  - [ ] Titles and honorifics behavior (unit tests).
  - [ ] Titles and honorifics display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Titles localize only if the person set them.

### TDG-004 Name privacy

- **Parent / sub-features:** Settings -> Language and region -> Names
- **What it does:** display choices never expose more.
- **Rules and edge cases:**
  1. Hidden names stay hidden, tested.
  2. Short forms follow the same visibility, tested.
  3. Learner names obey role limits, tested.
  4. Exports follow the same limits, tested.
  5. Tests cover roles, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language and region; people lists.
- **Dependencies:** TDG-001, the Settings language and region options.
- **Acceptance:**
  - [ ] Name privacy behavior (unit tests).
  - [ ] Name privacy display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### TDG-005 Name display reset

- **Parent / sub-features:** Settings -> Language and region -> Names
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
- **Repo placement:** Settings -> Language and region; people lists.
- **Dependencies:** TDG-001, the Settings language and region options.
- **Acceptance:**
  - [ ] Name display reset behavior (unit tests).
  - [ ] Name display reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
