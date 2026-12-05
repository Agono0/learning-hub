# 05.58 Error and state detail for the link index, embeds and boards

Per state and per error detail that deepens KNW-001, KNW-060, KNW-120, KNW-121 and KNW-140. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/obsidian-inventory-04-graph.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- KNW-001, 060, 120, 121 and 140 state the main rules; failure and state detail is not written out.

### KNW-710 [ ] Index write failures

- **Parent / sub-features:** deepens KNW-001. Children .1 rules, .2 states, .3 errors.
- **What it does:** The index is written in the same transaction as the block write, per KNW-001 rule 1.
- **Rules and edge cases:**
  1. The index is written in the same transaction as the block write, per KNW-001 rule 1.
  2. If the index write fails, the block write fails and nothing is saved.
  3. The editor keeps the text and shows a save error with Retry.
  4. A retry is safe because writes carry an idempotency key.
  5. Three failed retries show a persistent banner and keep the edit locally.
  6. Offline edits queue block writes and index rows together.
  7. A failed queue entry is shown with its reason.
  8. Failures are logged with the page id only.
- **Data:** none new.
- **API and events:** none new.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/knowledge/index-write.ts` (new).
- **Dependencies:** KNW-001
- **Acceptance:**
  - [ ] Index failure aborts the block write.
  - [ ] Retry is idempotent.
  - [ ] Offline queue keeps both.
- **Test plan:** transaction failure tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-711 [ ] Unresolved link rows

- **Parent / sub-features:** deepens KNW-001. Children .1 rules, .2 states, .3 errors.
- **What it does:** An unresolved target is a row with a null resolved id and the typed text, per KNW-001 rule 2.
- **Rules and edge cases:**
  1. An unresolved target is a row with a null resolved id and the typed text, per KNW-001 rule 2.
  2. Creating the target later resolves matching rows within one transaction.
  3. Resolution matches by normalized title or alias, never by partial text.
  4. Ambiguous matches stay unresolved and are listed for choice.
  5. The count of unresolved rows shows in the integrity panel (05.28).
  6. Unresolved rows are excluded from backlink counts of other pages.
  7. Resolving never rewrites the link text.
  8. A resolve action is logged in history.
- **Data:** none new.
- **API and events:** none new.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/knowledge/resolve.ts` (new).
- **Dependencies:** KNW-001
- **Acceptance:**
  - [ ] Ambiguous stays unresolved.
  - [ ] Text is not rewritten.
  - [ ] Create resolves rows.
- **Test plan:** resolve tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-712 [ ] Occurrence rows

- **Parent / sub-features:** deepens KNW-001. Children .1 rules, .2 states, .3 errors.
- **What it does:** One row per occurrence, per KNW-001 rule 3.
- **Rules and edge cases:**
  1. One row per occurrence, per KNW-001 rule 3.
  2. Each row stores source block id, offset in the block and target.
  3. Editing text moves offsets in the same transaction.
  4. Deleting a block deletes its rows, not rows to it.
  5. Duplicate links in one block are separate rows.
  6. The panel shows each occurrence with context of 120 characters.
  7. Context never crosses a block boundary.
  8. Context respects read access of the viewer.
- **Data:** `note_links` at `packages/db/src/schema.ts:61`.
- **API and events:** none new.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/knowledge/occurrences.ts` (new).
- **Dependencies:** KNW-001
- **Acceptance:**
  - [ ] Five mentions give five rows.
  - [ ] Context is 120 characters.
  - [ ] Context respects access.
- **Test plan:** occurrence tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-713 [ ] Rebuild and drift

- **Parent / sub-features:** deepens KNW-001. Children .1 rules, .2 states, .3 errors.
- **What it does:** A rebuild recomputes the index from blocks, per KNW-001 rule 4.
- **Rules and edge cases:**
  1. A rebuild recomputes the index from blocks, per KNW-001 rule 4.
  2. It reports rows added, removed and changed.
  3. It runs on a copy by default, and an apply step is separate.
  4. Apply needs an admin and is an audit event.
  5. The nightly check logs drift counts and never repairs by itself.
  6. Drift above 0 opens an issue marker in the integrity panel.
  7. A rebuild of 100000 pages finishes in batches of 1000.
  8. Rebuild never locks writes for more than 1 second.
- **Data:** none new.
- **API and events:** `POST /api/knowledge/index/rebuild`.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/knowledge/index-rebuild.ts` (new).
- **Dependencies:** KNW-001
- **Acceptance:**
  - [ ] Apply needs an admin.
  - [ ] Nightly check never repairs.
  - [ ] Batches are 1000.
