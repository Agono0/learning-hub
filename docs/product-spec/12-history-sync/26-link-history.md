# 12.26 Link and backlink history

**Status:** reachable - `packages/core/src/knowledge-graph/link-stats.ts` exists and the import graph reaches it; `packages/core/tests/link-stats.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts`. The live link graph is `workspace_page_links` (`sourcePageId`, `sourceBlockId`, `occurrence`, `targetPageId`, `targetBlockId`, `kind` page or block, `rawTarget`, `targetHeading`, `isEmbed`), derived from block content and rebuilt by `rebuildWorkspacePageLinks` (`packages/db/src/repos/page-links.ts`); `note_links` (`fromNoteId`, `toNoteId`, `type` defaulting to `related`, a `context` string and `createdAt`) belongs to the legacy notes table and no page link is written there. Neither table records an update or a removal. The surrounding surface is `packages/db/src/repos/link-analytics.ts` (`storedBacklinkPage` at :164, `storedLinkHealth` at :174), `link-ambiguity.ts` (`bindAmbiguousLink`, which binds a title link to one page in one transaction and writes its own history version on the source page), and the routes under `apps/web/src/server/handlers/links/` (backlinks, health, stats, query, common, ambiguous). `rebuildWorkspacePageLinks` is called from every write path that can change links: `packages/db/src/repos/pages.ts` (166, 266, 338), `blocks.ts:258`, `page-graph.ts:257`, `database-bulk.ts`, `database-markdown-import.ts` and `link-ambiguity.ts`. Also checked: HIS-020 (page version snapshots), HIS-021 (view, compare and restore a version), HIS-072 (recent activity list), HIS-245 (attachment objects and refcounts). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

A link row exists with a type, a reason and a creation time. When it is removed, the row is gone: no record says the two pages were once connected, and a backlink list simply gets shorter. These entries keep a record of the connection without keeping a deleted link alive as if it still worked.

### HIS-320 A link records why it exists

- **Parent / sub-features:** parent HIS-000 (history and sync epic), children HIS-320.1 to HIS-320.2
- **What it does:** States what a link row holds and requires the reason, so a connection can be explained later without asking the person who made it.
- **Rules and edge cases:**
  1. A link holds the source, the target, a type and a context string of up to 280 characters.
  2. The context is required when the type is not `related`, because a typed link with no reason is a claim without support.
  3. The type is a closed set: `related`, `source`, `contradicts`, `extends`, `prerequisite`.
  4. A link to the same page is refused, and a duplicate link of the same type is refused with the existing one shown.
  5. A cross-workspace link is allowed and marked as cross-workspace (HIS-311).
  6. The creation time and the author are stored with the row.
  7. A test asserts the required context for a typed link and the refusal of a self link.
- **Data:** `note_links` gains `created_by`; the type set widened as stated; migration: `note_links` created; number assigned at merge as main max+1; file name, object id and array position set then; no number stated here. The live rows are `workspace_page_links`, which are derived from block content and carry no author or creation time, so an author column on `note_links` would sit on a table the page links never reach.
- **API and events:** `POST /api/links`; event `link.created`.
- **UI:** link dialog with type, context and a search for the target.
- **Repo placement:** `packages/core/src/links/index.ts` (new); `packages/db/src/schema.ts`; handler `apps/web/src/server/handlers/links/route.ts` (new).
- **Dependencies:** HIS-020, HIS-311, COL-120.
- **Acceptance:**
  - [ ] A typed link requires context.
  - [ ] A self link is refused.
  - [ ] A duplicate link is refused with the existing one shown.
  - [ ] A cross-workspace link is marked.
- **Test plan:** unit tests per rule; a duplicate test; a cross-workspace test.
- **Sources:** none external.
- **Baseline:** [~] `note_links` has a type and a context column, both on the legacy notes table; the context is optional and there is no author column. The live page link rows in `workspace_page_links` carry no type, no context and no author at all: they hold a raw target and a kind.
- **Arabic and RTL:** Context text keeps its own direction; the type labels are Arabic-ready.

### HIS-321 Removing a link keeps a record

- **Parent / sub-features:** parent HIS-320, children HIS-321.1 to HIS-321.2
- **What it does:** Keeps a removed link as history, so a page's past connections can be explained, while the live backlink list stops showing it.
- **Rules and edge cases:**
  1. Removing a link deletes it from the live graph and writes a removal record with actor and time.
  2. The removal record keeps the type and the context, so the reason survives.
  3. A backlink list shows only live links; the timeline shows the creation and the removal rows (HIS-300).
  4. Removing a link twice is one removal and a no-op.
  5. Removing a link never deletes either page.
  6. A removal record is deleted with the source page, and the target's timeline keeps a row saying the link was removed (HIS-323).
  7. A test asserts the live list shrinks and the record keeps the context.
