# 02.16 Layout block details (full template entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/notion-inventory-02-blocks.md` (layout block concepts, verified where cited), `../research/appflowy-inventory-01-editor-blocks.md` (editor concepts).

These entries deepen the layout blocks: columns (BLK-154), tabs (BLK-153), table of contents (BLK-151), callouts (BLK-142) and synced blocks (BLK-061, BLK-152). Settings panels for these live in 07-block-settings-states.md; this file owns behavior.

### BLK-268 Columns block layout rules

- **Parent / sub-features:** BLK-154. Children: BLK-241 (drag between columns).
- **What it does:** side-by-side content: the column block holds two or more column children.
- **Rules and edge cases:**
  1. Column count: 2 to 4 (proposal; more is unreadable on all but the widest screens).
  2. Each column holds any blocks except another columns block (no nested columns, proposal; nesting depth traps are not worth it).
  3. Widths: equal by default, adjustable by a divider drag in 5% steps with a 15% minimum per column (proposal).
  4. A column never sits empty: removing the last block from a column leaves an empty paragraph (proposal; the caret needs a home).
  5. Column width data stores as percentages that always sum to 100 (normalized on every change, proposal).
- **Data:** columns block `{ widths: number[] }` with column children (BLK-154 structure).
- **API and events:** none.
- **UI:** divider drag handles.
- **Repo placement:** core `packages/core/src/blocks/columns.ts` (new), web rendering (new), tests (new).
- **Dependencies:** BLK-003, BLK-154, BLK-241.
- **Acceptance:**
  - [ ] Width normalization and minimum tested.
  - [ ] No-nested-columns rule tested (drop refused with indicator).
- **Test plan:** unit; visual.
- **Sources:** columns exist per `notion-inventory-02-blocks.md` (verified as a concept); rules proposal.
- **Baseline:** [~] partial. Column list renders from its carrier lines with ratios, stacks under 600 px and resizes in 5 percent steps (`packages/core/src/blocks/columns.ts`, `renderers/ColumnsBlock.tsx`); unit and render tests, not run in a browser. Column types are not in the registry. No acceptance box ticked.
- **Arabic and RTL:** column order follows direction: first column is inline-start (right in RTL); divider drag flips.

### BLK-269 Columns editing operations

- **Parent / sub-features:** BLK-268. Children: BLK-036 (turn-into interplay).
- **What it does:** adding, removing and dissolving columns, and moving content between them.
- **Rules and edge cases:**
  1. Add column appends an equal-width column up to the cap (BLK-268 rule 1); widths renormalize (proposal).
  2. Remove column moves its blocks to the previous column's end, never deletes content (proposal).
  3. Dissolve (turn the columns block back into a flat flow) concatenates columns in reading order (proposal; reading order in RTL is right column first, decision recorded).
  4. Moving blocks between columns is drag (BLK-241) or keyboard move (BLK-033.4 pattern) into the target column.
  5. Cut of a whole column block, then paste, reconstructs it exactly (BLK-222 fidelity).
- **Data:** per BLK-268.
- **API and events:** none.
- **UI:** column menu actions.
- **Repo placement:** as BLK-268.
- **Dependencies:** BLK-033, BLK-036, BLK-222, BLK-241, BLK-268.
- **Acceptance:**
  - [ ] Remove-moves-content tested (nothing lost).
  - [ ] Dissolve order tested in both directions.
- **Test plan:** unit; UI.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** dissolve order is the RTL-critical rule.

### BLK-270 Tabs block behavior

