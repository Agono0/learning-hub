# 13.335 Form autosave indicator (detailed entries)

Header: repo checked at commit 7b9de55. Template: `../00-entry-template.md`. Entry ids: VLN-001+.

This file details the VLN block: how forms show that they saved. Every entry follows the entry template.

### VLN-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Autosave
- **What it does:** forms show a text status, an icon or nothing when all is saved.
- **Rules and edge cases:**
  1. Text status is the default, tested.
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

### VLN-002 Status wording

- **Parent / sub-features:** Settings -> Interface -> Autosave
- **What it does:** status says saving, saved or failed.
- **Rules and edge cases:**
  1. Text is plain, tested.
  2. Text localizes, tested.
  3. Tests cover each, tested.
  4. Failure has a retry button, tested.
  5. Screen readers hear changes once, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** VLN-001, the Settings interface options.
- **Acceptance:**
  - [ ] Status wording behavior (unit tests).
  - [ ] Status wording display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### VLN-003 Saved time

- **Parent / sub-features:** Settings -> Interface -> Autosave
- **What it does:** the last saved time is text.
- **Rules and edge cases:**
  1. Format follows the time format setting, tested.
  2. Digits follow the numeral setting, tested.
  3. Tests cover each, tested.
  4. Time zone follows the setting, tested.
  5. The text can be hidden, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** VLN-001, the Settings interface options.
- **Acceptance:**
  - [ ] Saved time behavior (unit tests).
  - [ ] Saved time display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### VLN-004 Offline

- **Parent / sub-features:** Settings -> Interface -> Autosave
- **What it does:** offline edits say they are waiting.
- **Rules and edge cases:**
  1. Waiting is text, tested.
  2. Sync follows when back online, tested.
  3. Tests cover each, tested.
  4. No edit is lost, tested.
  5. Conflicts ask first, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** VLN-001, the Settings interface options.
- **Acceptance:**
  - [ ] Offline behavior (unit tests).
  - [ ] Offline display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### VLN-005 Reset

- **Parent / sub-features:** Settings -> Interface -> Autosave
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
- **Dependencies:** VLN-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