- **Data:** `link_history` (id, from_note_id, to_note_id, type, context, action, actor, at).
- **API and events:** `DELETE /api/links/:id`; event `link.removed`.
- **UI:** removal action on a link row; timeline rows for creation and removal.
- **Repo placement:** `packages/core/src/links/history.ts` (new); handler under `apps/web/src/server/handlers/links/`.
- **Dependencies:** HIS-320, HIS-300, HIS-072.
- **Acceptance:**
  - [ ] The live backlink list stops showing the link.
  - [ ] The record keeps type and context.
  - [ ] A double removal is one removal.
  - [ ] Neither page is deleted.
- **Test plan:** unit tests over the removal; a record-content test; a double-removal test.
- **Sources:** none external.
- **Baseline:** [ ] Removing a link is not a row delete: the link rows are derived from block content and `rebuildWorkspacePageLinks` drops the row when the text no longer references the target, so the connection leaves no record anywhere.
- **Arabic and RTL:** The removal row is one Arabic-ready sentence; context keeps its own direction.

### HIS-322 Backlinks over time

- **Parent / sub-features:** parent HIS-320, children HIS-322.1 to HIS-322.2
- **What it does:** Lets a reader see how many pages pointed at this one over time, and which ones, without a list that only shows today.
- **Rules and edge cases:**
  1. The backlink panel shows live backlinks and a count of links added and removed in the last 90 days.
  2. The count is per direction: links pointing at this page and links from this page.
  3. A removed backlink appears in the timeline with the date and the actor, not in the live list.
  4. A backlink from a page the reader cannot read is absent from both list and count.
  5. The panel caps at 50 live rows and links to the full list (HIS-060).
  6. A page with no backlinks says so in one sentence rather than showing an empty table.
  7. A test asserts hidden backlinks do not affect the count and that removed ones leave the live list.
- **Data:** reads live links and `link_history`; no new table.
- **API and events:** `GET /api/pages/:id/backlinks`; no event.
- **UI:** backlink panel with the live list and the 90-day count.
- **Repo placement:** `packages/core/src/links/backlinks.ts` (new); handler `apps/web/src/server/handlers/pages/[id]/backlinks/route.ts` (new).
- **Dependencies:** HIS-320, HIS-321, COL-120, HIS-060.
- **Acceptance:**
  - [ ] Hidden backlinks are absent from list and count.
  - [ ] Removed backlinks leave the live list.
  - [ ] The count is per direction.
  - [ ] An empty panel shows one sentence.
- **Test plan:** unit tests per rule; an authorization test; a component test for the empty state.
- **Sources:** none external.
- **Baseline:** [~] A live backlinks list exists and is paged with the true total kept: `storedBacklinkPage` (`packages/db/src/repos/link-analytics.ts:164`, not page-links.ts, which holds `storedPageBacklinks` at :64) behind `GET /api/links/backlinks`, 500 per page grouped by source. What is missing is any history and any count over time.
- **Arabic and RTL:** Counts use Western digits with Arabic plural forms; page names keep their own direction.

### HIS-323 A link to a page that is gone

- **Parent / sub-features:** parent HIS-320, children HIS-323.1 to HIS-323.2
- **What it does:** States what happens to a link when its target is trashed, permanently deleted or moved out of reach.
- **Rules and edge cases:**
  1. A link to a trashed page stays and is marked as pointing at a trashed page; it becomes live again on restore.
  2. A link to a permanently deleted page becomes a broken link with the target name kept as text.
  3. A broken link offers one action: create a page with that name, or remove the link.
  4. A link to a page in a workspace the reader cannot read is shown as unreachable, with no name (COL-211).
  5. A broken link is counted in a page's link health line, not hidden.
  6. A restore of the target reconnects every broken link that pointed at it, by id.
  7. A test asserts a broken link keeps the name and reconnects by id after a restore.
- **Data:** target name snapshot on the link row; no new table.
- **API and events:** trash and delete paths update link state; event `link.broken`.
- **UI:** broken link row with the two actions; link health line on the page.
- **Repo placement:** `packages/core/src/links/health.ts` (new).
- **Dependencies:** HIS-320, HIS-001, COL-211, HIS-081.
- **Acceptance:**
  - [ ] A trashed target marks the link and restore revives it.
  - [ ] A deleted target keeps the name as text.
  - [ ] A broken link offers exactly two actions.
  - [ ] Reconnection happens by id.
