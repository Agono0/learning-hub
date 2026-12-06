# 13.408 All day label (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: DRN-002, DRN-003, DRN-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the DRN block: how events without times are labelled. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### DRN-002 Wording

- **Parent / sub-features:** Settings -> Language -> All-day events
- **What it does:** the label is plain.
- **Rules and edge cases:**
  1. Text localizes, tested.
  2. Spoken in words, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; calendar.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Wording behavior (unit tests).
  - [ ] Wording display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### DRN-003 Multi-day

- **Parent / sub-features:** Settings -> Language -> All-day events
- **What it does:** multi-day events say the range.
- **Rules and edge cases:**
  1. Start and end dates are text, tested.
  2. Format follows the date format, tested.
  3. Tests cover each, tested.
  4. Digits follow the numeral setting, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; calendar.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Multi-day behavior (unit tests).
  - [ ] Multi-day display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### DRN-004 Time zones

- **Parent / sub-features:** Settings -> Language -> All-day events
- **What it does:** all-day events keep their date in every zone.
- **Rules and edge cases:**
  1. The date does not shift, tested.
  2. The rule is stated in text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; calendar.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Time zones behavior (unit tests).
  - [ ] Time zones display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
