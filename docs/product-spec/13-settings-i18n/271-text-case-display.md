# 13.271 Text case display (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: XJL-001, XJL-002, XJL-003, XJL-004, XJL-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the XJL block: how interface text handles capital letters. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### XJL-001 Case style choice

- **Parent / sub-features:** Settings -> Language and region -> Letter case
- **What it does:** interface labels use sentence case or title case where the language has case.
- **Rules and edge cases:**
  1. Sentence case is the default, tested.
  2. The choice affects interface labels only, tested.
  3. User content is never changed, tested.
  4. The choice persists per device, tested.
  5. A preview shows sample labels, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Language and region; all surfaces.
- **Dependencies:** the Settings language and region options.
- **Acceptance:**
  - [ ] Case style choice behavior (unit tests).
  - [ ] Case style choice display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Scripts without case, such as Arabic, ignore the setting.

### XJL-002 Case in sorting and search

- **Parent / sub-features:** Settings -> Language and region -> Letter case
- **What it does:** case never affects sort or search by default.
- **Rules and edge cases:**
  1. Search is case-insensitive by default, tested.
  2. A strict option exists in advanced search, tested.
  3. Sorting ignores case at first level, tested.
  4. Tests cover each, tested.
  5. Stored text is unchanged, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language and region; all surfaces.
- **Dependencies:** XJL-001, the Settings language and region options.
- **Acceptance:**
  - [ ] Case in sorting and search behavior (unit tests).
  - [ ] Case in sorting and search display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic text is unaffected.

### XJL-003 Case with special letters

- **Parent / sub-features:** Settings -> Language and region -> Letter case
- **What it does:** language-specific case rules are honored.
- **Rules and edge cases:**
  1. The platform's locale rules are used, tested.
  2. Dotted and dotless letters follow the locale, tested.
  3. No manual mapping tables in this entry, tested.
  4. Tests cover samples, tested.
  5. Unknown locales fall back to simple rules, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language and region; all surfaces.
- **Dependencies:** XJL-001, the Settings language and region options.
- **Acceptance:**
  - [ ] Case with special letters behavior (unit tests).
  - [ ] Case with special letters display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Rules are locale specific [unverified].

### XJL-004 Case in shortcuts and labels

- **Parent / sub-features:** Settings -> Language and region -> Letter case
- **What it does:** shortcut hints show letters in one stable form.
- **Rules and edge cases:**
  1. Hints use capitals, tested.
  2. Hints never change with the case style, tested.
  3. Screen readers say the key name, tested.
  4. Tests cover each, tested.
  5. Labels stay short, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language and region; all surfaces.
- **Dependencies:** XJL-001, the Settings language and region options.
- **Acceptance:**
  - [ ] Case in shortcuts and labels behavior (unit tests).
  - [ ] Case in shortcuts and labels display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Key names localize.

### XJL-005 Case reset

- **Parent / sub-features:** Settings -> Language and region -> Letter case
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
- **Repo placement:** Settings -> Language and region; all surfaces.
- **Dependencies:** XJL-001, the Settings language and region options.
- **Acceptance:**
  - [ ] Case reset behavior (unit tests).
  - [ ] Case reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
