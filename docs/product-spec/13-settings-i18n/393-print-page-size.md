# 13.393 Print page size (detailed entries)

Header: repo checked at commit 6875932. Template: `../00-entry-template.md`. Entry ids: KQT-001+.

This file details the KQT block: which paper size printouts use. Every entry follows the entry template.

### KQT-001 Style choices

- **Parent / sub-features:** Settings -> Data -> Printing
- **What it does:** printouts use A4, Letter or the printer default.
- **Rules and edge cases:**
  1. Printer default is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Data; print.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### KQT-002 Regional default

- **Parent / sub-features:** Settings -> Data -> Printing
- **What it does:** a regional default is a proposal.
- **Rules and edge cases:**
  1. The default follows the locale [unverified], tested.
  2. The choice is stated in text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Data; print.
- **Dependencies:** KQT-001, the Settings interface options.
- **Acceptance:**
  - [ ] Regional default behavior (unit tests).
  - [ ] Regional default display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### KQT-003 Fit

- **Parent / sub-features:** Settings -> Data -> Printing
- **What it does:** content fits the paper without cuts.
- **Rules and edge cases:**
  1. Tables reflow or split by row, tested.
  2. Tests cover each, tested.
  3. Margins are kept, tested.
  4. Preview shows page breaks, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Data; print.
- **Dependencies:** KQT-001, the Settings interface options.
- **Acceptance:**
  - [ ] Fit behavior (unit tests).
  - [ ] Fit display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### KQT-004 Orientation

- **Parent / sub-features:** Settings -> Data -> Printing
- **What it does:** orientation is a choice.
- **Rules and edge cases:**
  1. Portrait is the default, tested.
  2. Wide tables suggest landscape in text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Data; print.
- **Dependencies:** KQT-001, the Settings interface options.
- **Acceptance:**
  - [ ] Orientation behavior (unit tests).
  - [ ] Orientation display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### KQT-005 Reset

- **Parent / sub-features:** Settings -> Data -> Printing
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
- **Repo placement:** Settings -> Data; print.
- **Dependencies:** KQT-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
