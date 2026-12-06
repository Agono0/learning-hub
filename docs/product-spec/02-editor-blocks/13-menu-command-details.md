# 02.13 Menu and command surface details (full template entries)

**Status:** reachable - `packages/core/src/blocks/move.ts` exists and the import graph reaches it; `packages/core/tests/designer-block-move.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/obsidian-inventory-16-commands-hotkeys.md` (command and hotkey requirements, verified where cited), `../research/notion-inventory-02-blocks.md` (menu behaviors as concepts), `../research/appflowy-inventory-01-editor-blocks.md` (slash menu and context menu, verified where cited).

These entries deepen BLK-032 (slash menu), BLK-033 (block handle and menu), BLK-037 (context menu), BLK-038 (find and replace) and BLK-039 (undo and redo).

### BLK-235 Slash menu trigger and dismissal rules

- **Parent / sub-features:** BLK-032, BLK-032.1. Children: none.
- **What it does:** exactly when the slash menu opens, what it captures, and how it closes.
- **Rules and edge cases:**
  1. Opens on `/` at the start of an empty block or after a space (BLK-032.1, pinned); inside a word (`a/b`) it does not open.
  2. Never opens inside code blocks, code spans, equation source, or the title property (BLK-210 rule 2 family, pinned pattern).
  3. The query is the text after `/` up to the caret; it updates live and the menu closes when the query contains a space unless a group prefix matches (`/color red` keeps parsing per BLK-238, proposal).
  4. Escape closes and keeps the typed text (BLK-032 UX, pinned); clicking away closes and keeps the text; Enter on a highlighted item applies it and consumes the query text.
  5. Backspace through the `/` removes the trigger and closes (proposal).
  6. The menu repositions to stay in the viewport and never covers the caret line (BLK-032 acceptance, pinned).
- **Data:** none.
- **API and events:** none.
- **UI:** menu popover per BLK-032.
- **Repo placement:** web `apps/web/src/components/editor/SlashMenu.tsx` (new), trigger logic in core `packages/core/src/blocks/slash.ts` (new), tests (new).
- **Dependencies:** BLK-003, BLK-030, BLK-032, BLK-210.
- **Acceptance:**
  - [ ] Every trigger and dismissal case tested, including the inside-word negative.
  - [ ] Viewport repositioning tested (visual).
- **Test plan:** unit; UI.
- **Sources:** trigger rules per BLK-032.1 (short entry, authority LANES and parent); details proposal.
- **Baseline:** [~] Partly built. `packages/core/src/blocks/slash.ts` decides the trigger (line start, after a space, not inside words, URLs or fences) and `packages/core/tests/blocks-slash.test.ts` covers it, including Arabic text; menu placement is tested in `apps/web/tests/editor-menu-viewport.test.ts`. Not built: a `SlashMenu` component. Checked at commit 02520e00.
- **Arabic and RTL:** the menu mirrors; `/` works on Arabic keyboard layouts (physical-key rule per `obsidian-inventory-16-commands-hotkeys.md`, verified requirement).

### BLK-236 Slash menu ranking and keywords

- **Parent / sub-features:** BLK-032, BLK-032.2. Children: none.
- **What it does:** fuzzy matching over labels and keyword lists, with recents floating up.
- **Rules and edge cases:**
  1. Each block type declares keywords in English and Arabic in its registry entry (BLK-003; the Arabic keyword requirement is pinned by BLK-032 acceptance).
  2. Ranking: exact label prefix, then keyword prefix, then fuzzy substring, then recency as a tiebreaker; the "recents float to top" applies within the same match tier, not across tiers (proposal; BLK-032 says recents float, this pins how far).
  3. Matching folds case and diacritics (DBS-100 folding rules reused; Arabic words match with or without tashkeel).
  4. An empty query shows groups in registry order with recents first (BLK-032 UX).
  5. Keyword lists are data with a test: every registry entry has at least one Arabic keyword (proposal; the test keeps translations complete).