- **Test plan:** rebuild tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-714 [ ] Delete and restore of targets

- **Parent / sub-features:** deepens KNW-001. Children .1 rules, .2 states, .3 errors.
- **What it does:** Deleting a page leaves inbound rows unresolved, per KNW-001 rule 6.
- **Rules and edge cases:**
  1. Deleting a page leaves inbound rows unresolved, per KNW-001 rule 6.
  2. Restoring the page resolves them again at once.
  3. Purging the page keeps rows unresolved with typed text.
  4. Backlinks of the deleted page are not shown to anyone.
  5. Counts of linking pages update on delete and restore.
  6. Rows never store titles, per KNW-001 rule 7.
  7. A search cannot recover a title from the index.
  8. Behavior is tested with delete, restore and purge in sequence.
- **Data:** none new.
- **API and events:** none new.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/knowledge/target-lifecycle.ts` (new).
- **Dependencies:** KNW-001
- **Acceptance:**
  - [ ] Restore resolves rows.
  - [ ] Purge keeps typed text.
  - [ ] No title stored.
- **Test plan:** lifecycle tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-715 [ ] Board identity and ids

- **Parent / sub-features:** deepens KNW-060. Children .1 rules, .2 states, .3 errors.
- **What it does:** A board id survives rename, move and export, per KNW-060 rule 1.
- **Rules and edge cases:**
  1. A board id survives rename, move and export, per KNW-060 rule 1.
  2. Node ids are never reused after delete, per rule 2.
  3. Undo of a delete restores the same node id and its edges.
  4. Imported nodes get new ids and a mapping is kept for the import.
  5. A node id collision on import is resolved by new ids with a report.
  6. Edges refer to ids only.
  7. A board with zero nodes opens on an empty state.
  8. A new node id is a time ordered unique id.
- **Data:** none new.
- **API and events:** none new.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/canvas/ids.ts` (new).
- **Dependencies:** KNW-060
- **Acceptance:**
  - [ ] Ids are not reused.
  - [ ] Undo restores edges.
  - [ ] Empty board opens.
- **Test plan:** id tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-716 [ ] Two tabs on one board

- **Parent / sub-features:** deepens KNW-060. Children .1 rules, .2 states, .3 errors.
- **What it does:** The second tab receives change events and does not overwrite unsaved edits, per KNW-060 rule 4.
- **Rules and edge cases:**
  1. The second tab receives change events and does not overwrite unsaved edits, per KNW-060 rule 4.
  2. A conflict between two unsaved edits shows a conflict note naming the node.
  3. Last write wins per node field, not per board.
  4. Both tabs show the same selection state only locally.
  5. A closed tab flushes pending edits first.
  6. Offline edits in one tab sync through the same queue.
  7. A conflict is recorded in board history.
  8. Behavior is tested with two simulated tabs.
- **Data:** none new.
- **API and events:** none new.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/canvas/tabs-sync.ts` (new).
- **Dependencies:** KNW-060
- **Acceptance:**
  - [ ] Per field last write wins.
  - [ ] Conflict names the node.
  - [ ] Close flushes edits.
- **Test plan:** two tab tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-717 [ ] Corrupt board handling

- **Parent / sub-features:** deepens KNW-060. Children .1 rules, .2 states, .3 errors.
- **What it does:** A board whose JSON fails validation opens read only, per KNW-060 rule 6.
- **Rules and edge cases:**
  1. A board whose JSON fails validation opens read only, per KNW-060 rule 6.
  2. The raw JSON stays downloadable.
  3. The repair action lists each invalid node with its reason.
  4. Repair removes or fixes only the listed nodes after confirm.
  5. A repaired board keeps a backup copy for 30 days.
  6. The board list never fails because of one corrupt board.
  7. Validation errors are logged with the board id and path only.
  8. Repair is an audit event.
- **Data:** none new.
- **API and events:** `POST /api/canvases/[id]/repair`.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/canvas/repair.ts` (new).
- **Dependencies:** KNW-060
- **Acceptance:**
  - [ ] List survives a corrupt board.
  - [ ] Backup kept 30 days.
  - [ ] Raw JSON downloadable.
- **Test plan:** repair tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-718 [ ] Course scoped boards

- **Parent / sub-features:** deepens KNW-060. Children .1 rules, .2 states, .3 errors.
- **What it does:** A course scoped board shows on the course page and the canvas list, per KNW-060 rule 5.
- **Rules and edge cases:**
  1. A course scoped board shows on the course page and the canvas list, per KNW-060 rule 5.
  2. Deleting the course clears the scope and shows a notice.
  3. The board keeps its content and links.
  4. Course members lose course based access, and board access falls back to its own shares.
  5. The notice is shown once to the board owner.
  6. Scope can be set again later.
  7. Scope changes are history entries.
  8. Behavior is tested with course delete and restore.
