# 13.382 Unsaved changes warning (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: WXC-002, WXC-003, WXC-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the WXC block: what happens when a learner leaves a page with unsaved typing. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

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
- **Dependencies:** , the Settings interface options.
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
- **Dependencies:** , the Settings interface options.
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
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Exams behavior (unit tests).
  - [ ] Exams display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
