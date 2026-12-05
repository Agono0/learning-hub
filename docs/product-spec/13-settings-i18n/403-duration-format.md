# 13.403 Duration format (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: WKG-002, WKG-003, WKG-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the WKG block: how lengths of time are written. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### WKG-002 Units

- **Parent / sub-features:** Settings -> Language -> Durations
- **What it does:** unit words localize.
- **Rules and edge cases:**
  1. Plural forms follow the platform rules [unverified], tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. Digits follow the numeral setting, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; time.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Units behavior (unit tests).
  - [ ] Units display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### WKG-003 Spoken form

- **Parent / sub-features:** Settings -> Language -> Durations
- **What it does:** durations are spoken in words.
- **Rules and edge cases:**
  1. Screen readers say hours and minutes, tested.
  2. Tests cover each, tested.
  3. Words localize, tested.
  4. No duplicate reading, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; time.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Spoken form behavior (unit tests).
  - [ ] Spoken form display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### WKG-004 Timers

- **Parent / sub-features:** Settings -> Language -> Durations
- **What it does:** exam timers keep their own display rules.
- **Rules and edge cases:**
  1. Timer display follows the exam setting, tested.
  2. This setting covers lists and summaries, tested.
  3. Tests cover each, tested.
  4. The rule is stated in text, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; time.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Timers behavior (unit tests).
  - [ ] Timers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
