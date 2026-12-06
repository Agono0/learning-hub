# 13.306 Checkbox size (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: KCN-002, KCN-003, KCN-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the KCN block: how large checkboxes are. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### KCN-002 Label tap area

- **Parent / sub-features:** Settings -> Interface -> Checkboxes
- **What it does:** tapping the label toggles the box.
- **Rules and edge cases:**
  1. Label and box toggle together, tested.
  2. Target meets the touch minimum, tested.
  3. Rows keep spacing, tested.
  4. Tests cover each, tested.
  5. Disabled rows say why in text, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Label tap area behavior (unit tests).
  - [ ] Label tap area display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Box sits on the reading start side.

### KCN-003 Checked cue

- **Parent / sub-features:** Settings -> Interface -> Checkboxes
- **What it does:** checked state is clear.
- **Rules and edge cases:**
  1. A mark shape shows state, not color alone, tested.
  2. State is spoken, tested.
  3. Mixed state has its own mark, tested.
  4. Tests cover each, tested.
  5. Contrast is kept, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Checked cue behavior (unit tests).
  - [ ] Checked cue display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### KCN-004 Checkbox keyboard use

- **Parent / sub-features:** Settings -> Interface -> Checkboxes
- **What it does:** checkboxes work by keyboard.
- **Rules and edge cases:**
  1. Space toggles, tested.
  2. Tab order is logical, tested.
  3. Focus ring is visible, tested.
  4. Groups have a spoken name, tested.
  5. Tests cover each key, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Checkbox keyboard use behavior (unit tests).
  - [ ] Checkbox keyboard use display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Tab order follows the reading direction.
