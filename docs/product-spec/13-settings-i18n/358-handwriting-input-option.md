# 13.358 Handwriting input option (detailed entries)

Header: repo checked at commit 65d4bb8. Template: `../00-entry-template.md`. Entry ids: LFB-001+.

This file details the LFB block: whether handwriting can be used for text. Every entry follows the entry template.

### LFB-001 Style choices

- **Parent / sub-features:** Settings -> Language -> Handwriting
- **What it does:** handwriting input is off, on for text fields or on for notes only.
- **Rules and edge cases:**
  1. Off is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Language; input.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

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
- **Dependencies:** LFB-001, the Settings interface options.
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
- **Dependencies:** LFB-001, the Settings interface options.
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
- **Dependencies:** LFB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Privacy behavior (unit tests).
  - [ ] Privacy display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### LFB-005 Reset

- **Parent / sub-features:** Settings -> Language -> Handwriting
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
- **Repo placement:** Settings -> Language; input.
- **Dependencies:** LFB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
