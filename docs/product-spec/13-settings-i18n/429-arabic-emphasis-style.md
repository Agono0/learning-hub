# 13.429 Arabic emphasis style (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: HXC-002, HXC-003. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the HXC block: how emphasized words look in Arabic text. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### HXC-002 No italics

- **Parent / sub-features:** Settings -> Language -> Emphasis
- **What it does:** slanted text is avoided for Arabic.
- **Rules and edge cases:**
  1. Italic requests map to weight or mark, tested.
  2. The rule is stated in text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; text.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] No italics behavior (unit tests).
  - [ ] No italics display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Slant is not used for Arabic [unverified].

### HXC-003 Not color alone

- **Parent / sub-features:** Settings -> Language -> Emphasis
- **What it does:** emphasis is not color alone.
- **Rules and edge cases:**
  1. A weight or mark is always present, tested.
  2. Contrast is kept, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; text.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Not color alone behavior (unit tests).
  - [ ] Not color alone display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
