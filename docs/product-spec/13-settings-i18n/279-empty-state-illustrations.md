# 13.279 Empty state illustrations (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: KBX-001, KBX-002, KBX-003, KBX-004, KBX-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the KBX block: whether empty lists show a picture or text only. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### KBX-001 Illustration choice

- **Parent / sub-features:** Settings -> Interface -> Empty states
- **What it does:** empty states show a picture with text, or text only.
- **Rules and edge cases:**
  1. Picture with text is the default, tested.
  2. Text only is always available, tested.
  3. The choice persists per device, tested.
  4. A preview shows each, tested.
  5. Pictures are decorative and hidden from screen readers, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; list surfaces.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Illustration choice behavior (unit tests).
  - [ ] Illustration choice display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes; pictures carry no words.

### KBX-002 Empty state text

- **Parent / sub-features:** Settings -> Interface -> Empty states
- **What it does:** each empty state explains the next step.
- **Rules and edge cases:**
  1. One plain sentence, tested.
  2. One clear action when one exists, tested.
  3. No blame wording, tested.
  4. Tests list each empty state, tested.
  5. Text is short enough to translate well, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; list surfaces.
- **Dependencies:** KBX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Empty state text behavior (unit tests).
  - [ ] Empty state text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### KBX-003 Empty state and errors

- **Parent / sub-features:** Settings -> Interface -> Empty states
- **What it does:** errors never look like empty states.
- **Rules and edge cases:**
  1. Errors show their own message, tested.
  2. Retry is offered where it helps, tested.
  3. Loading shows a loading state, tested.
  4. Tests cover each state, tested.
  5. Screen readers announce state changes politely, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; list surfaces.
- **Dependencies:** KBX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Empty state and errors behavior (unit tests).
  - [ ] Empty state and errors display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### KBX-004 Empty state data use

- **Parent / sub-features:** Settings -> Interface -> Empty states
- **What it does:** pictures load from the app bundle.
- **Rules and edge cases:**
  1. No network call for pictures, tested.
  2. Pictures are small, tested.
  3. No tracking, tested.
  4. Tests assert no network use, tested.
  5. Pictures respect dark themes, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; list surfaces.
- **Dependencies:** KBX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Empty state data use behavior (unit tests).
  - [ ] Empty state data use display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Pictures are not mirrored unless directional.

### KBX-005 Empty state reset

- **Parent / sub-features:** Settings -> Interface -> Empty states
- **What it does:** one action restores defaults.
- **Rules and edge cases:**
  1. Reset is a labeled button, tested.
  2. It needs no confirmation, tested.
  3. Other options stay unchanged, tested.
  4. Reset is local, tested.
  5. The preview updates, tested.
- **Data:** Defaults.
- **API and events:** Local persistence; no network calls.
- **UI:** Button.
- **Repo placement:** Settings -> Interface; list surfaces.
- **Dependencies:** KBX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Empty state reset behavior (unit tests).
  - [ ] Empty state reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