- **Data:** keywords on registry entries.
- **API and events:** none.
- **UI:** ranked list rendering.
- **Repo placement:** core ranking `packages/core/src/blocks/slash-rank.ts` (new), tests `packages/core/tests/slash-rank.test.ts` (new).
- **Dependencies:** BLK-003, BLK-032, DBS-100.
- **Acceptance:**
  - [ ] `/div` shows Divider first (BLK-032 acceptance, pinned test).
  - [ ] Arabic keyword for "table" finds the table block (BLK-032 acceptance, pinned test).
  - [ ] Tier-over-recency rule tested.
- **Test plan:** unit with ranking fixtures.
- **Sources:** fuzzy match and Arabic keywords per BLK-032 (short entry, authority LANES and parent); ranking order proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the Arabic-keyword coverage test is the core of this entry.

### BLK-237 Slash menu groups and plugin blocks

- **Parent / sub-features:** BLK-032, BLK-032.3. Children: BLK-080 to BLK-083 (learning blocks).
- **What it does:** the menu's grouping: Basic, Media, Learning, Layout, Advanced, Embeds, plus plugin groups.
- **Rules and edge cases:**
  1. The six core groups are pinned (BLK-032); a block type declares exactly one group in its registry entry (proposal; no dual listing).
  2. The Learning group holds the BLK-080 to BLK-083 blocks (flashcards, quizzes, BLK-155, BLK-156) and appears only when the page's workspace has learning features enabled (proposal; religious and learning features are opt-in per LANES).
  3. A plugin-registered block appears under its declared group (BLK-032 acceptance, pinned); a plugin can declare a new group which sorts after the core six (proposal).
  4. Groups with no matching items hide during filtering (proposal).
  5. Group headers are not selectable (keyboard skips them, proposal).
- **Data:** group id on registry entries.
- **API and events:** none.
- **UI:** group headers, hidden-empty behavior.
- **Repo placement:** as BLK-236.
- **Dependencies:** BLK-003, BLK-032, BLK-155, BLK-156, plugin registry (09 lane, `unknown`).
- **Acceptance:**
  - [ ] Plugin block in declared group tested (BLK-032 acceptance).
  - [ ] Learning group gating tested.
- **Test plan:** unit; UI.
- **Sources:** groups per BLK-032 (short entry, authority LANES and parent); plugin group ordering proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** group names localize.

### BLK-238 Slash menu color commands

- **Parent / sub-features:** BLK-032, BLK-032.5, BLK-209. Children: none.
- **What it does:** text and background color commands inside the slash menu.
- **Rules and edge cases:**
  1. `/color` and per-color keywords (`/red`, and Arabic color names) apply to the current block's text or the active selection when one exists (proposal; selection wins over block).
  2. Colors are the BLK-209 palette keys (same set, one source).
  3. Block background colors use the same tints as callouts (BLK-142 rule 6 pattern); text colors use the text palette (BLK-209).
  4. Applying a color command with an empty query shows the palette inline in the menu (proposal; no separate dialog).
- **Data:** palette keys per BLK-209.
- **API and events:** none.
- **UI:** inline palette row in the menu.
- **Repo placement:** as BLK-235; palette from BLK-209's core module.
- **Dependencies:** BLK-032, BLK-142, BLK-209.
- **Acceptance:**
  - [ ] Selection-over-block rule tested.
  - [ ] Arabic color keyword tested.
- **Test plan:** unit; UI.
- **Sources:** color commands per BLK-032.5 (short entry, authority LANES and parent) and `appflowy-inventory-01-editor-blocks.md` (color options in slash menu, verified as a concept); details proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** Arabic color names required by the BLK-236 keyword test.

### BLK-239 Slash menu on touch

