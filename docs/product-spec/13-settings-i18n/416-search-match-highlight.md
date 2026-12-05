# 13.416 Search match highlight (detailed entries)

Header: repo checked at commit 3dd521d. Template: `../00-entry-template.md`. Entry ids: NWC-001+.

This file details the NWC block: how matched words show in results. Every entry follows the entry template.

### NWC-001 Style choices

- **Parent / sub-features:** Settings -> Search -> Highlights
- **What it does:** matches show bold, a background or an underline.
- **Rules and edge cases:**
  1. Bold is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Search; results.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### NWC-002 Not color alone

- **Parent / sub-features:** Settings -> Search -> Highlights
- **What it does:** highlights do not rely on color.
- **Rules and edge cases:**
  1. Weight or underline carries meaning, tested.
  2. Contrast is kept, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Search; results.
- **Dependencies:** NWC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Not color alone behavior (unit tests).
  - [ ] Not color alone display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### NWC-003 Arabic matching

- **Parent / sub-features:** Settings -> Search -> Highlights
- **What it does:** highlights cover the matched letters.
- **Rules and edge cases:**
  1. Marks on letters are included, tested.
  2. Joined letters are not split [unverified], tested.
  3. Tests cover each, tested.
  4. Direction is kept, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Search; results.
- **Dependencies:** NWC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Arabic matching behavior (unit tests).
  - [ ] Arabic matching display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Highlights follow Arabic joins.

### NWC-004 Screen readers

- **Parent / sub-features:** Settings -> Search -> Highlights
- **What it does:** matches are not read as emphasis noise.
- **Rules and edge cases:**
  1. Plain text is read, tested.
  2. A count is available, tested.
  3. Tests cover each, tested.
  4. Words localize, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Search; results.
- **Dependencies:** NWC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Screen readers behavior (unit tests).
  - [ ] Screen readers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### NWC-005 Reset

- **Parent / sub-features:** Settings -> Search -> Highlights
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
- **Repo placement:** Settings -> Search; results.
- **Dependencies:** NWC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
