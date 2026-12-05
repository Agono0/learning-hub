# 02.23 Mobile and touch editing (full template entries)

**Status:** reachable - `packages/core/src/design-tokens.ts` exists and the import graph reaches it; `packages/core/tests/design-tokens-harness.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/obsidian-inventory-16-commands-hotkeys.md` (command model, ideas), `../research/appflowy-inventory-01-editor-blocks.md` (editor concepts, ideas).

These entries specify editing on touch devices (phones, tablets, touch laptops). Desktop keyboard rules live in their own entries; this file owns where touch changes the interaction.

### BLK-338 Mobile editing model

- **Parent / sub-features:** BLK-030. Children: BLK-339 to BLK-347.
- **What it does:** the overall model: the same document, the same blocks, different interaction surfaces.
- **Rules and edge cases:**
  1. Feature parity rule: every block type renders and edits on mobile; a block whose editing UI is desktop-only marks explicitly in the registry (BLK-003) with a read-only mobile fallback and a "best edited on desktop" hint (proposal; no silent broken editors).
  2. The mobile editor is the same document model and the same transactions (BLK-030, pinned); only input handling, toolbars and menus differ.
  3. Reading mode: tapping into text enters editing; a dedicated read mode is not a separate mode, only the collapsed keyboard state (proposal; one model, keyboard up or down).
  4. Mobile breakpoints: phone under 600 px, tablet 600 to 1024 px, desktop above; touch capability, not width alone, selects touch interactions (proposal; pinned constants, a touch laptop gets both).
  5. RTL: all touch affordances mirror per BLK-302 (pinned).
- **Data:** registry flags per block type.
- **API and events:** none.
- **UI:** the adaptive shells.
- **Repo placement:** web `apps/web/src/components/editor/mobile/` (new), tests (new).
- **Dependencies:** BLK-003, BLK-030, BLK-302.
- **Acceptance:**
  - [ ] Registry fallback test (a desktop-only block renders read-only with the hint).
  - [ ] Breakpoint and touch-capability matrix test.
- **Test plan:** unit; device emulation tests.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** mirroring is rule 5 and a fixture.

### BLK-339 Touch selection

- **Parent / sub-features:** BLK-338. Children: BLK-034 (multi-block cousin).
- **What it does:** selecting text and blocks with a finger.
- **Rules and edge cases:**
  1. Tap places the caret; long-press selects the word and shows selection handles; dragging handles extends the selection (proposal; platform conventions).
  2. Double-tap selects the word; triple-tap selects the paragraph (proposal).
  3. Block selection: tapping a block's gutter area (24 px touch target left, or right in RTL, proposal) selects the block; tapping more gutters extends a multi-block selection per BLK-034's rules (pinned).
  4. Selection precision: handles magnify on fine text (under 14 px font size, proposal) so caret placement in dense Arabic diacritics stays possible.
  5. The floating toolbar (BLK-036) appears above the selection, repositioned to avoid the on-screen keyboard (BLK-341, pinned).
- **Data:** none.
- **API and events:** none.
- **UI:** handles, magnifier, gutter targets.
- **Repo placement:** web mobile components (new), tests (new).
- **Dependencies:** BLK-030, BLK-034, BLK-036, BLK-338, BLK-341.
- **Acceptance:**
  - [ ] Gesture map test (tap, long-press, double, triple).
  - [ ] Gutter multi-select test.
  - [ ] Toolbar-versus-keyboard positioning test.
- **Test plan:** device emulation tests.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** gutter side mirrors; the magnifier is a required Arabic fixture.

### BLK-340 The mobile toolbar

