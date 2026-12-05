# 05.16 Block references and transclusion

Referencing one block from another place and showing it live: the reference, the embed that mirrors a block, edit rules, and what happens when the source changes or disappears. KNW-040 to 052 own the link index; the embed surface is KNW-100. This file owns the block reference lifecycle.

Research: `../research/logseq-inventory-01-outliner-block-references.md` (block references and embeds), `../research/roam-inventory-01-core-model.md` (block references), `../research/obsidian-inventory-01-links.md` (block links and embeds). Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- `packages/db/src/schema.ts` has no block table at this baseline: page content is a document. Block ids are an editor concept (lane 02). References across pages are not stored.

### KNW-300 [ ] Block reference kinds

- **Parent / sub-features:** parent KNW-300. Children .1 reference, .2 live copy, .3 snapshot.
- **What it does:** Three kinds of block reference are defined so each has one behavior.
- **Rules and edge cases:**
  1. A reference shows a link chip with the first 80 characters of the source block and goes to it on click.
  2. A live copy shows the full source block, updates when the source changes and is edited by editing the source.
  3. A snapshot copies the block once and has no link to the source after that, apart from a source note.
  4. The kind is chosen on insert from the popup and shown by a glyph in the block handle.
  5. A kind can be converted: reference to live copy and live copy to snapshot, never snapshot back.
  6. Conversion to snapshot asks confirmation and says it will no longer update.
  7. Every live copy shows its source page name in a small footer.
  8. A block can have at most 500 live copies; past that new ones are refused with the limit.
- **Data:** `block_refs(id, source_block_id, target_page_id, target_block_id, kind, created_at)`. New migration, number assigned at implementation.
- **API and events:** `POST /api/blocks/[id]/refs`; emits `block.ref.created`.
- **UI:** a kind chooser and glyphs.
- **Repo placement:** `packages/core/src/links/block-refs.ts` (new).
- **Dependencies:** KNW-283.
- **Acceptance:**
  - [ ] Snapshots never update.
  - [ ] Snapshot cannot convert back.
  - [ ] The 501st copy is refused.
- **Test plan:** kind behavior tests; limit test.
- **Sources:** `../research/logseq-inventory-01-outliner-block-references.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Glyphs sit on the leading side; footer text mirrors.

### KNW-301 [ ] Editing through a live copy

- **Parent / sub-features:** parent KNW-300. Children .1 edit, .2 rights, .3 conflicts.
- **What it does:** A live copy can be edited in place when the person may edit the source.
- **Rules and edge cases:**
  1. Editing in a live copy edits the source block, and both places show the change within 1 second.
  2. A person without edit rights on the source page sees the copy as read only with a lock mark.
  3. Edits made in a live copy show in the source page history under the person's name.
  4. Two people editing source and copy merge as normal text edits.
  5. Deleting the live copy deletes only the copy, never the source.
  6. Deleting the source shows the copies as source deleted with the last text in a muted style for 30 days.
  7. A live copy of a block with children shows the children and allows collapse per place.
  8. Collapse state is stored per place, not per source.
- **Data:** uses `block_refs`; collapse state in `block_ref_state(block_ref_id, user_id, collapsed)`. New migration, number assigned at implementation.
- **API and events:** edit goes through the block patch route; emits `block.updated`.
- **UI:** a live copy frame.
- **Repo placement:** `apps/web/src/components/editor/LiveBlock.tsx` (new).
- **Dependencies:** KNW-300.
- **Acceptance:**
  - [ ] Deleting a copy never deletes the source.
  - [ ] Copies are read only without rights.
  - [ ] Collapse is per place.
- **Test plan:** edit propagation test; permission test.
- **Sources:** `../research/logseq-inventory-01-outliner-block-references.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** The frame border sits at the leading edge; text keeps the block direction.

### KNW-302 [ ] Source changes and disappearance

- **Parent / sub-features:** parent KNW-300. Children .1 moved, .2 deleted, .3 restored.
- **What it does:** Live copies follow the source when it moves and mark it when it is gone.
- **Rules and edge cases:**
  1. A source moved to another page keeps its references, since references use block ids.
  2. A source in a page that is moved to a space the viewer cannot read shows the copy as no access with no text.
  3. A deleted source shows source deleted with the old text for 30 days, then an empty frame with a remove action.
  4. A source restored from trash within the window restores live copies at once.
  5. A source cut and pasted keeps its id only if pasted in the same step, else it is a new block.
  6. A reference whose source is replaced by a new block with a different id breaks and shows a repair action.
  7. The repair action offers the nearest blocks by text similarity from the source page, first three only.
  8. Repair is logged.
- **Data:** uses `block_refs.broken_at`.
- **API and events:** `POST /api/block-refs/[id]/repair`; emits `block.ref.repaired`.
- **UI:** a broken frame and repair chooser.
- **Repo placement:** `packages/core/src/links/block-ref-repair.ts` (new).
- **Dependencies:** KNW-300, KNW-301.
- **Acceptance:**
  - [ ] Moves keep references.
  - [ ] Restore re-enables copies.
  - [ ] Repair offers three blocks.
