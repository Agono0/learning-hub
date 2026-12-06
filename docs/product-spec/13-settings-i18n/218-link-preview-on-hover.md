# 13.218 Link preview on hover (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: FKM-001, FKM-002, FKM-003, FKM-004, FKM-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the FKM block: a small card that shows where a link leads before the learner follows it. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### FKM-001 Preview on or off

- **Parent / sub-features:** Settings -> Reading -> Links
- **What it does:** link previews show only if the learner turns them on.
- **Rules and edge cases:**
  1. Default is off, tested.
  2. The card shows destination host and title only, stated, tested.
  3. No page is fetched for the preview; only the stored link text and host show, tested.
  4. The setting persists per device, tested.
  5. Keyboard focus can open the card, tested.
- **Data:** Per-device toggle.
- **API and events:** Local persistence; no network calls.
- **UI:** Toggle with sample.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** the Settings reading options.
- **Acceptance:**
  - [ ] Preview on or off behavior (unit tests).
  - [ ] Preview on or off display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Card text follows the page direction.

### FKM-002 Preview delay

- **Parent / sub-features:** Settings -> Reading -> Links
- **What it does:** the delay before the card appears is short, medium or long.
- **Rules and edge cases:**
  1. Choices are 300 ms, 600 ms and 1,000 ms; values are proposals [unverified], tested.
  2. The default is 600 ms, tested.
  3. Moving away cancels the card, tested.
  4. Touch devices use long press instead, tested.
  5. The delay never blocks the link, tested.
- **Data:** Per-device delay.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** FKM-001, the Settings reading options.
- **Acceptance:**
  - [ ] Preview delay behavior (unit tests).
  - [ ] Preview delay display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Delay values are locale independent.

### FKM-003 External link marking

- **Parent / sub-features:** Settings -> Reading -> Links
- **What it does:** links that leave the app are marked on the card.
- **Rules and edge cases:**
  1. External links show a marker and the host, tested.
  2. Internal links show the section name, tested.
  3. The marker has text for screen readers, tested.
  4. No tracking parameters are shown or added, tested.
  5. Marking cannot be turned off for external links, stated, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Card marker.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** FKM-001, the Settings reading options.
- **Acceptance:**
  - [ ] External link marking behavior (unit tests).
  - [ ] External link marking display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Marker sits at the end in reading direction.

### FKM-004 Unsafe link warning

- **Parent / sub-features:** Settings -> Reading -> Links
- **What it does:** known unsafe link patterns show a warning state on the card.
- **Rules and edge cases:**
  1. The check uses a local pattern list, not a lookup of the page, tested.
  2. The warning explains why in plain words, tested.
  3. The learner can still follow the link after a confirm, tested.
  4. The list updates with app releases only, tested.
  5. The warning never blocks internal links, tested.
- **Data:** Local pattern list.
- **API and events:** Local persistence; no network calls.
- **UI:** Warning state.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** FKM-001, the Settings reading options.
- **Acceptance:**
  - [ ] Unsafe link warning behavior (unit tests).
  - [ ] Unsafe link warning display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Warning text localizes.

### FKM-005 Preview accessibility

- **Parent / sub-features:** Settings -> Reading -> Links
- **What it does:** the card opens by keyboard and closes with Escape.
- **Rules and edge cases:**
  1. Focus moves to the card only on request, tested.
  2. Escape closes and returns focus to the link, tested.
  3. The card has a readable name, tested.
  4. It never traps focus, tested.
  5. Screen readers announce the host once, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Card.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** FKM-001, the Settings reading options.
- **Acceptance:**
  - [ ] Preview accessibility behavior (unit tests).
  - [ ] Preview accessibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Announcements localize.
