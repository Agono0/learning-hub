# 13.314 Placeholder text style (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: TPB-002, TPB-003. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the TPB block: how hint text inside empty fields looks. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### TPB-002 Contrast

- **Parent / sub-features:** Settings -> Interface -> Placeholders
- **What it does:** placeholders keep enough contrast.
- **Rules and edge cases:**
  1. Contrast meets the minimum, tested.
  2. Hidden is available, tested.
  3. Tests cover each, tested.
  4. Placeholders are never the only label, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Contrast behavior (unit tests).
  - [ ] Contrast display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### TPB-003 Examples

- **Parent / sub-features:** Settings -> Interface -> Placeholders
- **What it does:** placeholders can show an example.
- **Rules and edge cases:**
  1. Examples are text, tested.
  2. Examples localize, tested.
  3. Date and number examples follow the chosen formats, tested.
  4. Tests cover each, tested.
  5. Examples vanish on typing, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Examples behavior (unit tests).
  - [ ] Examples display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Examples follow the locale.
