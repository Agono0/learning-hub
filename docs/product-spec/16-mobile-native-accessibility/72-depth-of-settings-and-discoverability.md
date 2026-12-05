# 16.72 Settings discoverability

**Status:** reachable - `packages/core/src/discover/explain.ts` exists and the import graph reaches it; `packages/core/tests/explain.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover how users find and understand accessibility settings. Core accessibility is 16.1.

### DPT-001 Accessibility settings home

- **Parent / sub-features:** DPT-000 settings discoverability. Children DPT-002 to DPT-008.
- **What it does:** One page groups all accessibility settings with a short intro.
- **Rules and edge cases:**
  1. Groups: vision, motion, hearing, input, reading.
  2. Search.
  3. Reset group.
  4. Linked from first run.
  5. Keyboard.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/discover/home.ts` (new), tests `packages/core/tests/home.test.ts` (new)
- **Dependencies:** SYS-001
- **Acceptance:**
  - [ ] All groups listed.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### DPT-002 Settings search covers synonyms

- **Parent / sub-features:** DPT-001.
- **What it does:** Search finds settings by common words like big text or dark.
- **Rules and edge cases:**
  1. Synonym list.
  2. Both languages.
  3. Highlight.
  4. No result help.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/discover/search.ts` (new), tests `packages/core/tests/search.test.ts` (new)
- **Dependencies:** DPT-001
- **Acceptance:**
  - [ ] Big text finds text size.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### DPT-003 Per setting explanation

- **Parent / sub-features:** DPT-001.
- **What it does:** Each setting has a one line effect and a preview where practical.
- **Rules and edge cases:**
  1. One line.
  2. Preview.
  3. Default shown.
  4. Reset one.
  5. Both languages.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/discover/explain.ts` (new), tests `packages/core/tests/explain.test.ts` (new)
- **Dependencies:** DPT-001
- **Acceptance:**
  - [ ] Default shown.
- **Test plan:** Review.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### DPT-004 Quick access panel

- **Parent / sub-features:** DPT-001.
- **What it does:** A quick panel in the reader toggles the five most used options.
- **Rules and edge cases:**
  1. Text size, theme, spacing, motion, read aloud.
  2. Keyboard.
  3. Customize.
  4. State in text.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/discover/quick.ts` (new), tests `packages/core/tests/quick.test.ts` (new)
- **Dependencies:** DPT-001
- **Acceptance:**
  - [ ] Five toggles.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### DPT-005 Profiles of settings

- **Parent / sub-features:** DPT-001.
- **What it does:** Save a set of settings as a profile and switch fast.
- **Rules and edge cases:**
  1. Names.
  2. Apply.
  3. Export.
  4. Per device.
  5. Default.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/discover/profiles.ts` (new), tests `packages/core/tests/profiles.test.ts` (new)
- **Dependencies:** DPT-001
- **Acceptance:**
  - [ ] Switch applies.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### DPT-006 Follow system settings

- **Parent / sub-features:** DPT-001.
- **What it does:** Settings can follow system values or override them with a clear label.
- **Rules and edge cases:**
  1. Follow default.
  2. Override label.
  3. Reset to follow.
  4. Change detection.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/discover/follow.ts` (new), tests `packages/core/tests/follow.test.ts` (new)
- **Dependencies:** SYS-001
- **Acceptance:**
  - [ ] Follow works.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### DPT-007 Change summary

- **Parent / sub-features:** DPT-001.
- **What it does:** After changing settings a summary shows what changed with undo.
- **Rules and edge cases:**
  1. List.
  2. Undo.
  3. Timeout.
  4. Announce.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/discover/summary.ts` (new), tests `packages/core/tests/summary.test.ts` (new)
- **Dependencies:** DPT-001
- **Acceptance:**
  - [ ] Undo works.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### DPT-008 Discoverability tests

- **Parent / sub-features:** DPT-001.
- **What it does:** Registry based tests that fail the build when a setting cannot be found by search or reached by keyboard.
- **Rules and edge cases:**
  1. The settings registry lists each setting with `id`, `label`, `page`, `synonyms[]`; a test loops over all of it.
  2. Case: every setting has at least 2 synonyms, in English and Arabic; a setting with fewer fails with `missing_synonyms:<id>`.
  3. Case: searching the label of every setting returns that setting in the first 3 results.
  4. Case: searching each Arabic synonym returns the setting (after letter variant folding).
  5. Case: from the settings page start, every setting is reached with at most 40 Tab presses and the order matches the registry order within a page.
  6. Case: every setting row has an accessible name equal to its label plus its state word.
  7. Case: no two settings share the same label on one page; a duplicate fails with `duplicate_label:<id>`.
- **Data:** Registry fixture from the real registry plus a bad fixture with 1 missing synonym and 1 duplicate label.
- **API and events:** Functions under test: `searchSettings(query)`, `listSettings()`, `tabOrder(page)`.
- **UI:** One render test per page: Tab order matches registry order; focus ring visible on each row.
- **Repo placement:** `packages/core/src/discover/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** DPT-001
- **Acceptance:**
  - [ ] A fixture with one missing synonym fails with the named code.
  - [ ] Every label query returns its setting in the top 3.
  - [ ] Every setting is within 40 Tab presses.
  - [ ] The duplicate label fixture fails with the named code.
- **Test plan:** Vitest `packages/core/tests/settings-discoverability.test.ts`: `every_setting_has_2_synonyms`, `bad_fixture_missing_synonym_fails`, `label_search_top3`, `arabic_synonym_search_hits`, `tab_reach_within_40`, `accessible_name_label_plus_state`, `duplicate_label_fails`.
- **Sources:** our design
- **Baseline:** `[ ]` the settings registry and these tests do not exist yet.
- **Arabic and RTL:** no direction-specific behavior.
