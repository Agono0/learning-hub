# 13.337 Text truncation ellipsis (detailed entries)

Header: repo checked at commit 344d1fc. Template: `../00-entry-template.md`. Entry ids: XBG-001+.

This file details the XBG block: how cut-off text looks. Every entry follows the entry template.

### XBG-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Long text
- **What it does:** long text is cut with an ellipsis, wrapped or shown in full.
- **Rules and edge cases:**
  1. Ellipsis is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### XBG-002 Full text access

- **Parent / sub-features:** Settings -> Interface -> Long text
- **What it does:** cut text can always be read in full.
- **Rules and edge cases:**
  1. A tooltip or detail shows the full text, tested.
  2. Screen readers read the full text, tested.
  3. Tests cover each, tested.
  4. Focus shows it too, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** XBG-001, the Settings interface options.
- **Acceptance:**
  - [ ] Full text access behavior (unit tests).
  - [ ] Full text access display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Ellipsis side follows the writing direction.

### XBG-003 Line count

- **Parent / sub-features:** Settings -> Interface -> Long text
- **What it does:** cut text shows one, two or three lines.
- **Rules and edge cases:**
  1. Two is the default [unverified], tested.
  2. The choice persists per device, tested.
  3. Tests cover each, tested.
  4. Zoom keeps it usable, tested.
  5. Preview shows each, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** XBG-001, the Settings interface options.
- **Acceptance:**
  - [ ] Line count behavior (unit tests).
  - [ ] Line count display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Cut side follows the writing direction.

### XBG-004 Mixed scripts

- **Parent / sub-features:** Settings -> Interface -> Long text
- **What it does:** mixed-script text is cut safely.
- **Rules and edge cases:**
  1. Cuts never split a letter join, tested.
  2. Numbers stay whole, tested.
  3. Tests cover each, tested.
  4. Direction marks are kept, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** XBG-001, the Settings interface options.
- **Acceptance:**
  - [ ] Mixed scripts behavior (unit tests).
  - [ ] Mixed scripts display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Cuts respect Arabic joins [unverified].

### XBG-005 Reset

- **Parent / sub-features:** Settings -> Interface -> Long text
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
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** XBG-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