- **Data:** none new.
- **API and events:** none new.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/canvas/scope.ts` (new).
- **Dependencies:** KNW-060
- **Acceptance:**
  - [ ] Content survives course delete.
  - [ ] Notice shows once.
  - [ ] Access falls back.
- **Test plan:** scope tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-719 [ ] Embed placeholders

- **Parent / sub-features:** deepens KNW-120. Children .1 rules, .2 states, .3 errors.
- **What it does:** A target the viewer cannot read shows a locked placeholder with no title, per KNW-120 rule 3.
- **Rules and edge cases:**
  1. A target the viewer cannot read shows a locked placeholder with no title, per KNW-120 rule 3.
  2. A deleted target shows a deleted placeholder with a remove action, per rule 4.
  3. Both keep the block size so layout does not jump.
  4. A loading state shows a skeleton of the last known height.
  5. A failure state shows Retry and the target kind only.
  6. Placeholders are announced to screen readers with their reason.
  7. Restoring the target removes the placeholder at next open.
  8. Placeholders never leak the target title or id.
- **Data:** none new.
- **API and events:** none new.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/knowledge/EmbedPlaceholder.tsx` (new).
- **Dependencies:** KNW-120
- **Acceptance:**
  - [ ] Height is kept.
  - [ ] No title in locked state.
  - [ ] Retry works.
- **Test plan:** placeholder tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-720 [ ] Embed insertion rules

- **Parent / sub-features:** deepens KNW-120. Children .1 rules, .2 states, .3 errors.
- **What it does:** An embed of the page it sits in is refused with a message, per KNW-120 rule 5.
- **Rules and edge cases:**
  1. An embed of the page it sits in is refused with a message, per KNW-120 rule 5.
  2. Embed cycles are handled at render by KNW-122 (notice at the closing embed); insertion only warns with the chain shown and does not refuse.
  3. Maximum embed nesting depth is 3 levels, per KNW-122 rule 3.
  4. Beyond depth 3 an embed renders as a link card.
  5. Insertion checks read access of the inserter.
  6. A target change keeps the anchor when it still applies, per rule 6.
  7. A cleared anchor shows a notice.
  8. Embeds count as backlinks, per rule 2.
- **Data:** none new.
- **API and events:** none new.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/knowledge/embed-rules.ts` (new).
- **Dependencies:** KNW-120
- **Acceptance:**
  - [ ] Cycle warns at insertion and shows a notice at render.
  - [ ] Depth 4 becomes a link card.
  - [ ] Anchor clears with notice.
- **Test plan:** embed rule tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-721 [ ] Embed freshness

- **Parent / sub-features:** deepens KNW-120. Children .1 rules, .2 states, .3 errors.
- **What it does:** An embed renders current content on every open, per KNW-120 rule 7.
- **Rules and edge cases:**
  1. An embed renders current content on every open, per KNW-120 rule 7.
  2. A change in the source shows in open pages within 5 seconds when online.
  3. Offline shows the last loaded content with a stale label.
  4. No copy of target content is stored in the block, per rule 1.
  5. Printing an embed prints the current content.
  6. Export writes the content at export time.
  7. Export of a locked target writes a placeholder.
  8. Live updates stop when the tab is hidden and resume on show.
- **Data:** none new.
- **API and events:** none new.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/embed-live.ts` (new).
- **Dependencies:** KNW-120
- **Acceptance:**
  - [ ] Update within 5 seconds.
  - [ ] Stale label offline.
  - [ ] Export writes current content.
- **Test plan:** freshness tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-722 [ ] Anchor fallbacks

- **Parent / sub-features:** deepens KNW-121. Children .1 rules, .2 states, .3 errors.
- **What it does:** A missing heading or block falls back to the page top with a notice, per KNW-121 rule 4.
- **Rules and edge cases:**
  1. A missing heading or block falls back to the page top with a notice, per KNW-121 rule 4.
  2. The notice names the anchor kind, not its text.
  3. The notice offers Choose a new anchor.
  4. The embed header states the anchor kind and name, per rule 7.
  5. Fallback never shows content from a different block.
  6. Two blocks with equal text are told apart by id, per rule 5.
  7. A fallback is logged once per page open.
  8. A fixed anchor clears the notice.
