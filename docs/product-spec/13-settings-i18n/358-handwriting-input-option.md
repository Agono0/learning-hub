# 13.358 Handwriting input option (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: LFB-002, LFB-003, LFB-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the LFB block: whether handwriting can be used for text. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### LFB-002 Scripts

- **Parent / sub-features:** Settings -> Language -> Handwriting
- **What it does:** Arabic and Latin handwriting are separate choices.
- **Rules and edge cases:**
  1. Support follows the device [unverified], tested.
  2. The app never uploads strokes by default, tested.
  3. Tests cover each, tested.
  4. Fallback is the keyboard, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; input.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Scripts behavior (unit tests).
  - [ ] Scripts display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Writing direction follows the script.

### LFB-003 Conversion

- **Parent / sub-features:** Settings -> Language -> Handwriting
- **What it does:** converted text is editable.
- **Rules and edge cases:**
  1. Original strokes are kept until confirmed, tested.
  2. Confirm is one action, tested.
  3. Tests cover each, tested.
  4. Undo is offered, tested.
  5. Mistakes are never saved silently, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; input.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Conversion behavior (unit tests).
  - [ ] Conversion display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### LFB-004 Privacy

- **Parent / sub-features:** Settings -> Language -> Handwriting
- **What it does:** strokes stay on the device unless chosen.
- **Rules and edge cases:**
  1. The setting says so in plain text, tested.
  2. Tests cover each, tested.
  3. No stroke data in logs, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; input.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Privacy behavior (unit tests).
  - [ ] Privacy display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.
