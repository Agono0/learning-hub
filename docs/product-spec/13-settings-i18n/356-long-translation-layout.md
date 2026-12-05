# 13.356 Long translation layout (detailed entries)

Header: repo checked at commit 65d4bb8. Template: `../00-entry-template.md`. Entry ids: JCN-001+.

This file details the JCN block: how screens cope with longer wording. Every entry follows the entry template.

### JCN-001 Style choices

- **Parent / sub-features:** Settings -> Language -> Layout
- **What it does:** longer text wraps, scales down slightly or scrolls.
- **Rules and edge cases:**
  1. Wraps is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Language; layout.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### JCN-002 No clipped labels

- **Parent / sub-features:** Settings -> Language -> Layout
- **What it does:** labels are never clipped.
- **Rules and edge cases:**
  1. Buttons grow in height, tested.
  2. Tests use long strings, tested.
  3. Truncation is the last resort, tested.
  4. Full text stays reachable, tested.
  5. Preview shows each, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; layout.
- **Dependencies:** JCN-001, the Settings interface options.
- **Acceptance:**
  - [ ] No clipped labels behavior (unit tests).
  - [ ] No clipped labels display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### JCN-003 Pseudo-language test

- **Parent / sub-features:** Settings -> Language -> Layout
- **What it does:** a test language catches problems early.
- **Rules and edge cases:**
  1. It is available to testers only, tested.
  2. It stretches text, tested.
  3. Tests cover each, tested.
  4. It includes mixed scripts, tested.
  5. Failures are listed, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; layout.
- **Dependencies:** JCN-001, the Settings interface options.
- **Acceptance:**
  - [ ] Pseudo-language test behavior (unit tests).
  - [ ] Pseudo-language test display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### JCN-004 Zoom

- **Parent / sub-features:** Settings -> Language -> Layout
- **What it does:** zoom and long text combine safely.
- **Rules and edge cases:**
  1. Layouts reflow, tested.
  2. No sideways scrolling for text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; layout.
- **Dependencies:** JCN-001, the Settings interface options.
- **Acceptance:**
  - [ ] Zoom behavior (unit tests).
  - [ ] Zoom display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### JCN-005 Reset

- **Parent / sub-features:** Settings -> Language -> Layout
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
- **Repo placement:** Settings -> Language; layout.
- **Dependencies:** JCN-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
