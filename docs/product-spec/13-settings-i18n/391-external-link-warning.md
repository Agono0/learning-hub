# 13.391 External link warning (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: HNR-002, HNR-003, HNR-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the HNR block: what happens before a link leaves the app. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### HNR-002 Address text

- **Parent / sub-features:** Settings -> Privacy -> External links
- **What it does:** the full address is shown as text.
- **Rules and edge cases:**
  1. Long addresses wrap, tested.
  2. The domain is highlighted by shape, not color alone, tested.
  3. Tests cover each, tested.
  4. Copy is offered, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Privacy; links.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Address text behavior (unit tests).
  - [ ] Address text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Addresses stay left to right.

### HNR-003 Trusted list

- **Parent / sub-features:** Settings -> Privacy -> External links
- **What it does:** the learner can trust a site.
- **Rules and edge cases:**
  1. The list is local, tested.
  2. Entries can be removed, tested.
  3. Tests cover each, tested.
  4. No list is shared, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Privacy; links.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Trusted list behavior (unit tests).
  - [ ] Trusted list display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### HNR-004 Open in choice

- **Parent / sub-features:** Settings -> Privacy -> External links
- **What it does:** the link open choice still applies.
- **Rules and edge cases:**
  1. In app or browser follows the open in setting, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. No data is sent by the warning, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Privacy; links.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Open in choice behavior (unit tests).
  - [ ] Open in choice display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
