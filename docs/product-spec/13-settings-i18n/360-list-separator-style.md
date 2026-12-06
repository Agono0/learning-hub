# 13.360 List separator style (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: NJQ-002, NJQ-003, NJQ-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the NJQ block: how items in a sentence are separated. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### NJQ-002 Arabic comma

- **Parent / sub-features:** Settings -> Language -> Lists in text
- **What it does:** the Arabic comma is used in Arabic text.
- **Rules and edge cases:**
  1. Mixed text keeps each script's mark, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. Paste is not altered, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; wording.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Arabic comma behavior (unit tests).
  - [ ] Arabic comma display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic comma follows the script [unverified].

### NJQ-003 And wording

- **Parent / sub-features:** Settings -> Language -> Lists in text
- **What it does:** the last separator is a word.
- **Rules and edge cases:**
  1. Word localizes, tested.
  2. No serial comma rule is forced, tested.
  3. Tests cover each, tested.
  4. Long lists wrap, tested.
  5. Spoken as a list, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; wording.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] And wording behavior (unit tests).
  - [ ] And wording display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### NJQ-004 Long lists

- **Parent / sub-features:** Settings -> Language -> Lists in text
- **What it does:** long lists shorten with a count.
- **Rules and edge cases:**
  1. Full list is reachable, tested.
  2. Count is text, tested.
  3. Digits follow the numeral setting, tested.
  4. Tests cover each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; wording.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Long lists behavior (unit tests).
  - [ ] Long lists display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.
