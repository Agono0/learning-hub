# 13.371 Minimum text size floor (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: JLQ-002, JLQ-003, JLQ-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the JLQ block: the smallest size any text may shrink to. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### JLQ-002 Dense views

- **Parent / sub-features:** Settings -> Accessibility -> Text size floor
- **What it does:** dense views respect the floor.
- **Rules and edge cases:**
  1. Tables and lists grow, not clip, tested.
  2. Horizontal scroll is a last resort, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; text.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Dense views behavior (unit tests).
  - [ ] Dense views display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### JLQ-003 Relation to text size

- **Parent / sub-features:** Settings -> Accessibility -> Text size floor
- **What it does:** the floor works with the text size setting.
- **Rules and edge cases:**
  1. The larger value wins, tested.
  2. The rule is stated in text, tested.
  3. Tests cover each, tested.
  4. Zoom keeps it usable, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; text.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Relation to text size behavior (unit tests).
  - [ ] Relation to text size display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### JLQ-004 Labels

- **Parent / sub-features:** Settings -> Accessibility -> Text size floor
- **What it does:** small labels follow the floor.
- **Rules and edge cases:**
  1. Captions and badges follow it, tested.
  2. Icons scale with it, tested.
  3. Tests cover each, tested.
  4. Truncation is the last resort, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; text.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Labels behavior (unit tests).
  - [ ] Labels display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.