- **Test plan:** move test; delete and restore test; repair test.
- **Sources:** `../research/logseq-inventory-01-outliner-block-references.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Text similarity uses normalized text so Arabic letter forms match.

### KNW-303 [ ] Backlinks for block references

- **Parent / sub-features:** parent KNW-300. Children .1 count, .2 list, .3 hide.
- **What it does:** A block shows how many places reference it and lists them.
- **Rules and edge cases:**
  1. A small count shows at the block end when it has one or more references.
  2. Clicking the count lists each place with the page title and the lines around it.
  3. The count includes live copies and references and excludes snapshots.
  4. The count updates within 5 seconds of a change.
  5. A person can hide counts in settings.
  6. The list is limited to 50 places with a Load more action.
  7. A place the viewer cannot read is counted but shown as private.
  8. The count is exact and not capped below 999.
- **Data:** reads `block_refs`.
- **API and events:** `GET /api/blocks/[id]/refs`.
- **UI:** a count chip and a list.
- **Repo placement:** `apps/web/src/components/editor/BlockBacklinks.tsx` (new).
- **Dependencies:** KNW-300.
- **Acceptance:**
  - [ ] Snapshots are excluded.
  - [ ] Unreadable places show private.
  - [ ] Counts can be hidden.
- **Test plan:** count test; permission test.
- **Sources:** `../research/logseq-inventory-01-outliner-block-references.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** The count chip sits at the inline end; digits follow the setting.

### KNW-304 [ ] Copy, paste and move of referenced blocks

- **Parent / sub-features:** parent KNW-300. Children .1 copy, .2 cut, .3 duplicate page.
- **What it does:** Copying a block and pages that hold referenced blocks have exact results.
- **Rules and edge cases:**
  1. Copy and paste inside a page creates a new block with a new id and no references to it.
  2. Cut and paste in the same step keeps the id and the references.
  3. Paste with the reference option inserts a reference to the copied block instead of a copy.
  4. Duplicating a page gives new ids to all blocks and does not copy incoming references.
  5. Outgoing live copies in a duplicated page remain live copies of the original sources.
  6. Exporting a page writes live copies as quoted text with the source link.
  7. Importing a page with block ids keeps them only if the ids are unused in the workspace.
  8. A clash on import regenerates the id and rewrites references inside the import.
- **Data:** none new.
- **API and events:** part of editor and import routes.
- **UI:** a paste option menu.
- **Repo placement:** `packages/core/src/links/block-copy.ts` (new).
- **Dependencies:** KNW-300.
- **Acceptance:**
  - [ ] Cut keeps ids.
  - [ ] Duplicate does not copy incoming refs.
  - [ ] Import clashes regenerate.
- **Test plan:** copy, cut and duplicate tests; import clash test.
- **Sources:** `../research/logseq-inventory-01-outliner-block-references.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** The paste option menu mirrors.

### KNW-305 [ ] Limits and loops

- **Parent / sub-features:** parent KNW-300. Children .1 depth, .2 loop, .3 cost.
- **What it does:** Live copies cannot form loops or nest without a limit.
- **Rules and edge cases:**
  1. A live copy of a block that contains a live copy shows nested content up to depth 4 and then a link only.
  2. A live copy that would include itself is refused at insert with a message naming the loop.
  3. A loop made by two blocks referencing each other is cut at the second visit and shown as a link.
  4. A page with more than 200 live copies loads the copies lazily as they come into view.
  5. A copy not yet loaded shows a placeholder with the source page name.
  6. Rendering a live copy never takes more than 3 queries per visible copy.
  7. A live copy inside a published page renders only if the source is also public; otherwise it is omitted with no placeholder.
  8. A live copy inside an export is expanded to depth 1.
- **Data:** none.
- **API and events:** none.
- **UI:** a placeholder and a loop message.
- **Repo placement:** `packages/core/src/links/block-loops.ts` (new).
- **Dependencies:** KNW-300, KNW-301.
- **Acceptance:**
  - [ ] Depth stops at 4.
  - [ ] Self copy is refused.
  - [ ] Public pages omit private sources.
- **Test plan:** loop fixture; depth test; public render test.
- **Sources:** `../research/logseq-inventory-01-outliner-block-references.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** No directional content.

### KNW-306 [ ] Reference search and replace

- **Parent / sub-features:** parent KNW-300. Children .1 find, .2 replace, .3 scope.
- **What it does:** A person can find all references to a block and replace them with another block.
- **Rules and edge cases:**
  1. Find lists all places with the same rules as the count list.
  2. Replace swaps the target of selected references to another block the person picks.
  3. Replace needs edit rights on each place and skips places without rights with a list.
  4. Replace never changes snapshots.
  5. The dialog states the number of places that will change and the number skipped.
  6. Replace is one job with a 10 minute undo.
  7. A replacement target must not create a loop; such places are skipped with the reason.
  8. Replace is logged with actor and counts.
- **Data:** uses `block_refs`.
- **API and events:** `POST /api/blocks/[id]/replace-refs`; emits `block.refs.replaced`.
- **UI:** a replace dialog.
- **Repo placement:** `apps/web/src/components/editor/ReplaceRefs.tsx` (new).
- **Dependencies:** KNW-300, KNW-303.
- **Acceptance:**
  - [ ] Places without rights are skipped.
  - [ ] Loops are skipped.
  - [ ] Undo lasts 10 minutes.
- **Test plan:** replace fixture; loop skip test.
- **Sources:** `../research/logseq-inventory-01-outliner-block-references.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Dialog is translated; counts use the digit setting.
