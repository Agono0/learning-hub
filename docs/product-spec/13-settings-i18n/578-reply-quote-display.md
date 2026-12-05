# 13.578 Reply quote display (detailed entries)

Header: repo checked at commit 015a201. Template: `../00-entry-template.md`. Entry ids: DVN-001+.

This file details the DVN block: how the quoted message shows in a reply. Every entry follows the entry template.

### DVN-001 Style choices

- **Parent / sub-features:** Settings -> Reading -> Reply quote display
- **What it does:** full quote, short quote or link only.
- **Rules and edge cases:**
  1. Short quote is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Reading; comments.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### DVN-002 Length

- **Parent / sub-features:** Settings -> Reading -> Reply quote display
- **What it does:** long quotes are cut with a plain mark.
- **Rules and edge cases:**
  1. The full text opens on request, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; comments.
- **Dependencies:** DVN-001, the Settings interface options.
- **Acceptance:**
  - [ ] Length behavior (unit tests).
  - [ ] Length display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Quote bar sits on the start side.

### DVN-003 Arabic text

- **Parent / sub-features:** Settings -> Reading -> Reply quote display
- **What it does:** quoted text keeps its direction.
- **Rules and edge cases:**
  1. Direction isolation applies, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; comments.
- **Dependencies:** DVN-001, the Settings interface options.
- **Acceptance:**
  - [ ] Arabic text behavior (unit tests).
  - [ ] Arabic text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Quote bar sits on the start side.

### DVN-004 Screen readers

- **Parent / sub-features:** Settings -> Reading -> Reply quote display
- **What it does:** the quote is labelled as a quote.
- **Rules and edge cases:**
  1. Labels localize, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; comments.
- **Dependencies:** DVN-001, the Settings interface options.
- **Acceptance:**
  - [ ] Screen readers behavior (unit tests).
  - [ ] Screen readers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Quote bar sits on the start side.

### DVN-005 Reset

- **Parent / sub-features:** Settings -> Reading -> Reply quote display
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
- **Repo placement:** Settings -> Reading; comments.
- **Dependencies:** DVN-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
