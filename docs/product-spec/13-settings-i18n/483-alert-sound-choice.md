# 13.483 Alert sound choice (detailed entries)

Header: repo checked at commit 85ed296. Template: `../00-entry-template.md`. Entry ids: FGR-001+.

This file details the FGR block: which sound plays for alerts. Every entry follows the entry template.

### FGR-001 Style choices

- **Parent / sub-features:** Settings -> Accessibility -> Alert sound choice
- **What it does:** sounds are soft, standard, or none.
- **Rules and edge cases:**
  1. Soft is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Accessibility; sounds.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### FGR-002 Volume

- **Parent / sub-features:** Settings -> Accessibility -> Alert sound choice
- **What it does:** the system volume rules.
- **Rules and edge cases:**
  1. No override of silent mode, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; sounds.
- **Dependencies:** FGR-001, the Settings interface options.
- **Acceptance:**
  - [ ] Volume behavior (unit tests).
  - [ ] Volume display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### FGR-003 Not alone

- **Parent / sub-features:** Settings -> Accessibility -> Alert sound choice
- **What it does:** sound is never the only cue.
- **Rules and edge cases:**
  1. A visual cue is also shown, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; sounds.
- **Dependencies:** FGR-001, the Settings interface options.
- **Acceptance:**
  - [ ] Not alone behavior (unit tests).
  - [ ] Not alone display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### FGR-004 Preview

- **Parent / sub-features:** Settings -> Accessibility -> Alert sound choice
- **What it does:** each sound can be tried.
- **Rules and edge cases:**
  1. Preview respects silent mode, tested.
  2. Labels localize, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; sounds.
- **Dependencies:** FGR-001, the Settings interface options.
- **Acceptance:**
  - [ ] Preview behavior (unit tests).
  - [ ] Preview display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### FGR-005 Reset

- **Parent / sub-features:** Settings -> Accessibility -> Alert sound choice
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
- **Repo placement:** Settings -> Accessibility; sounds.
- **Dependencies:** FGR-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
