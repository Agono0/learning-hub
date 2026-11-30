# 13.382 Unsaved changes warning (detailed entries)

Header: repo checked at commit 6875932. Template: `../00-entry-template.md`. Entry ids: WXC-001+.

This file details the WXC block: what happens when a learner leaves a page with unsaved typing. Every entry follows the entry template.

### WXC-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Leaving a page
- **What it does:** leaving asks first, saves a draft or leaves without asking.
- **Rules and edge cases:**
  1. Saves a draft is the default, tested.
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

### WXC-002 Wording

- **Parent / sub-features:** Settings -> Interface -> Leaving a page
- **What it does:** the question names what would be lost.
- **Rules and edge cases:**
  1. Text is plain, tested.
  2. Choices are labeled buttons, tested.
  3. Tests cover each, tested.
  4. Focus lands on the safe choice, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** WXC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Wording behavior (unit tests).
  - [ ] Wording display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### WXC-003 Drafts

- **Parent / sub-features:** Settings -> Interface -> Leaving a page
- **What it does:** drafts are kept on the device.
- **Rules and edge cases:**
  1. A draft can be discarded in one action, tested.
  2. Drafts expire after a stated time [unverified], tested.
  3. Tests cover each, tested.
  4. No draft is sent anywhere, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** WXC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Drafts behavior (unit tests).
  - [ ] Drafts display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### WXC-004 Exams

- **Parent / sub-features:** Settings -> Interface -> Leaving a page
- **What it does:** exams and timers keep their own rules.
- **Rules and edge cases:**
  1. Autosave applies in exams (ARE-023), tested.
  2. This setting never delays a timer, tested.
  3. Tests cover each, tested.
  4. The rule is stated in text, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** WXC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Exams behavior (unit tests).
  - [ ] Exams display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### WXC-005 Reset

- **Parent / sub-features:** Settings -> Interface -> Leaving a page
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
- **Dependencies:** WXC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
