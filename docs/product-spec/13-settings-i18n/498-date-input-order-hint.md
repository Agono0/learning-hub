# 13.498 Date input order hint (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: ZGH-002, ZGH-003, ZGH-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the ZGH block: how a date field shows its expected order. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### ZGH-002 Locale

- **Parent / sub-features:** Settings -> Language -> Date input order hint
- **What it does:** the order follows the locale.
- **Rules and edge cases:**
  1. The hint is localized, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; dates.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Locale behavior (unit tests).
  - [ ] Locale display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Order keeps its own direction.

### ZGH-003 Digits

- **Parent / sub-features:** Settings -> Language -> Date input order hint
- **What it does:** both digit sets are accepted.
- **Rules and edge cases:**
  1. Entry is normalized, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; dates.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Digits behavior (unit tests).
  - [ ] Digits display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Order keeps its own direction.

### ZGH-004 Errors

- **Parent / sub-features:** Settings -> Language -> Date input order hint
- **What it does:** a wrong order gets a plain message.
- **Rules and edge cases:**
  1. The message names the expected order, tested.
  2. Screen readers hear it, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; dates.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Errors behavior (unit tests).
  - [ ] Errors display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Order keeps its own direction.