- **Parent / sub-features:** BLK-338. Children: BLK-036, BLK-341.
- **What it does:** the persistent editing bar above the on-screen keyboard.
- **Rules and edge cases:**
  1. Contents, left to right (reversed in RTL): format actions (bold, italic, more), turn-into, insert (+ opens BLK-343), indent and outdent, lists, link (proposal; the most-used subset of BLK-036's actions, pinned list).
  2. The bar scrolls horizontally when actions overflow; the insert and done buttons pin to the edges (proposal).
  3. A Done button collapses the keyboard (proposal; iOS and Android both need the explicit exit).
  4. Context sensitivity: inside a code block the bar swaps to code actions (language picker, indent); inside a table to cell navigation (proposal; per BLK-338 rule 1's registry flags).
  5. The bar never covers content: the viewport resizes above it (proposal; pinned, no overlap hacks).
- **Data:** none.
- **API and events:** none.
- **UI:** the bar.
- **Repo placement:** web mobile components (new), tests (new).
- **Dependencies:** BLK-003, BLK-036, BLK-338, BLK-341, BLK-343.
- **Acceptance:**
  - [ ] Per-context action swap test.
  - [ ] Pinned buttons under overflow test.
  - [ ] Viewport resize test (no covered text).
- **Test plan:** device emulation tests.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** action order mirrors.

### BLK-341 On-screen keyboard interplay

- **Parent / sub-features:** BLK-338. Children: BLK-283 (IME cousin).
- **What it does:** the editor behaves correctly while the keyboard animates, resizes and autocompletes.
- **Rules and edge cases:**
  1. The caret scrolls into view above the keyboard on focus and on every newline (proposal; the scroll accounts for the toolbar, BLK-340 rule 5).
  2. Keyboard open and close animations never lose the caret position or an in-flight composition (BLK-283 rules, pinned).
  3. Autocorrect and predictive text commit through the same input events as typing; the editor treats them as normal text input (proposal; no special-casing beyond BLK-283's composition rules).
  4. Hardware keyboard attached: the full desktop hotkey map activates (BLK-338 rule 4's touch-capability rule, pinned).
  5. Arabic keyboard specifics: diacritic (tashkeel) input composes as multi-codepoint graphemes; deletion removes whole graphemes, never halves (BLK-303 family, pinned as a mobile fixture).
- **Data:** none.
- **API and events:** none.
- **UI:** none beyond behavior.
- **Repo placement:** web mobile components (new), tests (new).
- **Dependencies:** BLK-030, BLK-283, BLK-303, BLK-338, BLK-340.
- **Acceptance:**
  - [ ] Caret-into-view test across keyboard states.
  - [ ] Grapheme deletion fixture (Arabic diacritics).
  - [ ] Hardware keyboard hotkey activation test.
- **Test plan:** device emulation tests; fixtures.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** rule 5 is the Arabic fixture.

### BLK-342 Touch drag and drop

- **Parent / sub-features:** BLK-338. Children: BLK-033 (handle cousin).
- **What it does:** moving blocks by touch.
- **Rules and edge cases:**
  1. Long-press on a block's gutter lifts it into drag mode with a haptic tick (BLK-345); the block follows the finger as a floating chip (proposal).
  2. Drop targets show the same indicators as desktop drag (BLK-033's rules, pinned); auto-scroll engages near viewport edges (proposal; 20 px edge zone, pinned constant).
  3. Dragging with a second finger scrolls (proposal; platform convention on long lists).
  4. Cancel: dragging back to the origin or tapping outside with the other finger cancels with no change (proposal).
  5. Multi-select drag: with blocks selected (BLK-339 rule 3), long-press drags the whole selection as a stacked chip with a count badge (proposal).
- **Data:** none.
- **API and events:** none.
- **UI:** drag chips, indicators, badges.
- **Repo placement:** web mobile components (new), tests (new).
- **Dependencies:** BLK-033, BLK-034, BLK-338, BLK-339, BLK-345.
- **Acceptance:**
  - [ ] Lift, move, drop test.
  - [ ] Cancel paths test.
  - [ ] Multi-select stacked chip test.
- **Test plan:** device emulation tests.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** indicators mirror.

### BLK-343 Mobile insert menu

- **Parent / sub-features:** BLK-032. Children: BLK-338.
- **What it does:** the + menu replacing the slash-first flow on touch.
- **Rules and edge cases:**
  1. The + button (toolbar, BLK-340) opens the full block-type sheet; typing slash in text also opens it, filtered live (proposal; both entry points reach the same sheet).
  2. The sheet groups per BLK-032's grouping rules (pinned) with 44 px touch rows (proposal; pinned target size).
  3. Recently used types pin to the top, max 4 (proposal; local device state, not synced).
  4. Search matches type names and aliases in both English and Arabic (proposal; alias table shared with BLK-032).
  5. Dismissing without a choice leaves the slash text in place (typed path) or nothing (+ path) (proposal; no stray blocks).
- **Data:** recent types (device-local).
- **API and events:** none.
- **UI:** the bottom sheet.
- **Repo placement:** web mobile components (new), tests (new).
- **Dependencies:** BLK-032, BLK-338, BLK-340.
- **Acceptance:**
  - [ ] Both entry points tested.
  - [ ] Bilingual alias search test.
  - [ ] Dismissal cleanliness test.
- **Test plan:** device emulation tests.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** Arabic aliases are a required fixture; the sheet mirrors.

### BLK-344 Mobile context menus

- **Parent / sub-features:** BLK-037. Children: BLK-338.
- **What it does:** long-press menus on blocks, text and links.
- **Rules and edge cases:**
  1. Long-press on a block (not the gutter, which drags per BLK-342) opens the block menu as a bottom sheet with the same actions as BLK-037 (pinned action parity).
  2. Long-press on selected text shows the native text menu extended with the editor's format actions (proposal; platform menus stay native where they exist).
  3. Long-press on a link shows: open, copy, edit, remove (proposal; BLK-169's actions).
  4. Sheets dismiss on scrim tap, swipe down or action; an action that opens a dialog stacks the dialog above the sheet (proposal).
  5. Destructive actions confirm per BLK-037's rule family (pinned).
- **Data:** none.
- **API and events:** none.
- **UI:** bottom sheets.
- **Repo placement:** web mobile components (new), tests (new).
- **Dependencies:** BLK-037, BLK-169, BLK-338, BLK-342.
- **Acceptance:**
  - [ ] Action parity test against BLK-037's list.
  - [ ] Sheet stacking test.
  - [ ] Destructive confirmation test.
- **Test plan:** device emulation tests.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** sheets mirror; labels localize.

### BLK-345 Haptics and touch feedback

- **Parent / sub-features:** BLK-338. Children: BLK-342.
- **What it does:** physical feedback for structural actions.
- **Rules and edge cases:**
  1. Haptic events: drag lift (light), drop (medium), destructive confirm (warning pattern), checkbox toggle (selection tick) (proposal set; platform haptic APIs, no custom vibration patterns).
  2. Haptics respect the OS-level reduction settings automatically (proposal; no in-app haptics toggle, the OS owns it).
  3. Visual feedback pairs with every haptic (proposal; haptics are enhancement, never the only signal, WCAG).
  4. No haptics on passive events (scrolling, selection movement, cursor placement) (proposal; feedback marks actions, not motion).
- **Data:** none.
- **API and events:** none.
- **UI:** none beyond feedback.
- **Repo placement:** web mobile components (new), tests (new).
- **Dependencies:** BLK-338, BLK-342.
- **Acceptance:**
  - [ ] Event-to-haptic mapping test (mocked haptic API).
  - [ ] No-haptics-on-passive test.
- **Test plan:** device emulation tests.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** none.

### BLK-346 Mobile performance budgets

- **Parent / sub-features:** BLK-115. Children: BLK-287, BLK-336.
- **What it does:** the budgets that keep a mid-range phone editing smoothly.
- **Rules and edge cases:**
  1. Reference device: a mid-range 2022 Android phone profile (proposal; CI throttling profile, 4x CPU slowdown as the proxy, pinned).
  2. Keystroke latency under 50 ms p95 on the reference profile; scroll at 60 fps through BLK-287's windowing (proposal; window sizes shrink on mobile, pinned tuning per form factor).
  3. Cold open of a 500-block page under 2 seconds on the reference profile (proposal).
  4. Memory: the editor tab stays under 300 MB on the reference profile for a 1,000-block page (proposal; measured in CI).
  5. Budget regressions block merge (BLK-115 rule family, pinned).
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** performance test config (new), CI jobs (new).
- **Dependencies:** BLK-115, BLK-287, BLK-336, BLK-338.
- **Acceptance:**
  - [ ] CI budget tests on the throttled profile.
- **Test plan:** performance tests.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** an Arabic page fixture is in the performance corpus (bidi shaping costs real time).

### BLK-347 Responsive editor layout

- **Parent / sub-features:** BLK-338. Children: BLK-346.
- **What it does:** page width, margins and block layout across form factors.
- **Rules and edge cases:**
  1. Content column: max 708 px centered on desktop (design token, verify against `packages/core/src/design-tokens.ts`); full width minus 16 px gutters on phone (proposal; pinned gutters).
  2. Column blocks (BLK-060 family) stack vertically on phone in source order (proposal; the stacked order is the reading order, so RTL stacks start from the right column's content, pinned decision).
  3. Wide blocks (tables, boards) scroll horizontally on phone with a visible scroll affordance and a "fit to width" toggle (proposal).
  4. Media blocks cap at viewport width; aspect ratios preserved (BLK-050 family rules, pinned).
  5. The editor's side panels (comments, BLK-317) become full-screen sheets on phone (proposal).
- **Data:** none.
- **API and events:** none.
- **UI:** the responsive shells.
- **Repo placement:** web layout components (new), visual tests (new).
- **Dependencies:** BLK-050, BLK-060, BLK-317, BLK-338, design tokens.
- **Acceptance:**
  - [ ] Breakpoint snapshot tests.
  - [ ] Column stacking order test including RTL.
  - [ ] Wide-block scroll affordance test.
- **Test plan:** visual tests across breakpoints.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the RTL stacking order is a required fixture.
