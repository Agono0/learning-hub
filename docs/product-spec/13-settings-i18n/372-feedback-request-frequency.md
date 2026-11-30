# 13.372 Feedback request frequency (detailed entries)

Header: repo checked at commit f242682. Template: `../00-entry-template.md`. Entry ids: KMT-001+.

This file details the KMT block: how often the app asks for feedback. Every entry follows the entry template.

### KMT-001 Style choices

- **Parent / sub-features:** Settings -> Privacy -> Feedback requests
- **What it does:** requests are never shown, rare or standard.
- **Rules and edge cases:**
  1. Rare is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Privacy; prompts.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### KMT-002 Timing

- **Parent / sub-features:** Settings -> Privacy -> Feedback requests
- **What it does:** requests never interrupt work.
- **Rules and edge cases:**
  1. Requests come after a finished task, tested.
  2. Never during an exam or timer, tested.
  3. Tests cover each, tested.
  4. Dismiss is one action, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Privacy; prompts.
- **Dependencies:** KMT-001, the Settings interface options.
- **Acceptance:**
  - [ ] Timing behavior (unit tests).
  - [ ] Timing display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### KMT-003 Memory

- **Parent / sub-features:** Settings -> Privacy -> Feedback requests
- **What it does:** a dismissed request stays dismissed.
- **Rules and edge cases:**
  1. The choice persists, tested.
  2. Frequency counts only from the last dismissal, tested.
  3. Tests cover each, tested.
  4. Reset restores the default, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Privacy; prompts.
- **Dependencies:** KMT-001, the Settings interface options.
- **Acceptance:**
  - [ ] Memory behavior (unit tests).
  - [ ] Memory display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### KMT-004 Wording

- **Parent / sub-features:** Settings -> Privacy -> Feedback requests
- **What it does:** requests are plain and optional.
- **Rules and edge cases:**
  1. No pressure wording, tested.
  2. No rewards, tested.
  3. Tests cover each, tested.
  4. Text localizes, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Privacy; prompts.
- **Dependencies:** KMT-001, the Settings interface options.
- **Acceptance:**
  - [ ] Wording behavior (unit tests).
  - [ ] Wording display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### KMT-005 Reset

- **Parent / sub-features:** Settings -> Privacy -> Feedback requests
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
- **Repo placement:** Settings -> Privacy; prompts.
- **Dependencies:** KMT-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
