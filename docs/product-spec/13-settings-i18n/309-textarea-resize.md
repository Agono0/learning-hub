# 13.309 Textarea resize (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: NGT-002, NGT-003, NGT-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the NGT block: how multi-line fields grow. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### NGT-002 Maximum height

- **Parent / sub-features:** Settings -> Interface -> Text areas
- **What it does:** growth stops at a limit.
- **Rules and edge cases:**
  1. The limit is a share of the screen, tested.
  2. The field then scrolls, tested.
  3. Tests cover each, tested.
  4. Typing never jumps the page, tested.
  5. Zoom keeps it usable, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Maximum height behavior (unit tests).
  - [ ] Maximum height display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### NGT-003 Resize handle

- **Parent / sub-features:** Settings -> Interface -> Text areas
- **What it does:** the handle has a keyboard alternative.
- **Rules and edge cases:**
  1. A size menu is available, tested.
  2. The handle has a text name, tested.
  3. Touch targets meet the minimum, tested.
  4. Tests cover each, tested.
  5. The choice persists per device, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Resize handle behavior (unit tests).
  - [ ] Resize handle display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Handle sits on the reading end side.

### NGT-004 Character count

- **Parent / sub-features:** Settings -> Interface -> Text areas
- **What it does:** a count shows near a limit.
- **Rules and edge cases:**
  1. Count is text, tested.
  2. It is spoken at set steps, tested.
  3. Digits follow the numeral setting, tested.
  4. Tests cover each, tested.
  5. Limits are never silent, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Character count behavior (unit tests).
  - [ ] Character count display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.
