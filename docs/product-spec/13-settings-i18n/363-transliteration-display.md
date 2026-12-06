# 13.363 Transliteration display (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: RMZ-002, RMZ-003. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the RMZ block: whether Latin spellings show next to Arabic names and terms. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### RMZ-002 Scheme

- **Parent / sub-features:** Settings -> Language -> Transliteration
- **What it does:** the scheme is named.
- **Rules and edge cases:**
  1. The scheme is stated in text, tested.
  2. Schemes are proposals [unverified], tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; wording.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Scheme behavior (unit tests).
  - [ ] Scheme display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### RMZ-003 Names

- **Parent / sub-features:** Settings -> Language -> Transliteration
- **What it does:** a person's name is shown as they entered it.
- **Rules and edge cases:**
  1. No automatic transliteration of names by default, tested.
  2. An optional second spelling is the person's own, tested.
  3. Tests cover each, tested.
  4. Help text explains, tested.
  5. Search finds both, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; wording.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Names behavior (unit tests).
  - [ ] Names display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.
