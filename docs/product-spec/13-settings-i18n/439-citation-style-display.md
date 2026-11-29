# 13.439 Citation style display (detailed entries)

Header: repo checked at commit 2c87261. Template: `../00-entry-template.md`. Entry ids: TKP-001+.

This file details the TKP block: how source notes are shown in text. Every entry follows the entry template.

### TKP-001 Style choices

- **Parent / sub-features:** Settings -> Reading -> Citations
- **What it does:** sources show inline, as footnotes or as a list at the end.
- **Rules and edge cases:**
  1. As footnotes is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Reading; references.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### TKP-002 Links

- **Parent / sub-features:** Settings -> Reading -> Citations
- **What it does:** each mark links to its note.
- **Rules and edge cases:**
  1. Back links return to the text, tested.
  2. Tests cover each, tested.
  3. Keyboard use is complete, tested.
  4. Spoken once, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; references.
- **Dependencies:** TKP-001, the Settings interface options.
- **Acceptance:**
  - [ ] Links behavior (unit tests).
  - [ ] Links display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Mark and links follow the reading direction.

### TKP-003 Numbers

- **Parent / sub-features:** Settings -> Reading -> Citations
- **What it does:** note numbers follow the numeral setting.
- **Rules and edge cases:**
  1. Both digit sets work, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. Superscript is optional, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; references.
- **Dependencies:** TKP-001, the Settings interface options.
- **Acceptance:**
  - [ ] Numbers behavior (unit tests).
  - [ ] Numbers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### TKP-004 Print

- **Parent / sub-features:** Settings -> Reading -> Citations
- **What it does:** notes print with the text.
- **Rules and edge cases:**
  1. Footnotes print at the page end, tested.
  2. The list prints at the end, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; references.
- **Dependencies:** TKP-001, the Settings interface options.
- **Acceptance:**
  - [ ] Print behavior (unit tests).
  - [ ] Print display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### TKP-005 Reset

- **Parent / sub-features:** Settings -> Reading -> Citations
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
- **Repo placement:** Settings -> Reading; references.
- **Dependencies:** TKP-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
