# 18.49 First reading experience

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover first use of the reader: a sample, hints and defaults. Core reading is 18.4.

### WLC-001 Sample document

- **Parent / sub-features:** WLC-000 first reading. Children WLC-002 to WLC-008.
- **What it does:** A short bundled sample teaches the reader controls.
- **Rules and edge cases:**
  1. Own text, no third party content.
  2. Both languages.
  3. Can be deleted.
  4. Works offline.
  5. Contains each annotation type.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/firstread/sample.ts` (new), tests `packages/core/tests/sample.test.ts` (new)
- **Dependencies:** ONB-001
- **Acceptance:**
  - [ ] Sample opens offline.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### WLC-002 Hints on first use

- **Parent / sub-features:** WLC-001.
- **What it does:** Short hints appear once per control with a way to turn them off.
- **Rules and edge cases:**
  1. Max 6 hints.
  2. Dismiss and never again.
  3. Reset in settings.
  4. Screen reader friendly.
  5. Not in exam mode.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/firstread/hints.ts` (new), tests `packages/core/tests/hints.test.ts` (new)
- **Dependencies:** WLC-001
- **Acceptance:**
  - [ ] Hints show once.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### WLC-003 Default reading settings

- **Parent / sub-features:** WLC-001.
- **What it does:** Defaults follow system theme, text size and language.
- **Rules and edge cases:**
  1. Reads system values.
  2. Prompt to adjust after 3 minutes (proposal).
  3. Reset to default.
  4. Per document later.
  5. Documented table.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/firstread/defaults.ts` (new), tests `packages/core/tests/defaults.test.ts` (new)
- **Dependencies:** SYS-001
- **Acceptance:**
  - [ ] System values used.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### WLC-004 Open a first file

- **Parent / sub-features:** WLC-001.
- **What it does:** Clear paths for adding a first file: picker, share, capture.
- **Rules and edge cases:**
  1. Three buttons.
  2. Supported types shown.
  3. Errors explained.
  4. Drag in on desktop.
  5. Help link.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/firstread/open.ts` (new), tests `packages/core/tests/open.test.ts` (new)
- **Dependencies:** WLC-001
- **Acceptance:**
  - [ ] Three paths work.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### WLC-005 Accessibility setup at first reading

- **Parent / sub-features:** WLC-001.
- **What it does:** A screen offers contrast, text size and motion choices.
- **Rules and edge cases:**
  1. Skippable.
  2. Preview.
  3. Stored.
  4. Reachable later.
  5. Screen reader friendly.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/firstread/a11y.ts` (new), tests `packages/core/tests/a11y.test.ts` (new)
- **Dependencies:** WLC-003
- **Acceptance:**
  - [ ] Skip works.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### WLC-006 Empty states in the reader

- **Parent / sub-features:** WLC-001.
- **What it does:** Empty libraries and empty notes have useful guidance.
- **Rules and edge cases:**
  1. One next action.
  2. No marketing text.
  3. Both languages.
  4. Illustration optional with alt text.
  5. Short.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/firstread/empty.ts` (new), tests `packages/core/tests/empty.test.ts` (new)
- **Dependencies:** WLC-001
- **Acceptance:**
  - [ ] One action shown.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### WLC-007 Reader tour on demand

- **Parent / sub-features:** WLC-001.
- **What it does:** A tour can be replayed from help.
- **Rules and edge cases:**
  1. Steps 5 to 7.
  2. Skippable.
  3. Keyboard friendly.
  4. Focus rules.
  5. Replay does not reset data.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/firstread/tour.ts` (new), tests `packages/core/tests/tour.test.ts` (new)
- **Dependencies:** WLC-002
- **Acceptance:**
  - [ ] Replay works.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### WLC-008 First reading tests

- **Parent / sub-features:** WLC-001.
- **What it does:** Tests for first use flows.
- **Rules and edge cases:**
  1. Fresh install tests.
  2. Hint once tests.
  3. Offline sample.
  4. RTL.
  5. CI.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/firstread/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** WLC-001
- **Acceptance:**
  - [ ] Hints once verified.
- **Test plan:** CI.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
