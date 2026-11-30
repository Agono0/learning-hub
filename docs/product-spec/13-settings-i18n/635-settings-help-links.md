# 13.635 Settings help links (detailed entries)

Header: repo checked at commit 92bfbf1. Template: `../00-entry-template.md`. Entry ids: TPH-001+.

This file details the TPH block: whether settings pages link to short help. Every entry follows the entry template.

### TPH-001 Style choices

- **Parent / sub-features:** Settings -> Help -> Settings help links
- **What it does:** hidden, an icon or text links.
- **Rules and edge cases:**
  1. Text links is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Help; settings.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### TPH-002 Not icon alone

- **Parent / sub-features:** Settings -> Help -> Settings help links
- **What it does:** links have text.
- **Rules and edge cases:**
  1. Contrast is kept, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Help; settings.
- **Dependencies:** TPH-001, the Settings interface options.
- **Acceptance:**
  - [ ] Not icon alone behavior (unit tests).
  - [ ] Not icon alone display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Links sit on the end side.

### TPH-003 Content

- **Parent / sub-features:** Settings -> Help -> Settings help links
- **What it does:** help text is plain and short.
- **Rules and edge cases:**
  1. No marketing text, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Help; settings.
- **Dependencies:** TPH-001, the Settings interface options.
- **Acceptance:**
  - [ ] Content behavior (unit tests).
  - [ ] Content display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Links sit on the end side.

### TPH-004 Offline

- **Parent / sub-features:** Settings -> Help -> Settings help links
- **What it does:** help works offline where stored.
- **Rules and edge cases:**
  1. Missing help says so, tested.
  2. The note is plain text [unverified], tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Help; settings.
- **Dependencies:** TPH-001, the Settings interface options.
- **Acceptance:**
  - [ ] Offline behavior (unit tests).
  - [ ] Offline display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Links sit on the end side.

### TPH-005 Reset

- **Parent / sub-features:** Settings -> Help -> Settings help links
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
- **Repo placement:** Settings -> Help; settings.
- **Dependencies:** TPH-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