- **Test plan:** unit tests per target state; a reconnect test; a component test for the two actions.
- **Sources:** none external.
- **Baseline:** [~] Broken and trashed targets are already classified and reported in aggregate: `storedLinkHealth` (`packages/db/src/repos/link-analytics.ts:174`) behind `GET /api/links/health`, and `packages/core/src/knowledge-graph/link-stats.ts`, which counts a link to a trashed page as `trashed` and a link that resolved to nothing as `unresolved` and keeps both in the counts. What is missing is per-link state in the reader, the two offered actions, and reconnection by id after a restore.
- **Arabic and RTL:** The broken-link label and actions are Arabic-ready; the kept name keeps its own direction.

### HIS-324 Links when a page is copied or moved

- **Parent / sub-features:** parent HIS-320, children HIS-324.1 to HIS-324.2
- **What it does:** States which links a copy carries and how a move changes a link's reach, so a copy does not silently multiply the graph.
- **Rules and edge cases:**
  1. A copy carries links from the copied page and does not copy inbound links.
  2. A copied page's links point at the same targets, and the copy is recorded as the new source.
  3. A copy into another workspace keeps cross-workspace links and marks them (HIS-311).
  4. A move keeps every link and changes only the source's workspace, so a link can become cross-workspace.
  5. A copy of a page that is a link target adds no backlinks to the original.
  6. A copy records its provenance link to the original as a `related` link with a stated context (COL-145).
  7. A test asserts inbound links are not copied and that a copy adds one provenance link.
- **Data:** none beyond existing tables.
- **API and events:** copy and move paths write links; no new event.
- **UI:** provenance link shown on the copied page.
- **Repo placement:** `packages/core/src/links/copy.ts` (new).
- **Dependencies:** HIS-320, HIS-311, COL-145, HIS-310.
- **Acceptance:**
  - [ ] Inbound links are not copied.
  - [ ] Outbound links are copied and point at the same targets.
  - [ ] A copy adds exactly one provenance link.
  - [ ] A move changes reach without dropping links.
- **Test plan:** unit tests for copy and move; a provenance test; a cross-workspace test.
- **Sources:** none external.
- **Baseline:** [~] No page copy path exists to state it: the only copy in the tree is `copyStoredPageBlock` (`packages/db/src/repos/blocks.ts:638`), which copies one block rather than a page. The outbound half is already a consequence of the derivation: links are rebuilt from block content by `rebuildWorkspacePageLinks`, so a copy that reproduced blocks would regenerate its outbound links on the next write and never touch inbound ones. What is missing is the rule and the place to keep it: `workspace_page_links` has no type, context or author column, so a provenance link has nothing to carry its stated context.
- **Arabic and RTL:** The provenance context is Arabic-ready; page names keep their own direction.

### HIS-325 Link history in export and repair

- **Parent / sub-features:** parent HIS-320, children HIS-325.1 to HIS-325.2
- **What it does:** Includes link history in an export and gives a repair pass that fixes links whose rows and targets disagree.
- **Rules and edge cases:**
  1. An export includes live links with type and context, and removed links with their removal time in a separate section.
  2. A backup includes live links and the link history table.
  3. A repair pass finds links whose target id does not exist and marks them broken rather than deleting them.
  4. A repair pass finds duplicate links of the same type and keeps the older one, recording the merge.
  5. A repair pass runs on demand and is bounded per run, logging what it changed (HIS-205 pattern).
  6. A repair never invents a link and never changes a context string.
  7. A test asserts the repair marks rather than deletes, and keeps the older duplicate with a merge record.
- **Data:** link history table; no new table.
- **API and events:** `POST /api/links/repair`; event `links.repaired` with counts.
- **UI:** a repair action in settings with the counts it changed.
- **Repo placement:** `packages/core/src/links/repair.ts` (new); export module in `apps/web/src/server/handlers/`.
- **Dependencies:** HIS-320, HIS-321, HIS-050, HIS-205.
- **Acceptance:**
  - [ ] The export separates live and removed links.
  - [ ] A backup carries the link history.
  - [ ] Repair marks broken links instead of deleting.
  - [ ] A duplicate merge keeps the older link and records it.
- **Test plan:** unit tests per repair case; an export test; a bounded-run test.
- **Sources:** none external.
- **Baseline:** [~] The nearest thing to a repair already runs on every write: `rebuildWorkspacePageLinks` regenerates the whole graph from block content from the page, block, graph, bulk and import paths, so a stale or missing row is corrected wholesale. It cannot do what this entry asks: a link whose target id no longer exists is dropped rather than marked broken, and duplicate links are not merged, because the row is derived rather than inspected. Link history is absent from export and backup, as stated.
- **Arabic and RTL:** Export section headings are Arabic-ready; context strings keep their own direction.
