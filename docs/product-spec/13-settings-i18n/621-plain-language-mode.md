# 13.621 Plain language mode (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: BWP-003, BWP-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the BWP block: whether interface text uses simpler wording. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### BWP-003 Translation

- **Parent / sub-features:** Settings -> Accessibility -> Plain language mode
- **What it does:** simpler wording needs its own translations.
- **Rules and edge cases:**
  1. Languages without it fall back to standard, tested.
  2. The note is plain text [unverified], tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; language.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Translation behavior (unit tests).
  - [ ] Translation display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text follows the reading direction.

### BWP-004 Meaning

- **Parent / sub-features:** Settings -> Accessibility -> Plain language mode
- **What it does:** simpler text never hides warnings.
- **Rules and edge cases:**
  1. Warnings keep all facts, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; language.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Meaning behavior (unit tests).
  - [ ] Meaning display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text follows the reading direction.
