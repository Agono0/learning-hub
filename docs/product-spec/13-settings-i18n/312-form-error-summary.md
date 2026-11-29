# 13.312 Form error summary (detailed entries)

Header: repo checked at commit eee9603. Template: `../00-entry-template.md`. Entry ids: RKM-001+.

This file details the RKM block: how form mistakes are listed. Every entry follows the entry template.

### RKM-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Form errors
- **What it does:** errors show beside each field, in a summary at the top, or both.
- **Rules and edge cases:**
  1. Both is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### RKM-002 Summary links

- **Parent / sub-features:** Settings -> Interface -> Form errors
- **What it does:** each summary item links to its field.
- **Rules and edge cases:**
  1. Links move focus, tested.
  2. Text names the field and the problem, tested.
  3. Count is spoken, tested.
  4. Tests cover each, tested.
  5. The summary never auto-hides, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** RKM-001, the Settings interface options.
- **Acceptance:**
  - [ ] Summary links behavior (unit tests).
  - [ ] Summary links display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### RKM-003 Error wording

- **Parent / sub-features:** Settings -> Interface -> Form errors
- **What it does:** error text is plain.
- **Rules and edge cases:**
  1. Text says what to fix, tested.
  2. Text localizes, tested.
  3. Color is not the only cue, tested.
  4. Tests cover each, tested.
  5. No blame wording, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** RKM-001, the Settings interface options.
- **Acceptance:**
  - [ ] Error wording behavior (unit tests).
  - [ ] Error wording display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### RKM-004 Error focus

- **Parent / sub-features:** Settings -> Interface -> Form errors
- **What it does:** focus moves to the summary on submit.
- **Rules and edge cases:**
  1. Focus lands on the summary, tested.
  2. Screen readers hear the count, tested.
  3. Tests cover each, tested.
  4. Fixing an item removes it, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** RKM-001, the Settings interface options.
- **Acceptance:**
  - [ ] Error focus behavior (unit tests).
  - [ ] Error focus display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### RKM-005 Reset

- **Parent / sub-features:** Settings -> Interface -> Form errors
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
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** RKM-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
