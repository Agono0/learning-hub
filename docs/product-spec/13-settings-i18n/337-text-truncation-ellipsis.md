# 13.337 Text truncation ellipsis (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: XBG-002, XBG-003, XBG-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the XBG block: how cut-off text looks. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### XBG-002 Full text access

- **Parent / sub-features:** Settings -> Interface -> Long text
- **What it does:** cut text can always be read in full.
- **Rules and edge cases:**
  1. A tooltip or detail shows the full text, tested.
  2. Screen readers read the full text, tested.
  3. Tests cover each, tested.
  4. Focus shows it too, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Full text access behavior (unit tests).
  - [ ] Full text access display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Ellipsis side follows the writing direction.

### XBG-003 Line count

- **Parent / sub-features:** Settings -> Interface -> Long text
- **What it does:** cut text shows one, two or three lines.
- **Rules and edge cases:**
  1. Two is the default [unverified], tested.
  2. The choice persists per device, tested.
  3. Tests cover each, tested.
  4. Zoom keeps it usable, tested.
  5. Preview shows each, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Line count behavior (unit tests).
  - [ ] Line count display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Cut side follows the writing direction.

### XBG-004 Mixed scripts

- **Parent / sub-features:** Settings -> Interface -> Long text
- **What it does:** mixed-script text is cut safely.
- **Rules and edge cases:**
  1. Cuts never split a letter join, tested.
  2. Numbers stay whole, tested.
  3. Tests cover each, tested.
  4. Direction marks are kept, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; lists.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Mixed scripts behavior (unit tests).
  - [ ] Mixed scripts display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Cuts respect Arabic joins [unverified].
