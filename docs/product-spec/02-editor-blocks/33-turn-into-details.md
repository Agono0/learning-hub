# 02.33 Turn-into and block conversion details (full template entries)

Header: repo checked at commit 0599f25. Template: `../00-entry-template.md`. Research: `../research/appflowy-inventory-01-editor-blocks.md` (turn-into keeps text, verified concept), `../research/notion-inventory-02-blocks.md` (turn-into concepts, ideas).

These entries expand BLK-035 (turn into and block conversion, short entry, P1). Pinned from BLK-035: a registry conversion table of `convert(block) => Block[]` functions; defaults keep text, drop incompatible props, keep id; `_prev` holds old props for one undo step; children flatten to siblings when the target cannot hold them. List-specific conversions are pinned in BLK-229; utility-block pairs in BLK-423; typing-trigger conversions in BLK-035.3 and the input-rule files.

### BLK-438 The conversion table and registry

- **Parent / sub-features:** BLK-035, BLK-035.1. Children: BLK-003 (registry pinned).
- **What it does:** the conversion table: one function per type pair, registered like block types.
- **Rules and edge cases:**
  1. The table lives in the block registry: each entry is `{ from, to, convert }` where `convert` returns one or more blocks (BLK-035 data model, verified from the lane file; multiple returns cover child-flattening).
  2. Missing entries mean the menu hides the pair (proposal; no generic fallback converter, silent prop loss is how data dies).
  3. Every registered pair carries a test fixture: input block, expected output blocks (proposal; the table is conformance-tested whole, the DBS-447 rule 4 pattern).
  4. Plugin block types register their own conversions at registration (proposal; the registry owns the extension point per BLK-003).
  5. The table is versioned with the props versions it converts between: a conversion written for v1 props declares so (proposal; BLK-005's migration machinery runs first when versions differ, then conversion).
- **Data:** the table (code).
- **API and events:** none.
- **UI:** none directly.
- **Repo placement:** `packages/core/src/blocks/conversions.ts` (new), fixtures (new).
- **Dependencies:** BLK-003, BLK-005, BLK-035, BLK-229, BLK-423.
- **Acceptance:**
  - [ ] Whole-table conformance test.
  - [ ] No-fallback test (unregistered pairs refuse).
  - [ ] Version-declaration test.
- **Test plan:** unit; fixtures.
- **Sources:** conversion table per BLK-035 (verified from the lane file); rules proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** none.

### BLK-439 Content preservation rules

- **Parent / sub-features:** BLK-438. Children: BLK-020 (runs pinned).
- **What it does:** what survives a conversion.
- **Rules and edge cases:**
  1. Text and marks survive into any text-holding target (BLK-035 summary, pinned; runs carry over unchanged per BLK-020).
  2. Incompatible props drop into `_prev` for one undo step (BLK-035 acceptance, pinned; `_prev` is transient, never persisted to disk, proposal).
  3. Children follow the target's nesting capability: kept when the target holds children, flattened to siblings after the block when not (BLK-035 acceptance, pinned; order preserved).
  4. Block identity: the id keeps through conversion (BLK-035 defaults, pinned); mentions and comments anchored to the block survive (proposal; the BLK-208 anchor family depends on id stability).
  5. Property values with no target counterpart but semantic neighbors map when the table says so (proposal, example: to-do checked maps to a struck-through text run only when the user picks "as text", never silently).
- **Data:** `_prev` (transient).
- **API and events:** none.
- **UI:** none.
- **Repo placement:** core (new), tests (new).
- **Dependencies:** BLK-020, BLK-035, BLK-208, BLK-438.
- **Acceptance:**
  - [ ] Run-preservation test per pair class.
  - [ ] Child-flattening order test.
  - [ ] Anchor-survival test.
- **Test plan:** unit.
- **Sources:** preservation rules per BLK-035 acceptance (verified from the lane file); rules proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** RTL runs survive conversion unchanged (tested).

### BLK-440 Lossy conversion prompts

- **Parent / sub-features:** BLK-439. Children: none.
- **What it does:** conversions that lose data ask first.
- **Rules and edge cases:**
  1. The prompt triggers when the conversion drops content the user can see: children flattening, media props, checked states (BLK-035 summary's "ask first or flatten", pinned; the ask-or-flatten choice is per pair in the table).
  2. The prompt names exactly what changes: "3 child blocks will move below this block" (proposal; counts, not vague warnings).
  3. The prompt offers cancel always, and its confirm is one undoable action (BLK-039 family, pinned).
  4. Multi-block conversions (BLK-441) summarize losses across the selection ("2 of 5 blocks have children that will move") (proposal; per-block prompts in bulk are a dialog farm).
  5. Keyboard-triggered conversions (the BLK-035.3 typing shortcuts) never prompt: their losses are trivial (the typed marker) and undo restores the text (pinned from BLK-035.3).
- **Data:** none.
- **API and events:** none.
- **UI:** the prompt.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** BLK-035, BLK-039, BLK-438, BLK-439, BLK-441.
- **Acceptance:**
  - [ ] Named-loss prompt test.
  - [ ] Bulk summary test.
  - [ ] No-prompt typing path test.
- **Test plan:** UI tests.
- **Sources:** prompt behavior per BLK-035 summary (verified from the lane file); rules proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the prompt localizes and mirrors.

### BLK-441 Multi-block turn-into

- **Parent / sub-features:** BLK-034 (selection pinned). Children: BLK-438.
- **What it does:** converting a selection of blocks at once.
- **Rules and edge cases:**
  1. The menu offers targets valid for every selected block: the intersection of the selected types' conversion entries (proposal; no per-type mixed conversions in one action).
  2. Each block converts by its own table entry in tree order (proposal; results land in place, order preserved).
  3. The whole operation is one undo step (BLK-039 family, pinned; 50 blocks convert and unconvert together).
  4. Blocks whose conversion prompts losses are summarized per BLK-440 rule 4 (pinned).
  5. Selections containing non-convertible blocks (placeholders per BLK-422, embeds without entries) exclude them from the target list computation and say so ("3 of 5 blocks can convert") (proposal; honesty about partial applicability).
- **Data:** none.
- **API and events:** none.
- **UI:** the filtered target list.
- **Repo placement:** editor operations (new), tests (new).
- **Dependencies:** BLK-034, BLK-035, BLK-039, BLK-422, BLK-438, BLK-440.
- **Acceptance:**
  - [ ] Intersection filtering test.
  - [ ] One-undo-step test.
  - [ ] Partial-applicability message test.
- **Test plan:** unit; UI.
- **Sources:** proposal extending BLK-035.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the menu localizes.

### BLK-442 Turn-into entry points and menu behavior

- **Parent / sub-features:** BLK-035, BLK-035.2. Children: BLK-211 (selection toolbar), BLK-240 (block menu).
- **What it does:** where turn-into lives and how the menu behaves.
- **Rules and edge cases:**
  1. Entry points: the block handle menu and the selection toolbar (BLK-035.2, verified from the lane file); the keyboard path is the slash-free search inside the menu (proposal; typing "hea" filters to heading targets).
  2. The target list groups by family: text, lists, media, layout, learning (proposal; the BLK-237 slash-menu group order, reused for consistency).
  3. The current type shows checked and disabled (proposal; converting to self is a no-op that teaches nothing).
  4. Targets with prompts show a small warning glyph (proposal; loss visibility before the click, per BLK-440).
  5. The menu closes and focus lands on the converted block with its text caret preserved at the same offset (proposal; conversion mid-typing costs no cursor).
- **Data:** none.
- **API and events:** none.
- **UI:** the submenu.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** BLK-035, BLK-211, BLK-237, BLK-240, BLK-440.
- **Acceptance:**
  - [ ] Filter-as-you-type test.
  - [ ] Caret-offset preservation test.
  - [ ] Warning glyph test.
- **Test plan:** UI tests.
- **Sources:** entry points per BLK-035.2 (verified from the lane file); rules proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the menu mirrors; filter matches localized type names.

### BLK-443 Conversions involving media and embed blocks

- **Parent / sub-features:** BLK-438. Children: BLK-258 (image family), BLK-267 (embed family).
- **What it does:** the media side of the conversion table.
- **Rules and edge cases:**
  1. Image to file-attachment and back: allowed, the asset id carries (proposal; same payload, different presentation).
  2. Video and audio to file-attachment: allowed one way (proposal; the attachment loses the player, `_prev` keeps it for the undo step).
  3. Embed to bookmark: allowed when the embed is a URL-type embed, carrying the URL (proposal; the BLK-348 family relation).
  4. Media to text types: refused and hidden (proposal; an image does not become a paragraph, the table has no entry, BLK-438 rule 2).
  5. Gallery conversions: a single-image gallery converts to an image block; a multi-image gallery hides image targets (proposal; no silent image dropping).
- **Data:** none.
- **API and events:** none.
- **UI:** the offered targets.
- **Repo placement:** core table entries (new), tests (new).
- **Dependencies:** BLK-258, BLK-267, BLK-348, BLK-438, BLK-439.
- **Acceptance:**
  - [ ] Asset-carrying test.
  - [ ] Refusal-hiding test.
  - [ ] Gallery rule test.
- **Test plan:** unit.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** none.

### BLK-444 Turn-into undo semantics

- **Parent / sub-features:** BLK-244 (undo details, pinned). Children: BLK-439.
- **What it does:** undoing a conversion restores everything.
- **Rules and edge cases:**
  1. Undo restores the original type, props (from `_prev`), children position and caret (proposal; the conversion's full inverse, one step per BLK-039's family).
  2. `_prev` lives exactly one undo step (BLK-035 acceptance, pinned); a second conversion overwrites it (proposal; no unbounded prop archaeology).
  3. Undo of a child-flattening conversion re-nests the children (proposal; the flatten records original child ids in the undo record, not in `_prev`).
  4. Redo re-applies the conversion deterministically: same outputs, same flattened order (proposal; redo is a replay, not a re-derivation).
  5. Conversion undo composes with surrounding edits in standard stack order (BLK-244's rules, pinned; no special-casing).
- **Data:** the undo record.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** editor history (new), tests (new).
- **Dependencies:** BLK-039, BLK-244, BLK-438, BLK-439.
- **Acceptance:**
  - [ ] Full-restore test including re-nesting.
  - [ ] One-step `_prev` lifetime test.
  - [ ] Deterministic redo test.
- **Test plan:** unit.
- **Sources:** undo window per BLK-035 acceptance (verified from the lane file); rules proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** none.

### BLK-445 Turn-into and Markdown round-trips

- **Parent / sub-features:** BLK-160 (contract pinned). Children: BLK-438.
- **What it does:** conversions survive export and re-import.
- **Rules and edge cases:**
  1. A converted block exports per its new type's mapping (proposal; export sees types, not history).
  2. The BLK-035.3 typing shortcuts and the importer's constructs agree: typing `# ` and importing a line starting `# ` produce the same heading block (proposal; one language, two doors, conformance-tested against the BLK-161 family mappings).
  3. `_prev` never exports (proposal; transient by BLK-439 rule 2, export carries current state only).
  4. A conversion immediately before export needs no settling: export reads the committed state (proposal; the BLK-372 family save-point discipline).
  5. Round-trip test: for every text-holding pair, convert, export, re-import yields a block equal to converting the re-imported original (proposal; conversion and import commute where both are defined).
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** core (new), tests (new).
- **Dependencies:** BLK-035, BLK-160, BLK-161, BLK-372, BLK-438.
- **Acceptance:**
  - [ ] Shortcut-importer agreement test.
  - [ ] Commutation test per pair.
- **Test plan:** golden-file; unit.
- **Sources:** proposal extending BLK-160.
- **Baseline:** [ ] new.
- **Arabic and RTL:** round-trips preserve RTL runs.

### BLK-446 Turn-into on mobile and touch

- **Parent / sub-features:** BLK-322 (mobile families pinned). Children: BLK-442.
- **What it does:** conversion on touch devices.
- **Rules and edge cases:**
  1. The mobile context menu carries turn-into as a submenu with the same grouping (proposal; BLK-344's menu, extended).
  2. The typing shortcuts (BLK-035.3) work on software keyboards (proposal; no hardware assumption, the BLK-425 family posture).
  3. Loss prompts present as bottom sheets with the same named-loss text (proposal; the BLK-322 sheet family).
  4. Multi-block turn-into follows the mobile selection model (BLK-343's family, pinned): select blocks, open the toolbar, turn into.
  5. Caret preservation (BLK-442 rule 5) applies with the keyboard staying open when the target is text-holding (proposal; converting paragraph to heading mid-thought costs no keyboard dismissal).
- **Data:** none.
- **API and events:** none.
- **UI:** the submenu, the sheet.
- **Repo placement:** web mobile (new), tests (new).
- **Dependencies:** BLK-035, BLK-322, BLK-343, BLK-344, BLK-425, BLK-442.
- **Acceptance:**
  - [ ] Submenu flow test.
  - [ ] Keyboard-persistence test.
  - [ ] Sheet prompt test.
- **Test plan:** UI tests.
- **Sources:** proposal extending BLK-322.
- **Baseline:** [ ] new.
- **Arabic and RTL:** menus mirror.

### BLK-447 Turn-into accessibility

- **Parent / sub-features:** BLK-107. Children: BLK-442.
- **What it does:** conversion for keyboard and reader users.
- **Rules and edge cases:**
  1. The turn-into submenu is fully keyboard operable: open, filter, choose, all without pointer (proposal; BLK-442's filter is the keyboard fast path).
  2. Conversion announces: "converted to heading 2" (proposal; BLK-358 catalog row; loss prompts announce their full text).
  3. The converted block's focus and announcement land before any subsequent render churn (proposal; focus-first per the BLK-243 family).
  4. Loss prompts meet the dialog rules: labeled, focus-trapped, Escape cancels (proposal; BLK-365's dialog family).
  5. The axe pass (BLK-367) includes turn-into flows (proposal).
- **Data:** none.
- **API and events:** none.
- **UI:** announcements, dialog behavior.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** BLK-107, BLK-243, BLK-358, BLK-365, BLK-367, BLK-442.
- **Acceptance:**
  - [ ] Keyboard-only conversion test.
  - [ ] Announcement test.
  - [ ] Dialog rules test.
- **Test plan:** UI tests; axe.
- **Sources:** proposal implementing BLK-107.
- **Baseline:** [ ] new.
- **Arabic and RTL:** announcements localize; type names announce localized.