- **Parent / sub-features:** BLK-153. Children: none.
- **What it does:** tabbed content sections within a page.
- **Rules and edge cases:**
  1. Tabs: 2 to 8 per block (proposal); each tab has a plain-text label (DBS-180 rule 4 pattern) and a content area holding any blocks except another tabs block (proposal).
  2. The active tab is per user per session (local state, BLK-227 rule 1 pattern); the first tab is the default (proposal).
  3. Tab labels are editable inline; an empty label refuses with a shake, never deletes the tab (proposal).
  4. Removing a tab moves its content to the previous tab after a confirm naming the tab (BLK-269 rule 2 philosophy, proposal).
  5. Find-in-page searches all tabs and switches to the tab containing a match on navigation (BLK-227 rule 6 pattern, proposal).
  6. Deep link: a tab can be the target of a block anchor (BLK-002.3) inside it; following the link activates its tab (proposal).
- **Data:** tabs block `{ tabs: [{ label, blocks }] }`.
- **API and events:** none.
- **UI:** tab bar, inline label edit.
- **Repo placement:** core `packages/core/src/blocks/tabs.ts` (new), web (new), tests (new).
- **Dependencies:** BLK-002, BLK-003, BLK-153, BLK-227, DBS-180.
- **Acceptance:**
  - [ ] Cap, label rules and remove-confirm tested.
  - [ ] Search-switch and deep-link activation tested.
- **Test plan:** unit; UI.
- **Sources:** tabs exist as a concept per `notion-inventory-02-blocks.md` (verified); rules proposal.
- **Baseline:** [~] partial. Core rules (2 to 8 tabs, label cleaning, empty-label refusal, first-tab default, ARIA keys mirrored in RTL, no tabs inside tabs, add, rename, remove with content moved to the previous tab) are in `packages/core/src/blocks/tabs.ts`. The live preview draws an ARIA tablist with roving focus, inline rename, add, and remove behind a confirm that names the tab (`renderers/TabsBlock.tsx`); the active tab is view state, not stored. The public page and print show every tab under its label. Render tests, not run in a browser. Not built: find-in-page switch, deep-link activation, drag to reorder. No acceptance box ticked.
- **Arabic and RTL:** the tab bar scrolls inline-start first; active indicator mirrors.

### BLK-271 Table of contents generation rules

- **Parent / sub-features:** BLK-151. Children: BLK-223, BLK-231, BLK-232.
- **What it does:** the TOC block renders the page's heading outline live.
- **Rules and edge cases:**
  1. The TOC derives from headings in document order (BLK-223 rule 5, pinned), indented by level.
  2. Config: minimum and maximum levels included (default 1 to 3, proposal); headings outside the range are excluded.
  3. Empty result (no matching headings) renders the block's empty state with an explainer, and the block hides in print and export when empty (proposal).
  4. Headings inside toggles, tabs and columns are included (proposal; the TOC is about the document, not the layout); headings inside synced block instances include their origin instance's position (proposal).
  5. Numbered headings (BLK-232) show their computed numbers in the TOC (pinned there).
- **Data:** TOC block config `{ minLevel, maxLevel }`.
- **API and events:** none.
- **UI:** TOC rendering.
- **Repo placement:** core `packages/core/src/blocks/toc.ts` (new), tests with a nested-layout fixture (new).
- **Dependencies:** BLK-151, BLK-152, BLK-223, BLK-232, BLK-268, BLK-270.
- **Acceptance:**
  - [ ] Inclusion rules across layout blocks tested.
  - [ ] Empty-state hide in print and export tested.
- **Test plan:** unit fixtures.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** indentation flips in RTL; entries `dir="auto"`.

### BLK-272 Table of contents interaction

- **Parent / sub-features:** BLK-271. Children: BLK-002.3 (highlight).
- **What it does:** TOC entries jump to their headings; the current position reflects in the TOC.
- **Rules and edge cases:**
  1. Clicking an entry scrolls to the heading with the BLK-002.3 highlight (id-based, BLK-231 rule 1, pinned).
  2. The heading nearest the top of the viewport marks its entry as current (scroll spy), updating on scroll with a 100 ms throttle (proposal).
  3. The scroll spy never scrolls the TOC itself unless the current entry is out of the TOC's own visible area (proposal).
  4. Keyboard: the TOC is a navigable list (BLK-107); Enter follows the entry.
