# 13.435 Tashkeel display default (detailed entries)

Header: repo checked at commit 2c87261. Template: `../00-entry-template.md`. Entry ids: PFK-001+.

This file details the PFK block: whether vowel marks on Arabic letters are shown. Every entry follows the entry template.

### PFK-001 Style choices

- **Parent / sub-features:** Settings -> Language -> Diacritics
- **What it does:** marks are shown, hidden or shown on tap.
- **Rules and edge cases:**
  1. Shown is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Language; text.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### PFK-002 Source text

- **Parent / sub-features:** Settings -> Language -> Diacritics
- **What it does:** hiding never changes stored text.
- **Rules and edge cases:**
  1. Copy gives the stored text, tested.
  2. Search ignores marks by default, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; text.
- **Dependencies:** PFK-001, the Settings interface options.
- **Acceptance:**
  - [ ] Source text behavior (unit tests).
  - [ ] Source text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Marks are display only.

### PFK-003 Exams

- **Parent / sub-features:** Settings -> Language -> Diacritics
- **What it does:** exams keep their own tashkeel rules.
- **Rules and edge cases:**
  1. Exam passages follow ARE-066, tested.
  2. This setting covers the rest of the app, tested.
  3. Tests cover each, tested.
  4. The rule is stated in text, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; text.
- **Dependencies:** PFK-001, the Settings interface options.
- **Acceptance:**
  - [ ] Exams behavior (unit tests).
  - [ ] Exams display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### PFK-004 Readability

- **Parent / sub-features:** Settings -> Language -> Diacritics
- **What it does:** marks keep clear spacing.
- **Rules and edge cases:**
  1. Line height allows marks, tested.
  2. Tests cover each, tested.
  3. Zoom keeps marks intact, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; text.
- **Dependencies:** PFK-001, the Settings interface options.
- **Acceptance:**
  - [ ] Readability behavior (unit tests).
  - [ ] Readability display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Spacing suits Arabic marks.

### PFK-005 Reset

- **Parent / sub-features:** Settings -> Language -> Diacritics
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
- **Repo placement:** Settings -> Language; text.
- **Dependencies:** PFK-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
