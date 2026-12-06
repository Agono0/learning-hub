# 13.324 Autocomplete accept key (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: HMB-002, HMB-003, HMB-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the HMB block: which key accepts an inline suggestion. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### HMB-002 Suggestion cue

- **Parent / sub-features:** Settings -> Interface -> Suggestions
- **What it does:** a suggestion is marked in text and shape.
- **Rules and edge cases:**
  1. Ghost text is dimmed, tested.
  2. The suggestion is spoken once, tested.
  3. Tests cover each, tested.
  4. Dismiss is Escape, tested.
  5. No suggestion blocks typing, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Suggestion cue behavior (unit tests).
  - [ ] Suggestion cue display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Ghost text follows the writing direction.

### HMB-003 Accept arrow

- **Parent / sub-features:** Settings -> Interface -> Suggestions
- **What it does:** the arrow key follows the reading direction.
- **Rules and edge cases:**
  1. The accept arrow is the reading end arrow, tested.
  2. Tests cover each, tested.
  3. Help text explains, tested.
  4. The choice persists per device, tested.
  5. Preview shows each, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Accept arrow behavior (unit tests).
  - [ ] Accept arrow display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arrow follows the reading direction.

### HMB-004 Suggestions off

- **Parent / sub-features:** Settings -> Interface -> Suggestions
- **What it does:** suggestions can be turned off.
- **Rules and edge cases:**
  1. Off is always available, tested.
  2. Existing text is never changed, tested.
  3. Tests cover each, tested.
  4. The choice persists per device, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Suggestions off behavior (unit tests).
  - [ ] Suggestions off display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
