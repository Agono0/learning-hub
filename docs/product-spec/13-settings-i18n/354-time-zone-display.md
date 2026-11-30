# 13.354 Time zone display (detailed entries)

Header: repo checked at commit 65d4bb8. Template: `../00-entry-template.md`. Entry ids: GZT-001+.

This file details the GZT block: how time zones are shown next to times. Every entry follows the entry template.

### GZT-001 Style choices

- **Parent / sub-features:** Settings -> Language -> Time zones
- **What it does:** times show the zone always, only when it differs, or never.
- **Rules and edge cases:**
  1. Only when it differs is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Language; time.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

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
- **Dependencies:** GZT-001, the Settings interface options.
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
- **Dependencies:** GZT-001, the Settings interface options.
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
- **Dependencies:** GZT-001, the Settings interface options.
- **Acceptance:**
  - [ ] Travel behavior (unit tests).
  - [ ] Travel display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### GZT-005 Reset

- **Parent / sub-features:** Settings -> Language -> Time zones
- **What it does:** one action restores defaults.
- **Rules and edge cases:**
  1. Reset is a labeled button, tested.
  2. It needs no confirmation, tested.
  3. Other options stay unchanged, tested.
  4. Reset is local, tested.
  5. The preview updates, tested.
- **Data:** Defaults.
- **API and events:** Local persistence; no network calls.
- **UI:** Button.
- **Repo placement:** Settings -> Language; time.
- **Dependencies:** GZT-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