- **Data:** none.
- **API and events:** none.
- **UI:** current-entry style.
- **Repo placement:** web TOC component (new), tests (new).
- **Dependencies:** BLK-002, BLK-107, BLK-231, BLK-271.
- **Acceptance:**
  - [ ] Scroll spy accuracy tested with a synthetic scroll fixture.
  - [ ] Keyboard navigation tested.
- **Test plan:** UI tests.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** no special rules beyond BLK-271.

### BLK-273 Callout deep rules

- **Parent / sub-features:** BLK-142, BLK-043 family. Children: BLK-209 (palette).
- **What it does:** callout behavior beyond settings: icon, content, conversion.
- **Rules and edge cases:**
  1. The icon is an emoji or none (proposal; no image icons in v1); the default emoji comes from the callout's tone (info, warning, success, danger; tones are a proposal on top of BLK-142's color config).
  2. A callout holds any block children except columns and tabs (proposal; layout inside emphasis is noise).
  3. Converting a callout to a quote keeps children (BLK-229 matrix cell); converting to paragraph dissolves it (BLK-269 rule 3 pattern).
  4. Tone change re-tints icon, background and border together (proposal; the three are one choice).
  5. Export maps callouts to the `> [!NOTE]` family of admonition syntax where the target flavor supports it, else a quote with the icon as text (BLK-160; the flavor table is data with fixtures).
