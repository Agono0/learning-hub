# 13.324 Autocomplete accept key (detailed entries)

Header: repo checked at commit 7b9de55. Template: `../00-entry-template.md`. Entry ids: HMB-001+.

This file details the HMB block: which key accepts an inline suggestion. Every entry follows the entry template.

### HMB-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Suggestions
- **What it does:** suggestions are accepted by Tab, Enter or the arrow key.
- **Rules and edge cases:**
  1. Tab is the default, tested.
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
- **Dependencies:** HMB-001, the Settings interface options.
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
- **Dependencies:** HMB-001, the Settings interface options.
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
- **Dependencies:** HMB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Suggestions off behavior (unit tests).
  - [ ] Suggestions off display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.

### HMB-005 Reset

- **Parent / sub-features:** Settings -> Interface -> Suggestions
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
- **Dependencies:** HMB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
