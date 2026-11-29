# 13.375 Audio description track (detailed entries)

Header: repo checked at commit f242682. Template: `../00-entry-template.md`. Entry ids: NQY-001+.

This file details the NQY block: whether an extra spoken description plays with video. Every entry follows the entry template.

### NQY-001 Style choices

- **Parent / sub-features:** Settings -> Media -> Audio description
- **What it does:** descriptions are off, on when available or on with a notice.
- **Rules and edge cases:**
  1. On when available is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Media; accessibility.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### NQY-002 Availability

- **Parent / sub-features:** Settings -> Media -> Audio description
- **What it does:** the app says whether a track exists.
- **Rules and edge cases:**
  1. A text label shows it, tested.
  2. Missing tracks are stated, tested.
  3. Tests cover each, tested.
  4. Language follows the interface language, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Media; accessibility.
- **Dependencies:** NQY-001, the Settings interface options.
- **Acceptance:**
  - [ ] Availability behavior (unit tests).
  - [ ] Availability display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### NQY-003 Mixing

- **Parent / sub-features:** Settings -> Media -> Audio description
- **What it does:** description never covers speech.
- **Rules and edge cases:**
  1. Volume is balanced, tested.
  2. Pauses are used where the track allows, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Media; accessibility.
- **Dependencies:** NQY-001, the Settings interface options.
- **Acceptance:**
  - [ ] Mixing behavior (unit tests).
  - [ ] Mixing display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### NQY-004 Language

- **Parent / sub-features:** Settings -> Media -> Audio description
- **What it does:** the track follows the language choice.
- **Rules and edge cases:**
  1. Fallback order follows the language fallback setting, tested.
  2. The chosen language is named, tested.
  3. Tests cover each, tested.
  4. Help text explains, tested.
  5. Direction independent, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Media; accessibility.
- **Dependencies:** NQY-001, the Settings interface options.
- **Acceptance:**
  - [ ] Language behavior (unit tests).
  - [ ] Language display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### NQY-005 Reset

- **Parent / sub-features:** Settings -> Media -> Audio description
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
- **Repo placement:** Settings -> Media; accessibility.
- **Dependencies:** NQY-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
