# 13.274 Quotation mark style (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: BWK-001, BWK-002, BWK-003, BWK-004, BWK-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the BWK block: which quotation marks the interface uses around quoted text. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### BWK-001 Quote mark choices

- **Parent / sub-features:** Settings -> Language and region -> Quotes
- **What it does:** marks are straight, curly or guillemets by language.
- **Rules and edge cases:**
  1. Follow the language is the default, tested.
  2. Choices are proposals per language [unverified], tested.
  3. User content is never rewritten, tested.
  4. The choice persists per device, tested.
  5. A preview shows sample text, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Language and region; interface text.
- **Dependencies:** the Settings language and region options.
- **Acceptance:**
  - [ ] Quote mark choices behavior (unit tests).
  - [ ] Quote mark choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Guillemet direction follows the text direction.

### BWK-002 Nested quote marks

- **Parent / sub-features:** Settings -> Language and region -> Quotes
- **What it does:** nested quotes use a second pair.
- **Rules and edge cases:**
  1. The second pair differs from the first, tested.
  2. Depth is limited to two, tested.
  3. Screen readers read quote start and end, tested.
  4. Tests cover nesting, tested.
  5. Unknown languages fall back to straight marks, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language and region; interface text.
- **Dependencies:** BWK-001, the Settings language and region options.
- **Acceptance:**
  - [ ] Nested quote marks behavior (unit tests).
  - [ ] Nested quote marks display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Pairs mirror in RTL text.

### BWK-003 Quote marks in messages

- **Parent / sub-features:** Settings -> Language and region -> Quotes
- **What it does:** system messages use the chosen marks.
- **Rules and edge cases:**
  1. Names in messages are quoted with the chosen marks, tested.
  2. Strings are translated with marks in the string, tested.
  3. No concatenation of marks in code, tested.
  4. Tests cover each language, tested.
  5. Missing strings fall back safely, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language and region; interface text.
- **Dependencies:** BWK-001, the Settings language and region options.
- **Acceptance:**
  - [ ] Quote marks in messages behavior (unit tests).
  - [ ] Quote marks in messages display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings carry their own marks.

### BWK-004 Quote marks in copy

- **Parent / sub-features:** Settings -> Language and region -> Quotes
- **What it does:** copied text keeps its marks.
- **Rules and edge cases:**
  1. Copy never rewrites marks, tested.
  2. Paste keeps marks, tested.
  3. Tests cover each, tested.
  4. No smart replacement by default, tested.
  5. Help text says so, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Help text.
- **Repo placement:** Settings -> Language and region; interface text.
- **Dependencies:** BWK-001, the Settings language and region options.
- **Acceptance:**
  - [ ] Quote marks in copy behavior (unit tests).
  - [ ] Quote marks in copy display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Help text localizes.

### BWK-005 Quote mark reset

- **Parent / sub-features:** Settings -> Language and region -> Quotes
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
- **Repo placement:** Settings -> Language and region; interface text.
- **Dependencies:** BWK-001, the Settings language and region options.
- **Acceptance:**
  - [ ] Quote mark reset behavior (unit tests).
  - [ ] Quote mark reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
