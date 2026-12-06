# 13.229 Dictionary lookup on select (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: WBH-001, WBH-002, WBH-003, WBH-004, WBH-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the WBH block: a lookup card for a selected word from a bundled word list. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### WBH-001 Lookup on or off

- **Parent / sub-features:** Settings -> Reading -> Lookup
- **What it does:** lookup is off by default and the learner turns it on.
- **Rules and edge cases:**
  1. Default is off, tested.
  2. The card appears only after a deliberate action, tested.
  3. The setting persists per device, tested.
  4. It applies to reading surfaces only, tested.
  5. Selected text is never sent off the device in this entry, stated, tested.
- **Data:** Per-device toggle.
- **API and events:** Local persistence; no network calls.
- **UI:** Toggle.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** the Settings reading options.
- **Acceptance:**
  - [ ] Lookup on or off behavior (unit tests).
  - [ ] Lookup on or off display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### WBH-002 Lookup source

- **Parent / sub-features:** Settings -> Reading -> Lookup
- **What it does:** the card uses a word list that ships with the app.
- **Rules and edge cases:**
  1. The list is bundled; no network call is made, tested.
  2. Words not found say so, tested.
  3. The list version shows in settings, tested.
  4. Updates come with app releases, tested.
  5. Source and licence are listed in help, tested.
- **Data:** Bundled list.
- **API and events:** Local persistence; no network calls.
- **UI:** Card.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** WBH-001, the Settings reading options.
- **Acceptance:**
  - [ ] Lookup source behavior (unit tests).
  - [ ] Lookup source display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic entries are shown when the word list covers them [unverified].

### WBH-003 Lookup card content

- **Parent / sub-features:** Settings -> Reading -> Lookup
- **What it does:** the card shows the word, meaning and part of speech.
- **Rules and edge cases:**
  1. One to three meanings show, tested.
  2. Long text truncates with a more link, tested.
  3. Cards have a readable name, tested.
  4. Cards close with Escape, tested.
  5. Tests cover long entries, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Card.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** WBH-001, the Settings reading options.
- **Acceptance:**
  - [ ] Lookup card content behavior (unit tests).
  - [ ] Lookup card content display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Card direction follows the entry language.

### WBH-004 Lookup and privacy

- **Parent / sub-features:** Settings -> Reading -> Lookup
- **What it does:** lookups leave no history.
- **Rules and edge cases:**
  1. No lookup log is kept, tested.
  2. Recent words are not stored, tested.
  3. No analytics event holds the word, tested.
  4. Clearing data has nothing to clear here, tested.
  5. Tests assert no persistence, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Help text.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** WBH-001, the Settings reading options.
- **Acceptance:**
  - [ ] Lookup and privacy behavior (unit tests).
  - [ ] Lookup and privacy display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Help text localizes.

### WBH-005 Lookup reset

- **Parent / sub-features:** Settings -> Reading -> Lookup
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
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** WBH-001, the Settings reading options.
- **Acceptance:**
  - [ ] Lookup reset behavior (unit tests).
  - [ ] Lookup reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
