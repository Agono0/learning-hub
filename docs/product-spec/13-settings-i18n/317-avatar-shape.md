# 13.317 Avatar shape (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: XSC-002, XSC-003, XSC-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the XSC block: how profile pictures are cropped. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### XSC-002 Initials fallback

- **Parent / sub-features:** Settings -> Interface -> Avatars
- **What it does:** no picture shows initials.
- **Rules and edge cases:**
  1. Initials follow the name's script, tested.
  2. Color is not meaning, tested.
  3. Tests cover each, tested.
  4. Screen readers hear the name, tested.
  5. Long names are cut safely, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; people lists.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Initials fallback behavior (unit tests).
  - [ ] Initials fallback display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Initials follow the script.

### XSC-003 Size

- **Parent / sub-features:** Settings -> Interface -> Avatars
- **What it does:** avatars follow the interface size choice.
- **Rules and edge cases:**
  1. Sizes scale with text size, tested.
  2. Touch targets keep the minimum, tested.
  3. Tests cover each, tested.
  4. The choice persists per device, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; people lists.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Size behavior (unit tests).
  - [ ] Size display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### XSC-004 Alt text

- **Parent / sub-features:** Settings -> Interface -> Avatars
- **What it does:** pictures have names.
- **Rules and edge cases:**
  1. Alt text is the person's name, tested.
  2. Decorative use is silent, tested.
  3. Tests cover each, tested.
  4. Alt text localizes, tested.
  5. No extra data is read, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; people lists.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Alt text behavior (unit tests).
  - [ ] Alt text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Alt text localizes.
