# 13.435 Tashkeel display default (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: PFK-002, PFK-003, PFK-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the PFK block: whether vowel marks on Arabic letters are shown. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### PFK-002 Source text

- **Parent / sub-features:** Settings -> Language -> Diacritics
- **What it does:** hiding never changes stored text.
- **Rules and edge cases:**
  1. Copy gives the stored text, tested.
  2. Search ignores marks by default, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; text.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Source text behavior (unit tests).
  - [ ] Source text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Marks are display only.

### PFK-003 Exams

- **Parent / sub-features:** Settings -> Language -> Diacritics
- **What it does:** exams keep their own tashkeel rules.
- **Rules and edge cases:**
  1. Exam passages follow ARE-066, tested.
  2. This setting covers the rest of the app, tested.
  3. Tests cover each, tested.
  4. The rule is stated in text, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; text.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Exams behavior (unit tests).
  - [ ] Exams display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### PFK-004 Readability

- **Parent / sub-features:** Settings -> Language -> Diacritics
- **What it does:** marks keep clear spacing.
- **Rules and edge cases:**
  1. Line height allows marks, tested.
  2. Tests cover each, tested.
  3. Zoom keeps marks intact, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; text.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Readability behavior (unit tests).
  - [ ] Readability display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Spacing suits Arabic marks.
