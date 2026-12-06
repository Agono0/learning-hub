# 13.273 Punctuation style choice (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: ZQV-001, ZQV-002, ZQV-003, ZQV-004, ZQV-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the ZQV block: how interface text writes punctuation marks. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### ZQV-001 Mark style

- **Parent / sub-features:** Settings -> Language and region -> Punctuation
- **What it does:** commas, question marks and semicolons follow the language's own marks.
- **Rules and edge cases:**
  1. Follow the language is the default, tested.
  2. Arabic marks are used in Arabic interface text, tested.
  3. User content is never rewritten, tested.
  4. The choice persists per device, tested.
  5. A preview shows sample text, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Language and region; content surfaces.
- **Dependencies:** the Settings language and region options.
- **Acceptance:**
  - [ ] Mark style behavior (unit tests).
  - [ ] Mark style display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic comma and question mark apply to interface text only [unverified].

### ZQV-002 Mark style in input

- **Parent / sub-features:** Settings -> Language and region -> Punctuation
- **What it does:** typed marks are kept as typed.
- **Rules and edge cases:**
  1. No auto-replace of marks by default, tested.
  2. An option can offer replacements, tested.
  3. Replacements are one tap to undo, tested.
  4. Tests cover each, tested.
  5. The option persists per device, tested.
- **Data:** Per-device toggle.
- **API and events:** Local persistence; no network calls.
- **UI:** Toggle.
- **Repo placement:** Settings -> Language and region; content surfaces.
- **Dependencies:** ZQV-001, the Settings language and region options.
- **Acceptance:**
  - [ ] Mark style in input behavior (unit tests).
  - [ ] Mark style in input display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### ZQV-003 Mark style in search

- **Parent / sub-features:** Settings -> Language and region -> Punctuation
- **What it does:** search matches either mark form.
- **Rules and edge cases:**
  1. Arabic and Latin forms match each other, tested.
  2. The rule is in help, tested.
  3. Tests cover samples, tested.
  4. Results show the original text, tested.
  5. No stored text is changed, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Help text.
- **Repo placement:** Settings -> Language and region; content surfaces.
- **Dependencies:** ZQV-001, the Settings language and region options.
- **Acceptance:**
  - [ ] Mark style in search behavior (unit tests).
  - [ ] Mark style in search display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Help text localizes.

### ZQV-004 Mark style in exports

- **Parent / sub-features:** Settings -> Language and region -> Punctuation
- **What it does:** exports keep the original marks.
- **Rules and edge cases:**
  1. Exports never change marks, tested.
  2. Docs state it, tested.
  3. Tests cover export samples, tested.
  4. Import keeps marks as written, tested.
  5. No normalization by default, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language and region; content surfaces.
- **Dependencies:** ZQV-001, the Settings language and region options.
- **Acceptance:**
  - [ ] Mark style in exports behavior (unit tests).
  - [ ] Mark style in exports display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### ZQV-005 Punctuation reset

- **Parent / sub-features:** Settings -> Language and region -> Punctuation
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
- **Repo placement:** Settings -> Language and region; content surfaces.
- **Dependencies:** ZQV-001, the Settings language and region options.
- **Acceptance:**
  - [ ] Punctuation reset behavior (unit tests).
  - [ ] Punctuation reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
