# 13.335 Form autosave indicator (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: VLN-002, VLN-003, VLN-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the VLN block: how forms show that they saved. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### VLN-002 Status wording

- **Parent / sub-features:** Settings -> Interface -> Autosave
- **What it does:** status says saving, saved or failed.
- **Rules and edge cases:**
  1. Text is plain, tested.
  2. Text localizes, tested.
  3. Tests cover each, tested.
  4. Failure has a retry button, tested.
  5. Screen readers hear changes once, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Status wording behavior (unit tests).
  - [ ] Status wording display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### VLN-003 Saved time

- **Parent / sub-features:** Settings -> Interface -> Autosave
- **What it does:** the last saved time is text.
- **Rules and edge cases:**
  1. Format follows the time format setting, tested.
  2. Digits follow the numeral setting, tested.
  3. Tests cover each, tested.
  4. Time zone follows the setting, tested.
  5. The text can be hidden, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Saved time behavior (unit tests).
  - [ ] Saved time display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### VLN-004 Offline

- **Parent / sub-features:** Settings -> Interface -> Autosave
- **What it does:** offline edits say they are waiting.
- **Rules and edge cases:**
  1. Waiting is text, tested.
  2. Sync follows when back online, tested.
  3. Tests cover each, tested.
  4. No edit is lost, tested.
  5. Conflicts ask first, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Offline behavior (unit tests).
  - [ ] Offline display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.
