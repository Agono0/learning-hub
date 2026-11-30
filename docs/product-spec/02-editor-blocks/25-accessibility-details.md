# 02.25 Editor accessibility details (full template entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: none new (WCAG 2.2 criteria are the standard; repo anchor `packages/core/src/a11y/wcag.ts` verified via BLK-107).

These entries are the operational layer under BLK-107 (the editor accessibility contract, pinned). BLK-107 owns the contract; this file owns the catalogs, matrices and programs that implement it. Nothing here overrides BLK-107.

### BLK-358 Announcement catalog per operation

- **Parent / sub-features:** BLK-107 rule 4, BLK-106. Children: BLK-359.
- **What it does:** the exact list of what gets announced, in what words, when.
- **Rules and edge cases:**
  1. One polite announcement per operation, no doubles (BLK-107 rule 4, pinned). The catalog pins the message per operation: block inserted ("Heading added, position 3 of 12"), moved, converted ("Paragraph turned into bulleted list"), deleted ("Block deleted, Undo available"), indenter changes, list state changes (proposal wording; localized at render).
  2. Selection announcements: entering a block announces its accessible name (BLK-107 rule 2, pinned); extending a multi-block selection announces the count ("4 blocks selected", BLK-034 family).
  3. Async outcomes announce: paste completion with counts (BLK-221), import completion, sync recovery (BLK-332) (proposal; errors assert per BLK-366).
  4. No announcement for: typing, caret movement within a block, remote cursors (BLK-329; other people's motion is not announced, proposal), hover.
  5. The catalog is a data table in code with a test asserting every row has a localization key (proposal; an unlisted operation is a bug).
- **Data:** the catalog table.
- **API and events:** none.
- **UI:** none audible-visual split: announcements are live-region only (BLK-359).
- **Repo placement:** web `apps/web/src/components/editor/a11y-announce.ts` (new), tests (new).
- **Dependencies:** BLK-034, BLK-106, BLK-107, BLK-221, BLK-329, BLK-332, BLK-359.
- **Acceptance:**
  - [ ] Every catalog row tested for message and localization key.
  - [ ] The no-announce list tested (typing produces zero live-region traffic).
- **Test plan:** unit with a live-region test double.
- **Sources:** proposal implementing BLK-107.
- **Baseline:** [ ] new.
- **Arabic and RTL:** messages localize with plural rules (Arabic six-category fixture per the DBS-387 pattern).

### BLK-359 Live region architecture

- **Parent / sub-features:** BLK-358. Children: BLK-366.
- **What it does:** the DOM machinery announcements pass through.
- **Rules and edge cases:**
  1. One polite region and one assertive region for the whole editor (proposal; regions are singletons, blocks never create their own).
  2. Politeness routing: the catalog (BLK-358) is polite; assertive is reserved for errors and destructive confirmations (proposal; pinned two-level model).
  3. Rapid announcements coalesce: a burst (drag-move of 10 blocks) announces once with the summary (proposal; 200 ms window, pinned).
  4. The region clears its text after each announcement cycle so repeated identical messages re-announce (proposal; the standard empty-then-set pattern).
  5. Regions sit outside any transformed or filtered container (proposal; CSS containment breaks live regions in some readers).
- **Data:** none.
- **API and events:** none.
- **UI:** the two region elements (visually hidden).
- **Repo placement:** web a11y module (new), tests (new).
- **Dependencies:** BLK-107, BLK-358, BLK-366.
- **Acceptance:**
  - [ ] Coalescing test.
  - [ ] Repeat-announce test.
  - [ ] Placement test (regions outside transformed containers).
- **Test plan:** unit with a DOM test rig.
- **Sources:** proposal implementing BLK-107.
- **Baseline:** [ ] new.
- **Arabic and RTL:** regions carry the UI language and direction attributes.

### BLK-360 Keyboard-only coverage matrix

- **Parent / sub-features:** BLK-107. Children: BLK-241 (drag alternative), BLK-037.
- **What it does:** the checklist proving every pointer action has a keyboard path.
- **Rules and edge cases:**
  1. The matrix lists every editor action (from the command registry, BLK-235 family) with its keyboard path; an action without one is a release blocker (proposal; generated from the registry, so new actions appear in the matrix automatically).
  2. Pointer-only interactions get explicit alternatives: drag and drop via cut and paste (BLK-107 rule 6, pinned), resize handles via menu numeric controls, hover-revealed controls via focus and menu (proposal).
  3. The matrix runs as a test: each row asserts the keyboard path produces the same document change as the pointer path (proposal; equivalence, not just existence).
  4. Touch-only gestures (BLK-339 long-press family) are exempt on desktop but must have desktop equivalents listed (proposal).
  5. The matrix is per-platform where keys differ (Cmd versus Ctrl, proposal; the test parameterizes).
- **Data:** the matrix (generated, checked in as a snapshot).
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/tests/a11y-keyboard-matrix.test.tsx` (new).
- **Dependencies:** BLK-037, BLK-107, BLK-235, BLK-241, BLK-339.
- **Acceptance:**
  - [ ] Zero uncovered actions in CI.
  - [ ] Equivalence assertions pass per row.
- **Test plan:** this entry is the matrix.
- **Sources:** proposal implementing BLK-107.
- **Baseline:** [ ] new.
- **Arabic and RTL:** matrix rows include RTL mirror cases for direction-dependent actions.

### BLK-361 Focus management rules

- **Parent / sub-features:** BLK-107 rule 5. Children: BLK-344, BLK-355.
- **What it does:** where focus goes when UI opens, closes and deletes.
- **Rules and edge cases:**
  1. Opening a menu or dialog moves focus into it (first item or the labelled initial control); Escape returns focus to the exact prior location, including the caret offset (proposal; pinned return contract).
  2. Deleting the focused element moves focus to the next sensible survivor: next block, else previous, else the page body (proposal; never to nowhere).
  3. Focus trapping: modal dialogs trap; menus and popovers do not trap but close on focus leaving (proposal; the distinction is pinned per component kind).
  4. Focus visible always: every interactive element shows the theme's focus ring on keyboard focus (proposal; pointer focus may suppress per :focus-visible).
  5. Async focus theft is forbidden: a re-render or remote change (BLK-329 family) never moves the user's focus (proposal; tested with simulated remote edits).
- **Data:** none.
- **API and events:** none.
- **UI:** focus rings, traps.
- **Repo placement:** web a11y module (new), tests (new).
- **Dependencies:** BLK-107, BLK-329, BLK-344, BLK-355.
- **Acceptance:**
  - [ ] Return-contract test per dialog and menu kind.
  - [ ] Survivor rule test on deletion.
  - [ ] No-theft test under simulated remote edits.
- **Test plan:** UI tests.
- **Sources:** proposal implementing BLK-107.
- **Baseline:** [ ] new.
- **Arabic and RTL:** "next" and "previous" follow visual order (mirrored in RTL).

### BLK-362 Zoom and text scaling behavior

- **Parent / sub-features:** BLK-107. Children: BLK-347 (responsive cousin).
- **What it does:** the editor stays usable at 200 percent browser zoom and with OS text scaling.
- **Rules and edge cases:**
  1. At 200 percent zoom: no horizontal scrolling of the content column, no clipped controls, no overlapping floating UI (WCAG 1.4.10 reflow, proposal; tested at 320 px effective width).
  2. Text-only zoom to 200 percent: block layouts adapt (toolbars wrap, tables switch to the BLK-347 rule 3 scroll affordance) (proposal).
  3. Fixed pixel sizes are forbidden for text and touch targets; tokens and relative units only (proposal; enforced by a lint rule over the editor styles).
  4. Zoom never loses the caret or scroll anchor: the reading position survives zoom changes (proposal; the BLK-330 family anchor logic reused).
  5. Media blocks scale with their containers (BLK-347 rule 4, pinned).
- **Data:** none.
- **API and events:** none.
- **UI:** none beyond behavior.
- **Repo placement:** web styles and tests (new).
- **Dependencies:** BLK-107, BLK-330, BLK-347, design tokens.
- **Acceptance:**
  - [ ] Reflow test at 320 px.
  - [ ] Lint rule over editor styles in CI.
  - [ ] Scroll-anchor survival test.
- **Test plan:** visual and lint tests.
- **Sources:** WCAG 1.4.10 (standard); proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** reflow tests run in both directions.

### BLK-363 Reduced motion detail

- **Parent / sub-features:** BLK-107 rule 8. Children: BLK-342 (haptics cousin).
- **What it does:** the exact list of animations that stop under prefers-reduced-motion.
- **Rules and edge cases:**
  1. Disabled: drag ghost animation and caret transitions (BLK-107 rule 8, pinned), plus: block insert/remove transitions, menu scale-ins, hover lifts, skeleton shimmer, confetti-style success effects (proposal list; the registry of animated components drives the test).
  2. Replaced, not removed: state changes still communicate through instant states and the announcement catalog (proposal; motion is never the only channel).
  3. Essential motion stays: the drag indicator line and focus rings (proposal; they carry meaning, not decoration).
  4. The setting follows the OS automatically; no in-app toggle (proposal; same posture as BLK-345 rule 2).
- **Data:** none.
- **API and events:** none.
- **UI:** none beyond behavior.
- **Repo placement:** web styles (new), tests (new).
- **Dependencies:** BLK-107, BLK-342, BLK-345, BLK-358.
- **Acceptance:**
  - [ ] Registry-driven test: every animated component asserts its reduced behavior.
  - [ ] Replacement-channel test (state still communicated).
- **Test plan:** unit; visual.
- **Sources:** proposal implementing BLK-107.
- **Baseline:** [ ] new.
- **Arabic and RTL:** none.

### BLK-364 Contrast and theme check details

- **Parent / sub-features:** BLK-107 rule 7. Children: design tokens.
- **What it does:** the contrast matrix beyond text: every meaningful visual distinction.
- **Rules and edge cases:**
  1. The checked set: body text, placeholder text, selection highlight versus text, insertion line, focus rings, comment highlights (BLK-349), remote cursor colors (BLK-329), chart palette (DBS-206 rule 4), badge text (proposal; one table, per theme, against `packages/core/src/a11y/wcag.ts`).
  2. Non-text targets meet 3:1 against adjacent colors; text meets 4.5:1 (WCAG, pinned thresholds).
  3. The 8-color presence palette (BLK-328) and the chart palette ship with pre-checked pairs; adding a color requires the check to pass in CI (proposal).
  4. Color independence: no state is color-only; badges pair color with icon or text (proposal; tested by a grayscale render audit).
  5. User content (text colors, BLK-022) is exempt from enforcement but the picker marks low-contrast combinations with a hint (proposal; user's content, user's choice, informed).
- **Data:** the contrast table.
- **API and events:** none.
- **UI:** the picker hint.
- **Repo placement:** core checks (existing wcag.ts extended, verify), CI tests (new).
- **Dependencies:** BLK-022, BLK-107, BLK-328, BLK-329, BLK-349, DBS-206.
- **Acceptance:**
  - [ ] Full matrix passes in both themes.
  - [ ] Grayscale audit passes.
  - [ ] Picker hint test.
- **Test plan:** unit against the token table; visual audits.
- **Sources:** WCAG (standard); repo anchor verified.
- **Baseline:** [~] wcag.ts exists; the editor matrix is new.
- **Arabic and RTL:** none.

### BLK-365 Accessible name generation rules

- **Parent / sub-features:** BLK-107 rule 2. Children: BLK-358.
- **What it does:** how "Heading 2, 3 of 12" and its siblings get built for every block type.
- **Rules and edge cases:**
  1. Pattern: localized type name, then position among siblings of the same level, then one content hint (first 30 characters of plain text, BLK-003's toPlainText) (proposal; pinned pattern).
  2. Media and file blocks name their file name and kind ("Image, sunset.jpg, 5 of 12"); empty media blocks say so ("Empty image block") (proposal).
  3. Interactive contents declare themselves: a block containing a button or input names the control and its state ("To-do, checked, Buy milk") (proposal).
  4. Names update on content change but throttle announcements per BLK-359 rule 3 (pinned).
  5. The generator is one function per block type in the registry (BLK-003), tested per type (proposal; a type without a generator fails registration).
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** core registry (new), tests per type (new).
- **Dependencies:** BLK-003, BLK-107, BLK-359.
- **Acceptance:**
  - [ ] Per-type fixtures.
  - [ ] Registration-without-generator failure test.
- **Test plan:** unit fixtures.
- **Sources:** proposal implementing BLK-107.
- **Baseline:** [ ] new.
- **Arabic and RTL:** type names localize; content hints keep the content's language and direction.

### BLK-366 Assistive-tech compatibility targets

- **Parent / sub-features:** BLK-107. Children: BLK-367.
- **What it does:** which screen reader and browser pairs are tested, and what "working" means.
- **Rules and edge cases:**
  1. Target matrix: NVDA + Chrome on Windows, VoiceOver + Safari on macOS, VoiceOver on iOS Safari, TalkBack on Android Chrome (proposal; the current-1 major version of each).
  2. The smoke script per pair: create a heading, write Arabic and English text, convert a block, move a block, use find (BLK-243), comment (BLK-350) (proposal; the BLK-107 acceptance script, operationalized).
  3. The script runs manually per release cycle; failures file as release blockers (proposal; no full automation claims, reader behavior is too variable).
  4. Known-issue register: unavoidable reader quirks get documented with workarounds in the help page (BLK-307) (proposal).
- **Data:** the matrix and register (docs).
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `docs/` test program (new), help content (new).
- **Dependencies:** BLK-107, BLK-243, BLK-307, BLK-350, BLK-367.
- **Acceptance:**
  - [ ] The matrix and script exist and are current at release.
- **Test plan:** this entry is the program definition.
- **Sources:** proposal implementing BLK-107.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the smoke script's Arabic step is mandatory (bidi through a reader is the highest-risk path).

### BLK-367 Accessibility test program

- **Parent / sub-features:** BLK-107. Children: BLK-358 to BLK-366.
- **What it does:** the layered test setup that keeps the contract true.
- **Rules and edge cases:**
  1. Layers: automated axe scans per page state (BLK-107 acceptance, pinned), unit tests per catalog and matrix entry (BLK-358, BLK-360), visual regression for focus rings and contrast states (proposal), manual reader passes (BLK-366).
  2. Axe runs in CI on the editor's major states: empty page, populated page with every block family, open menus, open dialogs, mobile viewports (proposal; the state list is a fixture registry).
  3. A new block type fails review without its accessible-name generator (BLK-365 rule 5), its matrix rows (BLK-360 rule 1) and its axe pass (proposal; the checklist lives in the PR template).
  4. Regressions triage within one release cycle (proposal; accessibility bugs are not backlog decoration).
- **Data:** fixture registries.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** CI configuration (new), test suites (new).
- **Dependencies:** BLK-107, BLK-358 to BLK-366.
- **Acceptance:**
  - [ ] CI job definitions exist and gate merges.
- **Test plan:** this entry is the program.
- **Sources:** proposal implementing BLK-107.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the populated-page fixture is bilingual.
