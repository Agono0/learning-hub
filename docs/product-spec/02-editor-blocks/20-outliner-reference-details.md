# 02.20 Outliner and block reference details (full template entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/logseq-inventory-01-outliner-block-references.md` (outliner and block reference concepts, ideas per its license notes, verified where cited), `../research/obsidian-inventory-07-bases.md` (not used here), `../research/notion-inventory-02-blocks.md` (block concepts).

These entries cover outliner mechanics (zoom, folding) and block-level referencing (backlinks, embeds, sharing). The block id and permalink model is BLK-002; mention pickers are BLK-202 to BLK-205.

### BLK-308 Outliner indent and outdent semantics

- **Parent / sub-features:** BLK-001 (tree), BLK-224 (list indent). Children: BLK-230.
- **What it does:** indenting any block, not only list items, nests it; the rules that keep the tree sane.
- **Rules and edge cases:**
  1. Indent nests the block under the previous sibling when that sibling can parent it (per the registry's parenting rules, BLK-003); otherwise the keystroke does nothing (proposal).
  2. Outdent moves the block after its parent (proposal; the classic outliner rule).
  3. Non-list blocks can nest (a paragraph under a paragraph) but render with an indent guide instead of a marker (proposal; Logseq's everything-is-a-bullet is not adopted, decision recorded).
  4. Depth cap per BLK-224 rule 2 (8) applies to all nesting (proposal).
  5. Drag-based nesting shows the same depth indicator as BLK-241 (pinned pattern).
- **Data:** tree structure per BLK-001.
- **API and events:** none.
- **UI:** indent guides.
- **Repo placement:** core in `packages/core/src/blocks/tree-ops.ts` (new), tests (new).
- **Dependencies:** BLK-001, BLK-003, BLK-224, BLK-230, BLK-241.
- **Acceptance:**
  - [ ] Indent refusal by parenting rules tested per type.
  - [ ] Outdent positioning tested.
- **Test plan:** unit.
- **Sources:** outliner nesting per `logseq-inventory-01-outliner-block-references.md` (concept, ideas); adoption decisions proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** indent guides sit inline-start and mirror.

### BLK-309 Zoom into a block

- **Parent / sub-features:** BLK-308. Children: BLK-293 (breadcrumb).
- **What it does:** focusing the editor on one block's subtree as if it were the page.
- **Rules and edge cases:**
  1. "Zoom in" (block menu, `Ctrl+.` proposal) replaces the editor view with the block as root: its text becomes the title-equivalent header (not the page title, proposal).
  2. The breadcrumb gains the zoomed block's chain below the page's chain (BLK-293 pattern); clicking any level zooms back out (proposal).
  3. Editing while zoomed edits the real document (no copy, proposal); undo history is shared with the unzoomed page (BLK-244).
  4. Zoom state is per session and clears on navigation (proposal).
  5. URL: zooming adds the block anchor (BLK-002.3) to the URL so a reload restores the zoom (proposal).
- **Data:** none.
- **API and events:** none.
- **UI:** zoom header, breadcrumb extension.
- **Repo placement:** web editor shell (new), tests (new).
- **Dependencies:** BLK-002, BLK-244, BLK-293, BLK-308.
- **Acceptance:**
  - [ ] Zoom-edit-undo coherence tested.
  - [ ] Reload-restores-zoom tested.
- **Test plan:** UI.
- **Sources:** zoom per `logseq-inventory-01-outliner-block-references.md` (concept, ideas); rules proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the zoom header follows the block's direction.

### BLK-310 Block backlinks and reference counters

- **Parent / sub-features:** BLK-002, BLK-203. Children: 04-lane backlinks panel (page level).
- **What it does:** a block knows what references it: the counter chip and the list.
- **Rules and edge cases:**
  1. A block referenced by mentions, embeds or permalinks shows a counter chip on hover (proposal); the chip opens the list of referencing blocks with context snippets (one line around the reference, `toPlainText`, proposal).
  2. The list updates live as references are added or removed (BLK-281 events, proposal).
  3. References from pages the viewer cannot read count in the number but show no snippet ("in a page you cannot access", proposal, coordinate PRM; the count-versus-content split is the honest minimum leak, decision recorded for PRM review).
  4. Clicking a reference jumps with the BLK-002.3 highlight.
- **Data:** reference index (04 lane or core, `unknown` owner; this entry consumes it).
- **API and events:** reference list query (proposal).
- **UI:** counter chip, reference list popover.
- **Repo placement:** web (new), core query (new), tests (new).
- **Dependencies:** BLK-002, BLK-003, BLK-203, BLK-281, PRM entries, 04-lane backlinks.
- **Acceptance:**
  - [ ] Counter accuracy and live update tested.
  - [ ] Unreadable-reference presentation tested.
- **Test plan:** unit; UI.
- **Sources:** block references per `logseq-inventory-01-outliner-block-references.md` (concept, ideas); counter design proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** snippets follow per-block direction (BLK-108).

### BLK-311 Transclusion editing rules

- **Parent / sub-features:** BLK-203 (embed mode), BLK-274 (synced blocks cousin). Children: none.
- **What it does:** editing an embedded (transcluded) block in place.
- **Rules and edge cases:**
  1. A block embed renders the target block live; clicking into it edits the original (proposal; the embed frame shows an "editing the original" indicator while focused, decision recorded: edit-in-place over read-only embeds).
  2. The indicator links to the original's page (proposal).
  3. Embeds render read-only when the viewer cannot edit the original (DBS-252 matrix applied to the target's page, proposal).
  4. A deleted original renders the deleted pattern (BLK-201 rule 6) with the last-known plain text shown greyed (proposal; context is not ripped out of the hosting page).
  5. Cycles (A embeds B, B embeds A) refuse at insert time with the cycle shown (proposal; render-time recursion protection is the fallback, depth 3 cap, proposal).
- **Data:** embed run or block per BLK-203.
- **API and events:** none.
- **UI:** embed frame, indicator, deleted state.
- **Repo placement:** core (new), web (new), tests (new).
- **Dependencies:** BLK-201, BLK-203, BLK-274, DBS-252.
- **Acceptance:**
  - [ ] Edit-in-place with indicator tested.
  - [ ] Cycle refusal and recursion cap tested.
  - [ ] Deleted-original rendering tested.
- **Test plan:** unit; UI.
- **Sources:** embeds per `logseq-inventory-01-outliner-block-references.md` and Obsidian embed syntax in `obsidian-inventory-11-editing-syntax.md` (concepts, ideas); rules proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the embed frame follows the hosting block's direction; the embedded content keeps its own (BLK-108 per block).

### BLK-312 Reference, embed, or alias: the insert choice

- **Parent / sub-features:** BLK-203, BLK-311. Children: none.
- **What it does:** when a user references a block, the picker offers the three forms with previews.
- **Rules and edge cases:**
  1. The block picker (BLK-203) shows a per-result form chooser: chip (jump link), embed (live), alias (a chip with custom display text, proposal).
  2. The choice defaults to chip; the last choice is remembered per session (BLK-100 rule 4 pattern, proposal).
  3. Previews: hovering a form shows a one-line explanation of its behavior ("stays in sync" versus "just a link", localized, proposal).
  4. Aliases store `{ blockId, text }`; the text is static until edited (proposal; aliases are for prose flow, not live labels).
- **Data:** per BLK-203 plus alias text.
- **API and events:** none.
- **UI:** the chooser and previews.
- **Repo placement:** web picker (new), tests (new).
- **Dependencies:** BLK-203, BLK-311.
- **Acceptance:**
  - [ ] Form semantics per choice tested.
  - [ ] Alias staticness tested (target edit does not change alias text).
- **Test plan:** UI.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the chooser mirrors; explanation text localizes.

### BLK-313 Collapse and expand operations

- **Parent / sub-features:** BLK-227 (toggle collapse), BLK-308. Children: none.
- **What it does:** page-wide and subtree collapse commands beyond individual toggles.
- **Rules and edge cases:**
  1. Commands: collapse all toggles, expand all, collapse subtree, expand subtree (palette and block menu, BLK-297 registry) (proposal).
  2. Collapse-all state is per user per session (BLK-227 rule 1, pinned pattern); no command writes to the document.
  3. A page setting "toggles start collapsed" exists for reference-heavy pages (proposal, default off).
  4. Find-in-page expands what it needs (BLK-227 rule 6, pinned) and re-collapses nothing after (proposal; the user's expansion stays).
- **Data:** page setting; session state.
- **API and events:** none.
- **UI:** commands; the page setting.
- **Repo placement:** core state (new), web commands (new), tests (new).
- **Dependencies:** BLK-227, BLK-297, BLK-308.
- **Acceptance:**
  - [ ] No-document-write assertion per command.
  - [ ] Start-collapsed setting tested.
- **Test plan:** unit; UI.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** commands localize.

### BLK-314 Multi-pane editing of the same page

- **Parent / sub-features:** BLK-285 (same-device coordination). Children: 04-lane window management.
- **What it does:** two panes showing the same page (long-document editing) stay in sync.
- **Rules and edge cases:**
  1. Panes share the document; each has its own selection and scroll (proposal).
  2. Edits in one pane appear in the other through the normal event path (BLK-281, source local; proposal).
  3. Both panes share one undo history (BLK-244; the document is one, proposal).
  4. Caret-presence rendering between panes is not shown (proposal; presence is for people, 09 lane).
  5. The split is per window session, not stored (proposal).
- **Data:** none.
- **API and events:** none.
- **UI:** split controls.
- **Repo placement:** web shell (new), tests (new).
- **Dependencies:** BLK-244, BLK-281, BLK-285, 04-lane entries.
- **Acceptance:**
  - [ ] Two-pane edit sync and shared undo tested.
- **Test plan:** UI.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** panes mirror independently per their content.

### BLK-315 Block focus mode

- **Parent / sub-features:** BLK-111 (typewriter and focus scrolling). Children: BLK-306 (reading mode is different).
- **What it does:** dimming everything except the current block or paragraph while writing.
- **Rules and edge cases:**
  1. Focus mode dims blocks other than the active one (proposal; a writing aid, per-user preference in BLK-110).
  2. The dim lifts on hover or navigation (proposal; it is not a lock).
  3. Images, tables and databases never dim below readability (proposal; dimming data is hostile).
  4. Focus mode combines with typewriter scrolling (BLK-111) but each works alone (proposal).
- **Data:** preference per BLK-110.
- **API and events:** none.
- **UI:** dim rendering.
- **Repo placement:** web (new), visual tests (new).
- **Dependencies:** BLK-110, BLK-111, BLK-306.
- **Acceptance:**
  - [ ] Dim rules per block kind tested (visual).
- **Test plan:** visual tests both directions.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** dimming is direction-neutral.

### BLK-316 Block sharing links

- **Parent / sub-features:** BLK-002.3 (permalink). Children: 05-lane public sharing.
- **What it does:** sharing a link that opens the page at a specific block.
- **Rules and edge cases:**
  1. "Copy link to block" (BLK-240 rule 5) produces the page URL plus the block anchor (BLK-231 rule 2 format).
  2. For members, the link opens the page scrolled and highlighted (BLK-002.3).
  3. On public shared pages (05 lane), the anchor works the same for anonymous viewers (proposal; no extra permission surface).
  4. A link to a block on a page the opener cannot access shows the page's access-denied, never the block content (proposal; anchors do not leak).
- **Data:** none.
- **API and events:** none.
- **UI:** the copy action and toasts.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** BLK-002, BLK-231, BLK-240, 05-lane sharing, PRM entries.
- **Acceptance:**
  - [ ] Anchor-open and highlight tested.
  - [ ] Access-denied-no-leak tested.
- **Test plan:** UI.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** toasts localize.

### BLK-317 Block-level comments entry points

- **Parent / sub-features:** BLK-208 (anchor mechanics). Children: 09-lane comments.
- **What it does:** where comments come from: text selection, block, and the page-level thread list.
- **Rules and edge cases:**
  1. Comment entry points: selection toolbar action (BLK-211), block menu action (BLK-240 rule 6), and the page's comments panel (09 lane owns the panel, coordinate) (proposal).
  2. Anchoring per BLK-208 (offsets logical, orphan rules pinned there).
  3. A block with unresolved threads shows a comment badge with the count (proposal); resolved threads show nothing (BLK-208 rule 4 pattern).
  4. The badge's popover lists threads on the block with jump-to-thread (proposal).
- **Data:** per BLK-208 and the 09 lane.
- **API and events:** 09-lane comment events.
- **UI:** badge, popover.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** BLK-208, BLK-211, BLK-240, 09-lane comment entries.
- **Acceptance:**
  - [ ] Badge count accuracy tested.
  - [ ] Entry-point coverage tested.
- **Test plan:** UI.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** badges and popovers mirror; counts per LAN-006.