- **Parent / sub-features:** BLK-032, BLK-032.4. Children: none.
- **What it does:** the touch version: a `+` button in the margin opens the same list as a bottom sheet.
- **Rules and edge cases:**
  1. The bottom sheet shows the same registry, groups and ranking as desktop (one data source, proposal).
  2. Touch targets are at least 44 px (BLK-032.4, pinned).
  3. The sheet supports drag-to-dismiss and closes on selection; the typed-query path still works when the hardware or software keyboard shows (proposal).
  4. `@` on touch opens the mention picker (BLK-202) from the same `+` sheet's top row (proposal; one insertion surface on touch).
- **Data:** none.
- **API and events:** none.
- **UI:** bottom sheet component.
- **Repo placement:** web `apps/web/src/components/editor/InsertSheet.tsx` (new), tests (new).
- **Dependencies:** BLK-032, BLK-202, BLK-235.
- **Acceptance:**
  - [ ] Target size audit on the sheet.
  - [ ] Same-data-source test (registry change appears in both).
- **Test plan:** UI; visual on a small viewport.
- **Sources:** `+` and `@` menus on mobile per BLK-032 (short entry citing AppFlowy, verified as a concept); details proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the sheet mirrors; drag direction follows the platform.

### BLK-240 Block menu action details

- **Parent / sub-features:** BLK-033, BLK-033.2. Children: BLK-245 (move to page).
- **What it does:** each action in the grip menu, with its exact behavior: turn into, duplicate, delete, color, copy link, comment, move to page.
- **Rules and edge cases:**
  1. Turn into opens the BLK-036 submenu with the conversion matrix (BLK-229) applied.
  2. Duplicate inserts the copy immediately after, selects it, and is one undo step (proposal).
  3. Delete removes the block with its subtree and is one undo step; deleting a block with children shows the child count in the undo toast (proposal).
  4. Color opens the BLK-209 palette for the block's text or background.
  5. Copy link writes the BLK-002.3 permalink; the toast confirms with the block type name (proposal).
  6. Comment anchors a thread to the block (BLK-208; hidden when comments are disabled, BLK-211 rule 5 pattern).
  7. Move to page runs BLK-245.
  8. Every action lists its keyboard equivalent in the menu (BLK-103 cross-reference; BLK-211 rule 4 pattern).
- **Data:** none new.
- **API and events:** none.
- **UI:** the grip menu.
- **Repo placement:** web `apps/web/src/components/editor/BlockMenu.tsx` (new), tests (new).
- **Dependencies:** BLK-002, BLK-033, BLK-036, BLK-103, BLK-208, BLK-209, BLK-229, BLK-245.
- **Acceptance:**
  - [ ] Each action's behavior tested including undo granularity.
  - [ ] Keyboard equivalents listed and working (completeness test).
- **Test plan:** UI tests.
- **Sources:** menu actions per BLK-033.2 (short entry, authority LANES and parent); per-action details proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the menu mirrors; toasts localize.

### BLK-241 Drag and drop details

- **Parent / sub-features:** BLK-033, BLK-033.3, BLK-102. Children: none.
- **What it does:** dragging blocks with the grip: indicator semantics, nesting, columns, auto-scroll.
- **Rules and edge cases:**
  1. The drop indicator shows nesting level by horizontal position (BLK-033.3.1, pinned): child depth indents one step from the sibling line.
  2. Dropping into or out of a column block (BLK-033.3.2, pinned) follows BLK-154's column rules; dropping between two columns creates no new column (proposal).
  3. Auto-scroll at the viewport edge starts within 24 px of the edge and accelerates with proximity (BLK-033.3 names auto-scroll; parameters proposal).
  4. Dragging multiple selected blocks moves them as a group preserving relative order (BLK-034 summary, pinned).
  5. Dropping on a toggle's disclosure area drops inside it (opening it per BLK-227 rule 3); dropping on its text line drops as sibling (proposal).
  6. In RTL the indicator animates from the correct side and depth indents flip (BLK-033 acceptance, pinned).
