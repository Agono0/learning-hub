# 13.456 Text smoothing mode (detailed entries)

Header: repo checked at commit d204e39. Template: `../00-entry-template.md`. Entry ids: SPK-001+.

This file details the SPK block: how edges of letters are smoothed. Every entry follows the entry template.

### SPK-001 Style choices

- **Parent / sub-features:** Settings -> Reading -> Text smoothing mode
- **What it does:** smoothing follows the system, is grayscale or is sharp.
- **Rules and edge cases:**
  1. Follows the system is the default, tested.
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

### SPK-002 Platforms

- **Parent / sub-features:** Settings -> Reading -> Text smoothing mode
- **What it does:** support differs by platform.
- **Rules and edge cases:**
  1. The note is plain text [unverified], tested.
  2. Fallback follows the system, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; text.
- **Dependencies:** SPK-001, the Settings interface options.
- **Acceptance:**
  - [ ] Platforms behavior (unit tests).
  - [ ] Platforms display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### SPK-003 Arabic text

- **Parent / sub-features:** Settings -> Reading -> Text smoothing mode
- **What it does:** thin strokes and marks stay visible.
- **Rules and edge cases:**
  1. Marks are tested at each mode, tested.
  2. Zoom keeps it usable, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; text.
- **Dependencies:** SPK-001, the Settings interface options.
- **Acceptance:**
  - [ ] Arabic text behavior (unit tests).
  - [ ] Arabic text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### SPK-004 Scope

- **Parent / sub-features:** Settings -> Reading -> Text smoothing mode
- **What it does:** the setting covers app text only.
- **Rules and edge cases:**
  1. System text is untouched, tested.
  2. The scope is stated in text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; text.
- **Dependencies:** SPK-001, the Settings interface options.
- **Acceptance:**
  - [ ] Scope behavior (unit tests).
  - [ ] Scope display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### SPK-005 Reset

- **Parent / sub-features:** Settings -> Reading -> Text smoothing mode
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
- **Dependencies:** SPK-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
