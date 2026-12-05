# 13.452 Caption position (detailed entries)

Header: repo checked at commit 771e095. Template: `../00-entry-template.md`. Entry ids: NHZ-001+.

This file details the NHZ block: where captions sit near images. Every entry follows the entry template.

### NHZ-001 Style choices

- **Parent / sub-features:** Settings -> Reading -> Caption position
- **What it does:** captions sit below, above or beside images.
- **Rules and edge cases:**
  1. Below is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Reading; media.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### NHZ-002 Narrow screens

- **Parent / sub-features:** Settings -> Reading -> Caption position
- **What it does:** side captions move below.
- **Rules and edge cases:**
  1. The rule is stated in text, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; media.
- **Dependencies:** NHZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Narrow screens behavior (unit tests).
  - [ ] Narrow screens display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Side captions sit on the end side.

### NHZ-003 Screen readers

- **Parent / sub-features:** Settings -> Reading -> Caption position
- **What it does:** caption and image are linked.
- **Rules and edge cases:**
  1. Reading order is stable, tested.
  2. Labels localize, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; media.
- **Dependencies:** NHZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Screen readers behavior (unit tests).
  - [ ] Screen readers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Side captions sit on the end side.

### NHZ-004 Long captions

- **Parent / sub-features:** Settings -> Reading -> Caption position
- **What it does:** long captions never push images off screen.
- **Rules and edge cases:**
  1. Captions wrap, tested.
  2. Zoom keeps it usable, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; media.
- **Dependencies:** NHZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Long captions behavior (unit tests).
  - [ ] Long captions display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Side captions sit on the end side.

### NHZ-005 Reset

- **Parent / sub-features:** Settings -> Reading -> Caption position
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
- **Repo placement:** Settings -> Reading; media.
- **Dependencies:** NHZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
