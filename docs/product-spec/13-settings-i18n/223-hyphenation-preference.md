# 13.223 Hyphenation preference (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: WDZ-001, WDZ-002, WDZ-003, WDZ-004, WDZ-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the WDZ block: whether long words break across lines with hyphens. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### WDZ-001 Hyphenation on and off

- **Parent / sub-features:** Settings -> Reading -> Hyphenation
- **What it does:** hyphenation is off by default and can be turned on.
- **Rules and edge cases:**
  1. Default is off, tested.
  2. The setting applies to reading surfaces only, tested.
  3. It applies to languages with hyphenation rules, stated, tested.
  4. It persists per device, tested.
  5. A preview shows the effect, tested.
- **Data:** Per-device toggle.
- **API and events:** Local persistence; no network calls.
- **UI:** Toggle with preview.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** the Settings reading options.
- **Acceptance:**
  - [ ] Hyphenation on and off behavior (unit tests).
  - [ ] Hyphenation on and off display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic text is never hyphenated, stated as a proposal [unverified].

### WDZ-002 Hyphenation language scope

- **Parent / sub-features:** Settings -> Reading -> Hyphenation
- **What it does:** hyphenation uses the language of each text block.
- **Rules and edge cases:**
  1. The language tag of the block picks the rules, tested.
  2. Blocks without a tag are left unhyphenated, tested.
  3. Mixed-language text uses each block's tag, tested.
  4. No language is guessed, tested.
  5. Tests cover mixed text, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Note.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** WDZ-001, the Settings reading options.
- **Acceptance:**
  - [ ] Hyphenation language scope behavior (unit tests).
  - [ ] Hyphenation language scope display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Language tags follow content, not the interface locale.

### WDZ-003 Hyphenation and selection

- **Parent / sub-features:** Settings -> Reading -> Hyphenation
- **What it does:** copied text has no added hyphens.
- **Rules and edge cases:**
  1. Copy returns the original words, tested.
  2. Search finds hyphenated words whole, tested.
  3. Screen readers read the whole word, tested.
  4. Find-in-page ignores soft hyphens, tested.
  5. Tests cover each case, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** WDZ-001, the Settings reading options.
- **Acceptance:**
  - [ ] Hyphenation and selection behavior (unit tests).
  - [ ] Hyphenation and selection display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### WDZ-004 Hyphenation minimum word length

- **Parent / sub-features:** Settings -> Reading -> Hyphenation
- **What it does:** only long words break.
- **Rules and edge cases:**
  1. The minimum is six letters; the value is a proposal [unverified], tested.
  2. Short words never break, tested.
  3. The value is not editable, tested.
  4. Documented in the help text, tested.
  5. Tests cover the boundary, tested.
- **Data:** Constant.
- **API and events:** Local persistence; no network calls.
- **UI:** Help text.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** WDZ-001, the Settings reading options.
- **Acceptance:**
  - [ ] Hyphenation minimum word length behavior (unit tests).
  - [ ] Hyphenation minimum word length display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Help text localizes.

### WDZ-005 Hyphenation reset

- **Parent / sub-features:** Settings -> Reading -> Hyphenation
- **What it does:** one action restores the default.
- **Rules and edge cases:**
  1. Reset is a labeled button, tested.
  2. It needs no confirmation, tested.
  3. Other options stay unchanged, tested.
  4. Reset is local, tested.
  5. The preview updates, tested.
- **Data:** Defaults.
- **API and events:** Local persistence; no network calls.
- **UI:** Button.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** WDZ-001, the Settings reading options.
- **Acceptance:**
  - [ ] Hyphenation reset behavior (unit tests).
  - [ ] Hyphenation reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
