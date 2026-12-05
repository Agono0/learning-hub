# 13.450 Focus ring thickness (detailed entries)

Header: repo checked at commit 771e095. Template: `../00-entry-template.md`. Entry ids: LFX-001+.

This file details the LFX block: how thick the focus outline is. Every entry follows the entry template.

### LFX-001 Style choices

- **Parent / sub-features:** Settings -> Accessibility -> Focus ring
- **What it does:** the ring is thin, standard or thick.
- **Rules and edge cases:**
  1. Standard is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Accessibility; focus.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### LFX-002 Contrast

- **Parent / sub-features:** Settings -> Accessibility -> Focus ring
- **What it does:** the ring keeps contrast on every surface.
- **Rules and edge cases:**
  1. Both themes are tested, tested.
  2. Ring never hides content, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; focus.
- **Dependencies:** LFX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Contrast behavior (unit tests).
  - [ ] Contrast display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Ring shape is direction independent.

### LFX-003 Keyboard use

- **Parent / sub-features:** Settings -> Accessibility -> Focus ring
- **What it does:** the ring shows for keyboard use.
- **Rules and edge cases:**
  1. Pointer use may hide it, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; focus.
- **Dependencies:** LFX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Keyboard use behavior (unit tests).
  - [ ] Keyboard use display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Ring shape is direction independent.

### LFX-004 Clipping

- **Parent / sub-features:** Settings -> Accessibility -> Focus ring
- **What it does:** the ring is never cut off.
- **Rules and edge cases:**
  1. Containers leave room, tested.
  2. Tests cover edges, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; focus.
- **Dependencies:** LFX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Clipping behavior (unit tests).
  - [ ] Clipping display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Ring shape is direction independent.

### LFX-005 Reset

- **Parent / sub-features:** Settings -> Accessibility -> Focus ring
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
- **Repo placement:** Settings -> Accessibility; focus.
- **Dependencies:** LFX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
