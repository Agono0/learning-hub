# 13.360 List separator style (detailed entries)

Header: repo checked at commit 65d4bb8. Template: `../00-entry-template.md`. Entry ids: NJQ-001+.

This file details the NJQ block: how items in a sentence are separated. Every entry follows the entry template.

### NJQ-001 Style choices

- **Parent / sub-features:** Settings -> Language -> Lists in text
- **What it does:** lists use the language comma and and, or a plain comma.
- **Rules and edge cases:**
  1. Language style is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Language; wording.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### NJQ-002 Arabic comma

- **Parent / sub-features:** Settings -> Language -> Lists in text
- **What it does:** the Arabic comma is used in Arabic text.
- **Rules and edge cases:**
  1. Mixed text keeps each script's mark, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. Paste is not altered, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; wording.
- **Dependencies:** NJQ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Arabic comma behavior (unit tests).
  - [ ] Arabic comma display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic comma follows the script [unverified].

### NJQ-003 And wording

- **Parent / sub-features:** Settings -> Language -> Lists in text
- **What it does:** the last separator is a word.
- **Rules and edge cases:**
  1. Word localizes, tested.
  2. No serial comma rule is forced, tested.
  3. Tests cover each, tested.
  4. Long lists wrap, tested.
  5. Spoken as a list, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; wording.
- **Dependencies:** NJQ-001, the Settings interface options.
- **Acceptance:**
  - [ ] And wording behavior (unit tests).
  - [ ] And wording display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### NJQ-004 Long lists

- **Parent / sub-features:** Settings -> Language -> Lists in text
- **What it does:** long lists shorten with a count.
- **Rules and edge cases:**
  1. Full list is reachable, tested.
  2. Count is text, tested.
  3. Digits follow the numeral setting, tested.
  4. Tests cover each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; wording.
- **Dependencies:** NJQ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Long lists behavior (unit tests).
  - [ ] Long lists display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### NJQ-005 Reset

- **Parent / sub-features:** Settings -> Language -> Lists in text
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
- **Repo placement:** Settings -> Language; wording.
- **Dependencies:** NJQ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
