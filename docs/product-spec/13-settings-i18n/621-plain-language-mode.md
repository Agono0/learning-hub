# 13.621 Plain language mode (detailed entries)

Header: repo checked at commit 92bfbf1. Template: `../00-entry-template.md`. Entry ids: BWP-001+.

This file details the BWP block: whether interface text uses simpler wording. Every entry follows the entry template.

### BWP-001 Style choices

- **Parent / sub-features:** Settings -> Accessibility -> Plain language mode
- **What it does:** standard wording or simpler wording.
- **Rules and edge cases:**
  1. Standard wording is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Accessibility; language.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### BWP-002 Scope

- **Parent / sub-features:** Settings -> Accessibility -> Plain language mode
- **What it does:** only interface text changes.
- **Rules and edge cases:**
  1. User content is untouched, tested.
  2. The scope is stated in text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; language.
- **Dependencies:** BWP-001, the Settings interface options.
- **Acceptance:**
  - [ ] Scope behavior (unit tests).
  - [ ] Scope display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text follows the reading direction.

### BWP-003 Translation

- **Parent / sub-features:** Settings -> Accessibility -> Plain language mode
- **What it does:** simpler wording needs its own translations.
- **Rules and edge cases:**
  1. Languages without it fall back to standard, tested.
  2. The note is plain text [unverified], tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; language.
- **Dependencies:** BWP-001, the Settings interface options.
- **Acceptance:**
  - [ ] Translation behavior (unit tests).
  - [ ] Translation display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text follows the reading direction.

### BWP-004 Meaning

- **Parent / sub-features:** Settings -> Accessibility -> Plain language mode
- **What it does:** simpler text never hides warnings.
- **Rules and edge cases:**
  1. Warnings keep all facts, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; language.
- **Dependencies:** BWP-001, the Settings interface options.
- **Acceptance:**
  - [ ] Meaning behavior (unit tests).
  - [ ] Meaning display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text follows the reading direction.

### BWP-005 Reset

- **Parent / sub-features:** Settings -> Accessibility -> Plain language mode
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
- **Repo placement:** Settings -> Accessibility; language.
- **Dependencies:** BWP-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
