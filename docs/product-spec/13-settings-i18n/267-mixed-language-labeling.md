# 13.267 Mixed language labeling (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: SCY-001, SCY-002, SCY-003, SCY-004, SCY-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the SCY block: how text in a second language is marked inside a page. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### SCY-001 Language tags in content

- **Parent / sub-features:** Settings -> Language and region -> Mixed text
- **What it does:** inline text can carry a language tag.
- **Rules and edge cases:**
  1. Authors can tag runs of text, tested.
  2. Tags drive font, hyphenation and speech, tested.
  3. Untagged text uses the page language, tested.
  4. Tags are never shown as text by default, tested.
  5. Tests cover each use, tested.
- **Data:** Language tags.
- **API and events:** Local persistence; no network calls.
- **UI:** Editor menu.
- **Repo placement:** Settings -> Language and region; content surfaces.
- **Dependencies:** the Settings language and region options.
- **Acceptance:**
  - [ ] Language tags in content behavior (unit tests).
  - [ ] Language tags in content display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction follows the tag.

### SCY-002 Reader display of tags

- **Parent / sub-features:** Settings -> Language and region -> Mixed text
- **What it does:** readers can show a small hint for tagged text.
- **Rules and edge cases:**
  1. Off by default, tested.
  2. On shows a short language name on hover or focus, tested.
  3. Screen readers switch voice where they can, tested.
  4. The hint never moves layout, tested.
  5. Tests cover each, tested.
- **Data:** Per-device toggle.
- **API and events:** Local persistence; no network calls.
- **UI:** Toggle.
- **Repo placement:** Settings -> Language and region; content surfaces.
- **Dependencies:** SCY-001, the Settings language and region options.
- **Acceptance:**
  - [ ] Reader display of tags behavior (unit tests).
  - [ ] Reader display of tags display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Names localize.

### SCY-003 Mixed text and bidi

- **Parent / sub-features:** Settings -> Language and region -> Mixed text
- **What it does:** mixed-direction text keeps a readable order.
- **Rules and edge cases:**
  1. Numbers and Latin names inside Arabic stay in order, tested.
  2. Punctuation sits on the correct side, tested.
  3. The editor can insert direction marks, tested.
  4. Marks are hidden by default, tested.
  5. Tests cover mixed lines, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language and region; content surfaces.
- **Dependencies:** SCY-001, the Settings language and region options.
- **Acceptance:**
  - [ ] Mixed text and bidi behavior (unit tests).
  - [ ] Mixed text and bidi display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Platform bidi rules apply.

### SCY-004 Mixed text and search

- **Parent / sub-features:** Settings -> Language and region -> Mixed text
- **What it does:** search finds text across scripts.
- **Rules and edge cases:**
  1. Search ignores direction marks, tested.
  2. Search matches digits in either set where the user allows, tested.
  3. Results show in context, tested.
  4. Tests cover each, tested.
  5. No diacritic stripping unless chosen, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language and region; content surfaces.
- **Dependencies:** SCY-001, the Settings language and region options.
- **Acceptance:**
  - [ ] Mixed text and search behavior (unit tests).
  - [ ] Mixed text and search display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Diacritic handling is an option [unverified].

### SCY-005 Mixed text reset

- **Parent / sub-features:** Settings -> Language and region -> Mixed text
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
- **Repo placement:** Settings -> Language and region; content surfaces.
- **Dependencies:** SCY-001, the Settings language and region options.
- **Acceptance:**
  - [ ] Mixed text reset behavior (unit tests).
  - [ ] Mixed text reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
