# 13.518 Inline help bubble style (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: FNP-002, FNP-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the FNP block: how small help notes appear next to fields. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### FNP-002 Reading

- **Parent / sub-features:** Settings -> Help -> Inline help bubble style
- **What it does:** text below is always visible.
- **Rules and edge cases:**
  1. Bubbles open on focus and tap, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Help; help.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Reading behavior (unit tests).
  - [ ] Reading display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Bubbles open toward the reading start side [unverified].

### FNP-004 Dismissal

- **Parent / sub-features:** Settings -> Help -> Inline help bubble style
- **What it does:** bubbles close with one action.
- **Rules and edge cases:**
  1. Escape closes them, tested.
  2. Focus returns to the field, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Help; help.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Dismissal behavior (unit tests).
  - [ ] Dismissal display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Bubbles open toward the reading start side [unverified].
