# 13.429 Arabic emphasis style (detailed entries)

Header: repo checked at commit 2c87261. Template: `../00-entry-template.md`. Entry ids: HXC-001+.

This file details the HXC block: how emphasized words look in Arabic text. Every entry follows the entry template.

### HXC-001 Style choices

- **Parent / sub-features:** Settings -> Language -> Emphasis
- **What it does:** emphasis uses weight, color with an underline, or a bracket mark.
- **Rules and edge cases:**
  1. Weight is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Language; text.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### HXC-002 No italics

- **Parent / sub-features:** Settings -> Language -> Emphasis
- **What it does:** slanted text is avoided for Arabic.
- **Rules and edge cases:**
  1. Italic requests map to weight or mark, tested.
  2. The rule is stated in text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; text.
- **Dependencies:** HXC-001, the Settings interface options.
- **Acceptance:**
  - [ ] No italics behavior (unit tests).
  - [ ] No italics display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Slant is not used for Arabic [unverified].

### HXC-003 Not color alone

- **Parent / sub-features:** Settings -> Language -> Emphasis
- **What it does:** emphasis is not color alone.
- **Rules and edge cases:**
  1. A weight or mark is always present, tested.
  2. Contrast is kept, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; text.
- **Dependencies:** HXC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Not color alone behavior (unit tests).
  - [ ] Not color alone display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### HXC-004 Screen readers

- **Parent / sub-features:** Settings -> Language -> Emphasis
- **What it does:** emphasis is not read as noise.
- **Rules and edge cases:**
  1. Plain reading is the default, tested.
  2. An option reads emphasis, tested.
  3. Tests cover each, tested.
  4. Words localize, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; text.
- **Dependencies:** HXC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Screen readers behavior (unit tests).
  - [ ] Screen readers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### HXC-005 Reset

- **Parent / sub-features:** Settings -> Language -> Emphasis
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
- **Repo placement:** Settings -> Language; text.
- **Dependencies:** HXC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
