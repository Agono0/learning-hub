# 13.234 Link underline style (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: DNV-001, DNV-002, DNV-003, DNV-004, DNV-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the DNV block: how links stand out in text. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### DNV-001 Underline choices

- **Parent / sub-features:** Settings -> Reading -> Links look
- **What it does:** links are always underlined, underlined on hover or colored only.
- **Rules and edge cases:**
  1. Always underlined is the default, tested.
  2. Colored only is allowed when contrast with body text is above the minimum, tested.
  3. The choice persists per device, tested.
  4. A preview shows each, tested.
  5. High-contrast mode forces underline, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** the Settings reading options.
- **Acceptance:**
  - [ ] Underline choices behavior (unit tests).
  - [ ] Underline choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Underline sits correctly under Arabic script.

### DNV-002 Visited link style

- **Parent / sub-features:** Settings -> Reading -> Links look
- **What it does:** visited links can show a different color.
- **Rules and edge cases:**
  1. Visited marking is on by default, tested.
  2. It stays inside the app only, tested.
  3. It never reads browser history, tested.
  4. Clearing local data clears it, tested.
  5. Tests cover the state, tested.
- **Data:** Local visited set with cap.
- **API and events:** Local persistence; no network calls.
- **UI:** Toggle.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** DNV-001, the Settings reading options.
- **Acceptance:**
  - [ ] Visited link style behavior (unit tests).
  - [ ] Visited link style display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### DNV-003 Link focus ring

- **Parent / sub-features:** Settings -> Reading -> Links look
- **What it does:** focused links show a clear ring.
- **Rules and edge cases:**
  1. The ring is always visible on keyboard focus, tested.
  2. The ring meets the contrast minimum, tested.
  3. The ring is not removable, tested.
  4. Tests cover themes, tested.
  5. Mouse clicks show no ring, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** DNV-001, the Settings reading options.
- **Acceptance:**
  - [ ] Link focus ring behavior (unit tests).
  - [ ] Link focus ring display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Ring follows text bounds in RTL.

### DNV-004 Link color choice

- **Parent / sub-features:** Settings -> Reading -> Links look
- **What it does:** link color comes from a short fixed list.
- **Rules and edge cases:**
  1. Four colors; values are proposals [unverified], tested.
  2. Each keeps contrast above the minimum, tested.
  3. Dark variants exist, tested.
  4. Names are text, tested.
  5. The choice persists per device, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** DNV-001, the Settings reading options.
- **Acceptance:**
  - [ ] Link color choice behavior (unit tests).
  - [ ] Link color choice display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Names localize.

### DNV-005 Link look reset

- **Parent / sub-features:** Settings -> Reading -> Links look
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
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** DNV-001, the Settings reading options.
- **Acceptance:**
  - [ ] Link look reset behavior (unit tests).
  - [ ] Link look reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