- **Data:** none.
- **API and events:** none.
- **UI:** indicator, auto-scroll, RTL variants.
- **Repo placement:** web drag layer with `@dnd-kit/core` (verified dependency anchor per BLK-033), tests (new).
- **Dependencies:** BLK-033, BLK-034, BLK-102, BLK-154, BLK-227.
- **Acceptance:**
  - [ ] Indicator depth mapping tested (visual).
  - [ ] RTL acceptance cases tested (BLK-033).
  - [ ] Multi-block group drag tested.
- **Test plan:** UI; visual both directions.
- **Sources:** drag behaviors per BLK-033 (short entry, authority LANES and parent); parameters proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the RTL cases are acceptance-level, not cosmetic.

### BLK-242 Context menu details

- **Parent / sub-features:** BLK-037. Children: BLK-109 (spellcheck pass-through).
- **What it does:** the right-click menu per target type, keeping the native menu reachable.
- **Rules and edge cases:**
  1. Target detection order: text selection, block under pointer, image or attachment, link (each has its menu set; the matrix is data with a conformance test, proposal).
  2. The native menu is replaced only inside the editor and only with a target (BLK-037 acceptance, pinned); "More" opens the native menu where the browser allows (BLK-037.2, pinned).
  3. Spellcheck suggestions stay reachable through the native pass-through (BLK-037 acceptance, pinned).
  4. Ask AI appears only when AI features are enabled (09 lane setting, opt-in per LANES; `unknown` setting location until that lane lands).
  5. Long-press on touch opens the same menu (BLK-037 summary, pinned) with 44 px targets (BLK-239 rule 2 pattern).
- **Data:** target-to-menu matrix as data.
- **API and events:** none.
- **UI:** context menu, native pass-through entry.
- **Repo placement:** web `apps/web/src/components/editor/ContextMenu.tsx` (new), tests (new).
- **Dependencies:** BLK-037, BLK-109, BLK-211, 09-lane AI entries.
- **Acceptance:**
  - [ ] Target matrix conformance test.
  - [ ] Native pass-through tested where the browser allows.
- **Test plan:** UI tests.
- **Sources:** menu contents per BLK-037 (short entry citing AppFlowy, verified as a concept); matrix proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the menu mirrors; long-press is direction-neutral.

### BLK-243 Find and replace details

- **Parent / sub-features:** BLK-038. Children: none.
- **What it does:** tree-wide find and replace with Arabic-correct matching.
- **Rules and edge cases:**
  1. Search runs over the block tree via `toPlainText` (BLK-003), not the DOM, so windowed-out blocks match (BLK-038 summary, pinned; count on 5,000-block pages is an acceptance case).
  2. Options: match case, whole word, regex (BLK-038, pinned); plus "match diacritics" for Arabic, off by default (BLK-038 acceptance, pinned).
  3. Regex mode has a timeout guard (BLK-038.4, pinned): a pattern exceeding 100 ms is aborted with an inline error, never a freeze (proposal value).
  4. Replace one replaces the current match and moves to the next; replace all is one undoable transaction (BLK-038 acceptance, pinned).
  5. Replace in code blocks and equation sources is included by default with an option to exclude (proposal).
  6. Matches in closed toggles expand them when navigated to (BLK-227 rule 6, pinned pattern).
  7. Replace preserves marks outside the matched range; a match spanning runs replaces into the first run's marks (proposal; mark-perfect replace is v2).
- **Data:** none.
- **API and events:** none.
- **UI:** find bar with count, arrows, options; regex error inline (BLK-038 acceptance, pinned).
- **Repo placement:** core search `packages/core/src/blocks/find.ts` (new), web find bar (new), tests `packages/core/tests/find.test.ts` (new) including a 5,000-block fixture.
- **Dependencies:** BLK-003, BLK-008, BLK-038, BLK-227, DBS-100.
- **Acceptance:**
  - [ ] All BLK-038 acceptance cases tested (count, one-undo, diacritics, regex error).
  - [ ] Regex timeout tested with a catastrophic pattern fixture.
