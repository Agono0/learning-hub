# 13.348 Empty search result text (detailed entries)

Header: repo checked at commit 344d1fc. Template: `../00-entry-template.md`. Entry ids: LPW-001+.

This file details the LPW block: what shows when a search finds nothing. Every entry follows the entry template.

### LPW-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Search results
- **What it does:** an empty result shows a short message, tips or a clear button.
- **Rules and edge cases:**
  1. Short message is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; search.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### LPW-002 Message wording

- **Parent / sub-features:** Settings -> Interface -> Search results
- **What it does:** wording is plain.
- **Rules and edge cases:**
  1. Text says nothing matched, tested.
  2. Text shows the query, tested.
  3. Text localizes, tested.
  4. Tests cover each, tested.
  5. No blame wording, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; search.
- **Dependencies:** LPW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Message wording behavior (unit tests).
  - [ ] Message wording display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### LPW-003 Spelling help

- **Parent / sub-features:** Settings -> Interface -> Search results
- **What it does:** a spelling hint is optional.
- **Rules and edge cases:**
  1. Arabic spelling variants are tried first [unverified], tested.
  2. The hint is text, tested.
  3. Tests cover each, tested.
  4. It can be turned off, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; search.
- **Dependencies:** LPW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Spelling help behavior (unit tests).
  - [ ] Spelling help display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Variants follow the platform rules.

### LPW-004 Next steps

- **Parent / sub-features:** Settings -> Interface -> Search results
- **What it does:** next steps are actions, not decoration.
- **Rules and edge cases:**
  1. Clear filters is a button, tested.
  2. Focus lands on the message, tested.
  3. Tests cover each, tested.
  4. Screen readers hear it once, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; search.
- **Dependencies:** LPW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Next steps behavior (unit tests).
  - [ ] Next steps display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.

### LPW-005 Reset

- **Parent / sub-features:** Settings -> Interface -> Search results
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
- **Repo placement:** Settings -> Interface; search.
- **Dependencies:** LPW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
