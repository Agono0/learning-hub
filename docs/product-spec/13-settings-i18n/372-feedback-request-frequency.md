# 13.372 Feedback request frequency (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: KMT-002, KMT-003, KMT-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the KMT block: how often the app asks for feedback. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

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
- **Dependencies:** , the Settings interface options.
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
- **Dependencies:** , the Settings interface options.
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
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Wording behavior (unit tests).
  - [ ] Wording display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.