- **Data:** none new.
- **API and events:** none new.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/knowledge/anchor-fallback.ts` (new).
- **Dependencies:** KNW-121
- **Acceptance:**
  - [ ] Never shows another block.
  - [ ] Notice offers new anchor.
  - [ ] Equal text is distinguished.
- **Test plan:** fallback tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-723 [ ] Heading and list embed edge cases

- **Parent / sub-features:** deepens KNW-121. Children .1 rules, .2 states, .3 errors.
- **What it does:** A heading embed ends at the next heading of the same or higher level, per KNW-121 rule 1.
- **Rules and edge cases:**
  1. A heading embed ends at the next heading of the same or higher level, per KNW-121 rule 1.
  2. A heading at the end of a page shows to the page end.
  3. A list embed keeps checkboxes and they are not interactive, per rule 3.
  4. A block embed includes children, per rule 2.
  5. A collapsed source section still shows in the embed, per rule 6.
  6. An empty section shows an empty note, not an error.
  7. Sections over 5000 characters show the first 5000 and a see more action.
  8. Edit at source opens the anchor in the source note.
- **Data:** none new.
- **API and events:** none new.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/knowledge/embed-ranges.ts` (new).
- **Dependencies:** KNW-121
- **Acceptance:**
  - [ ] Heading range ends correctly.
  - [ ] Checkboxes are inert.
  - [ ] Long sections are cut.
- **Test plan:** range tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-724 [ ] Stroke storage and simplification

- **Parent / sub-features:** deepens KNW-140. Children .1 rules, .2 states, .3 errors.
- **What it does:** A stroke is one node with points, color, width and tool, per KNW-140 rule 1.
- **Rules and edge cases:**
  1. A stroke is one node with points, color, width and tool, per KNW-140 rule 1.
  2. Points are simplified at 0.8 pixels at 100 percent zoom, per rule 2.
  3. A stroke has at most 5000 points; longer strokes are split at the limit.
  4. Simplification never removes the first or last point.
  5. Pressure values are stored per point when the device gives them.
  6. A stroke under 2 points is discarded.
  7. Moving a stroke is one transform.
  8. Stored size is checked in a test on a long stroke fixture.
- **Data:** none new.
- **API and events:** none new.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/canvas/stroke.ts` (new).
- **Dependencies:** KNW-140
- **Acceptance:**
  - [ ] 5001 points split.
  - [ ] End points kept.
  - [ ] Move is one transform.
- **Test plan:** stroke tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-725 [ ] Pen and highlighter settings

- **Parent / sub-features:** deepens KNW-140. Children .1 rules, .2 states, .3 errors.
- **What it does:** Pen width has five presets and a free value from 0.5 to 24, per KNW-140 rule 4.
- **Rules and edge cases:**
  1. Pen width has five presets and a free value from 0.5 to 24, per KNW-140 rule 4.
  2. A value outside the range is clamped with the field shown in error.
  3. Width is remembered per board.
  4. A highlighter draws at 35 percent opacity below text nodes, per rule 3.
  5. Color picks from a palette and a hex field.
  6. A hex field accepts 3 or 6 digits.
  7. Settings are shared with the board for collaborators only as defaults of the drawer.
  8. Reset restores the five presets.
- **Data:** none new.
- **API and events:** none new.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/canvas/PenSettings.tsx` (new).
- **Dependencies:** KNW-140
- **Acceptance:**
  - [ ] Out of range clamps.
  - [ ] Highlighter is 35 percent.
  - [ ] Per board memory.
- **Test plan:** settings tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-726 [ ] Drawing on read only boards

- **Parent / sub-features:** deepens KNW-140. Children .1 rules, .2 states, .3 errors.
- **What it does:** A stroke on a read only board is refused with the locked notice, per KNW-140 rule 6.
- **Rules and edge cases:**
  1. A stroke on a read only board is refused with the locked notice, per KNW-140 rule 6.
  2. The refusal appears once per gesture, not per point.
  3. No partial stroke remains.
  4. A lock that starts mid stroke ends the stroke and discards it.
  5. A drawer who loses edit access mid session sees the notice at once.
  6. Pointer events outside the board do not draw.
  7. A stroke inside a group joins that group by the geometric rule, per rule 5.
  8. Undo of one stroke is one step, per rule 7.
- **Data:** none new.
- **API and events:** none new.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/canvas/draw-guard.ts` (new).
- **Dependencies:** KNW-140
- **Acceptance:**
  - [ ] One notice per gesture.
  - [ ] No partial stroke.
  - [ ] One undo step.
- **Test plan:** draw guard tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
