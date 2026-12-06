# 13.354 Time zone display (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: GZT-002, GZT-003, GZT-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the GZT block: how time zones are shown next to times. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### GZT-002 Zone names

- **Parent / sub-features:** Settings -> Language -> Time zones
- **What it does:** zone names are plain words.
- **Rules and edge cases:**
  1. Names are text, tested.
  2. Names localize, tested.
  3. Tests cover each, tested.
  4. Offsets are optional, tested.
  5. Daylight changes are named [unverified], tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; time.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Zone names behavior (unit tests).
  - [ ] Zone names display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### GZT-003 Event zone

- **Parent / sub-features:** Settings -> Language -> Time zones
- **What it does:** an event keeps its own zone.
- **Rules and edge cases:**
  1. Times show in the learner's zone and the event's zone on request, tested.
  2. Tests cover each, tested.
  3. Conversion is shown as text, tested.
  4. Preview shows each, tested.
  5. No silent shifts, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; time.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Event zone behavior (unit tests).
  - [ ] Event zone display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### GZT-004 Travel

- **Parent / sub-features:** Settings -> Language -> Time zones
- **What it does:** a changed device zone asks first.
- **Rules and edge cases:**
  1. A prompt names both zones, tested.
  2. The choice persists, tested.
  3. Tests cover each, tested.
  4. Reminders keep their meaning, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; time.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Travel behavior (unit tests).
  - [ ] Travel display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.
