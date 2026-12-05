# 13.453 Hanging punctuation (detailed entries)

Header: repo checked at commit 771e095. Template: `../00-entry-template.md`. Entry ids: PJA-001+.

This file details the PJA block: whether opening marks hang in the margin. Every entry follows the entry template.

### PJA-001 Style choices

- **Parent / sub-features:** Settings -> Reading -> Hanging punctuation
- **What it does:** punctuation stays inside the line or hangs outside.
- **Rules and edge cases:**
  1. Inside is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Reading; text.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### PJA-002 Support

- **Parent / sub-features:** Settings -> Reading -> Hanging punctuation
- **What it does:** support depends on the engine.
- **Rules and edge cases:**
  1. Fallback is inside the line [unverified], tested.
  2. The note is plain text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; text.
- **Dependencies:** PJA-001, the Settings interface options.
- **Acceptance:**
  - [ ] Support behavior (unit tests).
  - [ ] Support display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Marks hang on the reading start side.

### PJA-003 Arabic text

- **Parent / sub-features:** Settings -> Reading -> Hanging punctuation
- **What it does:** Arabic marks follow their own rules.
- **Rules and edge cases:**
  1. Quotes and brackets are tested, tested.
  2. Mirroring is checked, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; text.
- **Dependencies:** PJA-001, the Settings interface options.
- **Acceptance:**
  - [ ] Arabic text behavior (unit tests).
  - [ ] Arabic text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Marks hang on the reading start side.

### PJA-004 Copy

- **Parent / sub-features:** Settings -> Reading -> Hanging punctuation
- **What it does:** hanging changes nothing in the text.
- **Rules and edge cases:**
  1. Copy gives plain text, tested.
  2. Search is unchanged, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; text.
- **Dependencies:** PJA-001, the Settings interface options.
- **Acceptance:**
  - [ ] Copy behavior (unit tests).
  - [ ] Copy display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Marks hang on the reading start side.

### PJA-005 Reset

- **Parent / sub-features:** Settings -> Reading -> Hanging punctuation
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
- **Repo placement:** Settings -> Reading; text.
- **Dependencies:** PJA-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
