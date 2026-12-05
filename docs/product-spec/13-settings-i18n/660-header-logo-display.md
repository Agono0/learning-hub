# 13.660 Header logo display (detailed entries)

Header: repo checked at commit 29b67fa. Template: `../00-entry-template.md`. Entry ids: NJC-001+.

This file details the NJC block: whether the logo shows in the header. Every entry follows the entry template.

### NJC-001 Style choices

- **Parent / sub-features:** Settings -> Appearance -> Header logo display
- **What it does:** logo, name or both.
- **Rules and edge cases:**
  1. Logo and name is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Appearance; header.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### NJC-002 Space

- **Parent / sub-features:** Settings -> Appearance -> Header logo display
- **What it does:** small screens show less.
- **Rules and edge cases:**
  1. A minimum set always shows, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; header.
- **Dependencies:** NJC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Space behavior (unit tests).
  - [ ] Space display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Logo sits on the start side.

### NJC-003 Screen readers

- **Parent / sub-features:** Settings -> Appearance -> Header logo display
- **What it does:** the app name is read once.
- **Rules and edge cases:**
  1. No duplicate announcements, tested.
  2. Labels localize, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; header.
- **Dependencies:** NJC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Screen readers behavior (unit tests).
  - [ ] Screen readers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Logo sits on the start side.

### NJC-004 Contrast

- **Parent / sub-features:** Settings -> Appearance -> Header logo display
- **What it does:** both themes are tested.
- **Rules and edge cases:**
  1. A light and dark version exist, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; header.
- **Dependencies:** NJC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Contrast behavior (unit tests).
  - [ ] Contrast display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Logo sits on the start side.

### NJC-005 Reset

- **Parent / sub-features:** Settings -> Appearance -> Header logo display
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
- **Repo placement:** Settings -> Appearance; header.
- **Dependencies:** NJC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