- **Data:** callout block `{ tone, icon?, background }` (extends BLK-142's config).
- **API and events:** none.
- **UI:** tone and icon pickers.
- **Repo placement:** core `packages/core/src/blocks/callout.ts` (new), tests with export fixtures (new).
- **Dependencies:** BLK-142, BLK-160, BLK-209, BLK-229, BLK-269.
- **Acceptance:**
  - [ ] Tone coherence tested (icon, background, border change together).
  - [ ] Export flavor fixtures pass.
- **Test plan:** unit fixtures; visual.
- **Sources:** admonition syntax per `obsidian-inventory-11-editing-syntax.md` (verified where the flavor table cites it); tones proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** icon sits inline-start; border on the inline-start edge.

### BLK-274 Synced block deep rules

- **Parent / sub-features:** BLK-061, BLK-152. Children: BLK-222 (copy default).
- **What it does:** one content, many places: the editing and indicator behavior.
- **Rules and edge cases:**
  1. Every instance renders the same content live (BLK-061 semantics); editing any instance edits the shared content (pinned), with the multi-paragraph paste confirm (BLK-219 rule 6) as the only friction (proposal).
  2. Each instance shows a "synced" indicator; clicking it lists all instance locations with jump links (proposal).
  3. Deleting an instance asks: this instance only, or all instances (proposal; the content survives as long as one instance exists).
  4. No instance may contain another instance of itself or of an ancestor (BLK-152 no-nesting rule, pinned; checked at drop and paste time).
  5. Permissions: editing an instance requires edit access to its own page; viewers of a page where an instance appears always see the current content, even without access to other instances' pages (proposal, coordinate PRM; the content is on this page by virtue of the instance, recorded as a decision to review).
- **Data:** synced content entity with instance references (per BLK-061).
- **API and events:** instance list endpoint (proposal).
- **UI:** indicator, instance list popover, delete choice.
- **Repo placement:** core `packages/core/src/blocks/synced.ts` (new), web (new), tests (new).
- **Dependencies:** BLK-061, BLK-152, BLK-219, BLK-222, PRM entries.
- **Acceptance:**
  - [ ] Instance list accuracy tested.
  - [ ] Nesting refusal at drop and paste tested.
  - [ ] Delete choices tested.
- **Test plan:** unit; UI.
- **Sources:** synced blocks exist per `notion-inventory-02-blocks.md` (verified as a concept); permission rule proposal flagged for PRM review.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the instance list mirrors.

### BLK-275 Synced block management

- **Parent / sub-features:** BLK-274. Children: none.
- **What it does:** finding and cleaning up synced content across the workspace.
- **Rules and edge cases:**
  1. A workspace-level "synced blocks" list (search surface, 04 lane coordinate) shows every synced content entity with its instance count and pages (proposal).
  2. Converting an instance to an independent copy ("unsync") is a block menu action with a confirm (proposal; inverse of BLK-222's paste-as-synced choice).
  3. An entity whose last instance is deleted is garbage-collected with the trash cycle (BLK-007 family, proposal).
  4. Usage count appears in the instance popover (BLK-274 rule 2) as "used in N pages" (proposal).
- **Data:** per BLK-061.
- **API and events:** list endpoint per BLK-274.
- **UI:** the management list; unsync action.
- **Repo placement:** as BLK-274.
- **Dependencies:** BLK-007, BLK-061, BLK-222, BLK-274, 04-lane search.
- **Acceptance:**
  - [ ] Unsync produces a deep copy (fixture diff test).
  - [ ] Garbage collection timing tested.
- **Test plan:** unit.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the list localizes and mirrors.

### BLK-276 Layout blocks on narrow screens

- **Parent / sub-features:** BLK-268, BLK-270, BLK-154, BLK-153. Children: BLK-115 (budget).
- **What it does:** responsive behavior: how layout blocks degrade on narrow viewports.
- **Rules and edge cases:**
  1. Columns stack vertically below 600 px content width, in reading order (BLK-269 rule 3 order, pinned here for stacking).
  2. The stacked order is display-only; the block structure is unchanged (proposal; widening restores columns).
  3. Tabs stay tabs at all widths; the tab bar scrolls horizontally when labels overflow (proposal).
  4. TOC stays as-is; its indent scale shrinks one step on narrow screens (proposal).
  5. Drag handles and column dividers are touch-unfriendly below 600 px: column editing happens through the block menu instead (proposal; the menu lists column actions).
- **Data:** none.
- **API and events:** none.
- **UI:** stacked layout, scrolling tab bar, menu-driven column editing.
- **Repo placement:** web rendering (new), visual tests at 3 widths (new).
- **Dependencies:** BLK-115, BLK-154, BLK-268, BLK-270, BLK-271.
- **Acceptance:**
  - [ ] Stack order test (visual, both directions).
  - [ ] Structure-unchanged assertion.
- **Test plan:** visual at 360, 600, 1200 px, LTR and RTL.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the visual matrix includes RTL at every width.

### BLK-277 Layout block export and print

- **Parent / sub-features:** BLK-268, BLK-270, BLK-271. Children: BLK-160, BLK-114.
- **What it does:** columns, tabs and TOCs in export and print.
- **Rules and edge cases:**
  1. Columns export to Markdown as their blocks in reading order (proposal; Markdown has no columns, honest degradation with an envelope carrying the structure).
  2. Tabs export as level-3 headings with the tab label, then the tab's blocks (proposal; readable everywhere).
  3. TOC exports as a nested list of links (Markdown links to heading slugs per BLK-231 rule 4, with the rename caveat in the export report).
  4. Print: columns print side by side when they fit, else stacked (BLK-114 stylesheet, proposal); tabs print all tabs expanded with their labels as headings (proposal; print shows everything).
  5. Print of a TOC prints the generated list (it is content at that point, proposal).
- **Data:** none new.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** exporter cases (BLK-160 module), print stylesheet (BLK-114); fixtures (new).
- **Dependencies:** BLK-114, BLK-160, BLK-231, BLK-268, BLK-270, BLK-271.
- **Acceptance:**
  - [ ] Export fixtures for all three blocks.
  - [ ] Print rendering checked visually at both widths.
- **Test plan:** fixtures; visual print.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** print and export keep direction metadata per block (BLK-160 envelope).
