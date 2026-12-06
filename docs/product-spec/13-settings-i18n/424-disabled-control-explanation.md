# 13.424 Disabled control explanation (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: YHN-002, YHN-003, YHN-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the YHN block: how disabled controls explain themselves. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### YHN-002 Reachable

- **Parent / sub-features:** Settings -> Accessibility -> Disabled controls
- **What it does:** disabled controls can still be focused for the reason.
- **Rules and edge cases:**
  1. The reason is linked to the control, tested.
  2. Tests cover each, tested.
  3. Spoken once, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; forms.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Reachable behavior (unit tests).
  - [ ] Reachable display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### YHN-003 Wording

- **Parent / sub-features:** Settings -> Accessibility -> Disabled controls
- **What it does:** reasons are short and plain.
- **Rules and edge cases:**
  1. Text names what to do, tested.
  2. Text localizes, tested.
  3. Tests cover each, tested.
  4. No blame wording, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; forms.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Wording behavior (unit tests).
  - [ ] Wording display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### YHN-004 Hidden option

- **Parent / sub-features:** Settings -> Accessibility -> Disabled controls
- **What it does:** hidden controls are listed on request.
- **Rules and edge cases:**
  1. A text list is available, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. Nothing is hidden from screen readers by mistake, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; forms.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Hidden option behavior (unit tests).
  - [ ] Hidden option display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.
