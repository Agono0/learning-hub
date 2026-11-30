# 13.331 Inline edit behavior (detailed entries)

Header: repo checked at commit 7b9de55. Template: `../00-entry-template.md`. Entry ids: QFG-001+.

This file details the QFG block: how fields that edit in place save. Every entry follows the entry template.

### QFG-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Inline editing
- **What it does:** inline edits save on Enter, on leaving the field or with a button.
- **Rules and edge cases:**
  1. With a button is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### QFG-002 Cancel

- **Parent / sub-features:** Settings -> Interface -> Inline editing
- **What it does:** Escape cancels the edit.
- **Rules and edge cases:**
  1. The old value returns, tested.
  2. Cancel is a labeled button too, tested.
  3. Tests cover each, tested.
  4. Focus is kept, tested.
  5. Nothing is saved on cancel, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** QFG-001, the Settings interface options.
- **Acceptance:**
  - [ ] Cancel behavior (unit tests).
  - [ ] Cancel display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.

### QFG-003 Edit cue

- **Parent / sub-features:** Settings -> Interface -> Inline editing
- **What it does:** editable text is marked in text and shape.
- **Rules and edge cases:**
  1. A pencil shape is not the only cue, tested.
  2. State is spoken, tested.
  3. Tests cover each, tested.
  4. Touch targets keep the minimum, tested.
  5. Contrast is kept, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** QFG-001, the Settings interface options.
- **Acceptance:**
  - [ ] Edit cue behavior (unit tests).
  - [ ] Edit cue display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Cue sits on the reading end side.

### QFG-004 Save errors

- **Parent / sub-features:** Settings -> Interface -> Inline editing
- **What it does:** failed saves keep the typed text.
- **Rules and edge cases:**
  1. Text is never lost, tested.
  2. The error is plain text, tested.
  3. Retry is a labeled button, tested.
  4. Tests cover each, tested.
  5. Focus is kept, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** QFG-001, the Settings interface options.
- **Acceptance:**
  - [ ] Save errors behavior (unit tests).
  - [ ] Save errors display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.

### QFG-005 Reset

- **Parent / sub-features:** Settings -> Interface -> Inline editing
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
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** QFG-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
