# 18.49 First reading experience

**Status:** reachable - `packages/core/src/firstread/a11y.ts` exists and the import graph reaches it; `packages/core/tests/defaults.test.ts` imports it; not driven in a browser.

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
- **Baseline:** `[x]` `packages/core/src/firstread/sample.ts` and the screen `/reading/welcome` (`ReadingWelcome.tsx`): own text in English and Arabic, bundled so it opens offline, one of each annotation type, and a button that keeps a copy in the library (deletable there). Keeping a copy needs the app's store.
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
- **Baseline:** `[x]` `firstread/hints.ts` and `FirstHint.tsx`: six hints, once each, dismiss, never again, reset on the welcome page, a polite live region, none in exam mode. The exam flag is a prop; nothing passes it yet, because no exam mode flag exists to read. Reset sits on the welcome page, not in settings.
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
- **Baseline:** `[~]` `firstread/defaults.ts`: reads the system theme, text size and language, asks once after three minutes, reset, and the table. The values are shown, not applied to the app. Per document (rule 4) is later.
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
- **Baseline:** `[x]` `firstread/open.ts`: a file picker, the share page and a pasted link, the supported types, an explained error, drag in. The help link goes to the tour on the same page, because no help page exists.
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
- **Baseline:** `[~]` `firstread/a11y.ts`: contrast, text size and motion with a preview, skippable, stored in `reading.firstread`, reachable at `/reading/welcome`. The choice is stored and previewed; the reader does not apply it yet.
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
- **Baseline:** `[~]` `firstread/empty.ts` and `ReadingEmptyState.tsx`: one action per state, both languages, no picture. Shown on the welcome page for an empty library; the `/reading` page and the notes list do not use it yet.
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
- **Baseline:** `[x]` `firstread/tour.ts` and `ReadingTour.tsx`: six steps, skip, arrow keys flipped for right to left, focus moves to the step, replay only resets the tour's position.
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
- **Baseline:** `[~]` tests in `packages/core/tests/firstread.test.ts` and `apps/web/tests/dom/reading-welcome.test.tsx` cover hints once, offline sample, RTL and the tour. There is no CI to run them (rule 5).
- **Arabic and RTL:** no direction-specific behavior.
