# 13.317 Avatar shape (detailed entries)

Header: repo checked at commit eee9603. Template: `../00-entry-template.md`. Entry ids: XSC-001+.

This file details the XSC block: how profile pictures are cropped. Every entry follows the entry template.

### XSC-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Avatars
- **What it does:** avatars are round, rounded square or square.
- **Rules and edge cases:**
  1. Round is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; people lists.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### XSC-002 Initials fallback

- **Parent / sub-features:** Settings -> Interface -> Avatars
- **What it does:** no picture shows initials.
- **Rules and edge cases:**
  1. Initials follow the name's script, tested.
  2. Color is not meaning, tested.
  3. Tests cover each, tested.
  4. Screen readers hear the name, tested.
  5. Long names are cut safely, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; people lists.
- **Dependencies:** XSC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Initials fallback behavior (unit tests).
  - [ ] Initials fallback display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Initials follow the script.

### XSC-003 Size

- **Parent / sub-features:** Settings -> Interface -> Avatars
- **What it does:** avatars follow the interface size choice.
- **Rules and edge cases:**
  1. Sizes scale with text size, tested.
  2. Touch targets keep the minimum, tested.
  3. Tests cover each, tested.
  4. The choice persists per device, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; people lists.
- **Dependencies:** XSC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Size behavior (unit tests).
  - [ ] Size display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### XSC-004 Alt text

- **Parent / sub-features:** Settings -> Interface -> Avatars
- **What it does:** pictures have names.
- **Rules and edge cases:**
  1. Alt text is the person's name, tested.
  2. Decorative use is silent, tested.
  3. Tests cover each, tested.
  4. Alt text localizes, tested.
  5. No extra data is read, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; people lists.
- **Dependencies:** XSC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Alt text behavior (unit tests).
  - [ ] Alt text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Alt text localizes.

### XSC-005 Reset

- **Parent / sub-features:** Settings -> Interface -> Avatars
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
- **Repo placement:** Settings -> Interface; people lists.
- **Dependencies:** XSC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