- **Test plan:** unit; UI; the 5,000-block performance fixture.
- **Sources:** find behaviors per BLK-038 (short entry citing Obsidian and AppFlowy, verified as concepts); replace-mark rule proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** diacritics folding is the pinned acceptance case; offsets are logical (BLK-108).

### BLK-244 Undo and redo details

- **Parent / sub-features:** BLK-039. Children: BLK-039.1 to BLK-039.3.
- **What it does:** the per-page, per-device history with auto-format reversal.
- **Rules and edge cases:**
  1. History is per page per device, capped at 200 steps (BLK-039.2, pinned); switching pages and back keeps it, reload clears it and the help text says so (BLK-039 acceptance, pinned).
  2. Typing coalesces into one step per word boundary or 1-second pause, whichever comes first (proposal; per-keystroke undo is unusable, per-paragraph is too coarse).
  3. Auto-format conversions push a reversal marker (BLK-039.1): the first undo restores the typed text, the second undoes the typing (BLK-039 acceptance, pinned).
  4. Remote changes never enter the local undo stack (BLK-039.3, pinned); undo after a remote change applies to local history only.
  5. Structural operations (paste, drag move, replace all, bulk conversion) are one step each (pinned across BLK-039, BLK-240, BLK-243).
  6. Redo is cleared by any new local edit, not by remote changes (proposal).
- **Data:** in-memory history store per page.
- **API and events:** none.
- **UI:** help text about reload clearing; undo toasts for structural ops where useful.
- **Repo placement:** core history `packages/core/src/blocks/history.ts` (new), tests `packages/core/tests/history.test.ts` (new).
- **Dependencies:** BLK-030, BLK-039, BLK-240, BLK-243, 09-lane collab entries.
- **Acceptance:**
  - [ ] All BLK-039 acceptance cases tested.
  - [ ] Coalescing rules tested with a fake clock.
  - [ ] Remote-change isolation tested with a fake event stream.
- **Test plan:** unit with fake clock and event stream.
- **Sources:** undo rules per BLK-039 (short entry citing AppFlowy, verified as a concept); coalescing parameters proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** coalescing treats Arabic word boundaries by the same whitespace rule; composition (IME) never splits mid-composition (BLK-104).

### BLK-245 Move block to page flow

- **Parent / sub-features:** BLK-033.2. Children: BLK-240 rule 7.
- **What it does:** moves a block with its subtree to another page.
- **Rules and edge cases:**
  1. The picker lists recent pages and search results (DBS-260 picker pattern reused); creating a new page from the picker is allowed (proposal).
  2. The block moves with its subtree and new ids are not assigned (the blocks keep identity, unlike copy, BLK-222; proposal decision recorded).
  3. Links to the moved block keep working (id-based, BLK-002); the source page keeps no placeholder unless the user checks "leave a link behind" (proposal, default off).
  4. Moving to a page the user can edit but whose audience includes people who cannot see the source shows a warning naming the audience change (proposal, coordinate PRM; moving content can widen its audience).
  5. Moving blocks out of a synced block or into one is refused with a reason (BLK-061 semantics; the shared copy would change everywhere).
- **Data:** none new.
- **API and events:** move is a document operation on both pages (events per the sync lane).
- **UI:** page picker, audience warning, leave-link checkbox.
- **Repo placement:** core move op `packages/core/src/blocks/move.ts` (new), web picker (new), tests (new).
- **Dependencies:** BLK-002, BLK-033, BLK-061, BLK-222, DBS-260, PRM entries.
- **Acceptance:**
  - [ ] Identity-keeping move tested (links survive).
  - [ ] Audience warning tested.
  - [ ] Synced-block refusal tested.
- **Test plan:** unit; UI.
- **Sources:** move-to-page per BLK-033.2 (short entry, authority LANES and parent); flow details proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** picker and warnings localize and mirror.
