# 05.01 Linking and knowledge

**Status:** reachable - `apps/web/app/canvas/page.tsx` exists and the import graph reaches it; `apps/web/tests/dom/search-page-marks.test.tsx` imports it; not driven in a browser.

The Obsidian side of the spec: notes that link to each other, a graph, a canvas, properties, daily notes, search operators and a plain files escape hatch. Source for this area is Obsidian's public help and developer documentation (https://help.obsidian.md, https://docs.obsidian.md) and the open JSON Canvas format (https://jsoncanvas.org), as recorded in the research files cited per entry. Obsidian is closed source, so entries describe behavior only, written fresh for Learning HUB.

Merge note: several entries in this file are now forwarding notes because their subject moved to a dedicated file in this folder or to the pages folder. The live specifications are 05.02 (canvas boards, KNW-060 to KNW-079), 05.03 (graph view, KNW-080 to KNW-094), 05.04 (embeds, KNW-120 to KNW-128), 04.02 (tags PGS-050, search operators PGS-041) and 04.04 (quick switcher PGS-063). Forwarding notes are kept so old references resolve and are not counted as features.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- Wikilink parsing and backlink extraction on note strings (`wikilinkParse`, `extractBacklinks` in `packages/core/src/notes.ts`) and a backlinks panel on the notes page.
- A knowledge graph of learning concepts with a prerequisite DAG and a cycle safe linker (`apps/web/app/graph`, `packages/core/src/knowledge-graph` with `willCreateCycle`, `topologicalSort`, `evaluateRemedialPause`). It is not a graph of note links.
- A freeform canvas page with draggable cards and edges, stored through `/api/canvas` (`apps/web/app/canvas/page.tsx`). It is not the JSON Canvas format.
- Global search with an optional AI keyword planner (`apps/web/app/search`, `/api/search/nl`).
- A `note_links` table (`packages/db/src/schema.ts` line 61) with `from_note_id`, `to_note_id`, `type` and a `context` string that records why the connection matters.
- No properties on notes, no tag registry, no daily notes, no link previews, no unlinked mentions, no transclusion and no vault import.

### KNW-001 [ ] Link index

- **Parent / sub-features:** parent area 05. Children KNW-001.1 to KNW-001.4.
- **What it does:** A table of every reference between pages and blocks, built from inline refs rather than parsing text at read time. It powers backlinks, the graph, rename safety, embeds and permission safe search.
- **Rules and edge cases:**
  1. The index is maintained on every block write in the same transaction, so a reader never sees a link that the writer already removed.
  2. An unresolved target is stored as a row with a null resolved id and the typed target text, so a broken link is a first class record (see KNW-087).
  3. One link row per occurrence, so a page mentioning another page five times has five rows and the backlinks panel can show each context.
  4. A rebuild command recomputes the index from blocks and reports differences, and a nightly check runs it against a copy and logs drift.
  5. Backlink lookup for a page with 5,000 incoming links returns the first page of results in under 50 ms on the reference profile.
  6. Deleting a page leaves inbound links as unresolved rows rather than dropping them, so restoring the page restores the links with no action.
  7. The index never stores titles, only ids and typed text, because a stored title goes stale and a stored title also leaks a title across permissions.
- **Data:** `links(source_page_id, source_block_id, target_page_id, target_block_id?, target_heading?, kind, raw_target, created_at)` with indexes on both ends. New migration, number assigned at implementation.
- **API and events:** `GET /api/links?target=`, `POST /api/links/rebuild`; emits `link.created`, `link.removed`.
- **UI:** no direct UI; the backlinks panel, the graph and the embed resolver read it.
- **Repo placement:** maintenance in `packages/db/src/repos/links.ts` (new), parser reuse of `extractBacklinks` in `packages/core/src/notes.ts` (exists), tests `packages/db/tests/links-index.test.ts` (new).
- **Dependencies:** BLK-024, PGS-001.
- **Acceptance:**
  - [ ] Editing a block that adds a mention adds one row, and removing it removes the row, verified by replaying 1,000 random edits against a from scratch recomputation.
  - [ ] A rebuild reports differences on a deliberately corrupted index.
  - [ ] A page with 5,000 incoming links returns its first page in under 50 ms.
  - [ ] Deleting and restoring a page restores its inbound links.
- **Test plan:** randomized edit replay test; rebuild drift test; latency benchmark; delete and restore test.
- **Sources:** `../research/obsidian-inventory-01-links.md` (links as first class records, verified).
- **Baseline:** [~] `extractBacklinks` parses note strings and `note_links` stores typed links with a context, but there is no block level index, no unresolved rows and no rebuild.
- **Arabic and RTL:** Target text is stored as typed, so an Arabic wikilink target keeps its characters. Resolution matches Arabic titles with the same folding as search, and the raw target is displayed in its own direction.

### KNW-002 [ ] Backlinks panel

- **Parent / sub-features:** parent KNW-001. Children KNW-002.1 to KNW-002.3.
- **What it does:** For the open page, linked mentions with the surrounding block text, grouped by source page and collapsible with a count. Unlinked mentions are plain text that matches the page title or an alias, each with a link action.
- **Rules and edge cases:**
  1. Hovering a mention shows its context, and clicking jumps to the block with a highlight that fades after two seconds.
  2. Unlinked mention search is debounced at 250 ms and capped at 200 results, with the cap stated when reached.
  3. Aliases are included in unlinked mentions, and converting an alias mention writes a link whose display text is the alias.
  4. The panel follows the active tab, so two tabs on different pages show different backlinks, and a pinned backlinks tab stays on its page.
  5. Files or pages matching an exclusion pattern never appear under unlinked mentions, and they still appear under linked mentions when an explicit link exists.
  6. The four display options (collapse results, show more context, sort order, filter field) are stored per user and apply to every page.
  7. A mention whose source block was deleted disappears on the next render without a refresh, because the index row is removed with the block.
- **Data:** derived from `links`; display options in the settings store.
- **API and events:** `GET /api/links/backlinks?page=` with pagination and a `filter` parameter using the search syntax.
- **UI:** a collapsible panel with two sections, per source page grouping, a context snippet, and a filter field.
- **Repo placement:** `apps/web/src/components/BacklinksPanel.tsx` (new), tests `apps/web/tests/backlinks-panel.test.ts` (new).
- **Dependencies:** KNW-001, KNW-031.
- **Acceptance:**
  - [ ] Hovering shows context and clicking highlights the block.
  - [ ] Unlinked mentions cap at 200 and state the cap.
  - [ ] An alias mention converts to a link with the alias as display text.
  - [ ] The filter uses the search syntax, not a plain substring.
- **Test plan:** UI test for grouping and filter; alias conversion test; two tab test; exclusion pattern test.
- **Sources:** `../research/obsidian-inventory-01-links.md` (backlinks pane, unlinked mentions and display controls, verified).
- **Baseline:** [~] a backlinks panel exists on the notes page reading string parsed backlinks; there is no unlinked mention search, alias support or per user display options.
- **Arabic and RTL:** The panel follows the interface direction, mention text renders in its own direction, and the match highlight is drawn on the original characters rather than the folded form.

### KNW-003 [ ] Hover preview

- **Parent / sub-features:** parent KNW-001. Children KNW-003.1 to KNW-003.2.
- **What it does:** Holding Ctrl or Cmd, or long pressing on touch, over a link shows a read only preview of the target page or block. The preview reuses the link resolver and renders a bounded excerpt.
- **Rules and edge cases:**
  1. The preview opens after a 250 ms dwell and closes on Escape, on pointer leave, or on scroll.
  2. A preview never traps focus: the popover is not focusable and the link keeps focus, so Tab continues past it.
  3. A keyboard path exists through a "preview" command that opens the preview for the focused link and closes it with Escape.
  4. The preview shows at most the first 400 characters plus the title, and it renders text only with no scripts and no embedded media.
  5. A preview of a page the viewer cannot read is never requested, because the link row would not exist for that viewer.
  6. The preview cache is keyed by target id and modification time, so an edit made a moment earlier is reflected.
  7. A preview of an unresolved link shows the typed target and a create action, which is the same affordance as KNW-087.
- **Data:** none stored; an in memory cache per session.
- **API and events:** `GET /api/pages/[id]/preview?q=` (shared with PGS-069).
- **UI:** a popover with a title, an excerpt and a metadata line, positioned to stay inside the viewport.
- **Repo placement:** `apps/web/src/components/LinkPreview.tsx` (new), tests `apps/web/tests/link-preview.test.ts` (new).
- **Dependencies:** KNW-001, PGS-069.
- **Acceptance:**
  - [ ] The preview opens after the dwell and closes on Escape, leave and scroll.
  - [ ] The popover never takes focus.
  - [ ] No preview request is made for a denied target.
  - [ ] An edit is reflected on the next preview.
- **Test plan:** timing test for the dwell; focus test; cache invalidation test.
- **Sources:** `../research/obsidian-inventory-01-links.md` (page preview behavior and the modifier requirement, verified).
- **Baseline:** [~] `ItemPreviewModal.tsx` provides a modal preview for other content; there is no hover preview on links.
- **Arabic and RTL:** The popover follows the interface direction while the excerpt keeps the target's direction, and the position mirrors so it does not cover the link in RTL.

### KNW-004 [ ] Rename and move safety

- **Parent / sub-features:** parent KNW-001. Children KNW-004.1 to KNW-004.2.
- **What it does:** Because links point at ids, a rename never breaks a link, and titles resolve at render time. Moving a page across workspaces rewrites links into an external link form with a notice.
- **Rules and edge cases:**
  1. Rename updates zero link rows, because the index stores ids; the display title is read from the target at render.
  2. A cross workspace move is blocked when it would expose a title to a wider audience, and the block names the audience.
  3. A move within a workspace keeps every link intact and changes only the breadcrumb and the tree position.
  4. A rename that collides with a sibling is allowed (PGS-001 rule 2), and the link display resolves the ambiguity by showing the full path in a tooltip.
  5. Markdown export writes the current title as the link text, so an export is readable even though the id is authoritative internally.
  6. An undo of a rename restores the previous title with no link work, which is one write.
  7. A link whose target moved to another workspace renders as an external link with the workspace name, and it is not clickable across the boundary.
- **Data:** none new.
- **API and events:** rename uses `PATCH /api/pages/[id]`; emits `page.renamed`.
- **UI:** a rename field with no warning dialog by default, because no links break; a cross workspace move shows the audience block.
- **Repo placement:** `packages/core/src/links/rename.ts` (new), tests `packages/core/tests/rename-safety.test.ts` (new).
- **Dependencies:** KNW-001, PGS-021, PGS-005.
- **Acceptance:**
  - [ ] A rename changes no link rows.
  - [ ] A cross workspace move that widens the audience is blocked with the audience named.
  - [ ] An export writes current titles as link text.
  - [ ] A cross workspace link renders as external and is not clickable.
- **Test plan:** rename test asserting zero row writes; audience block test; export text test.
- **Sources:** `../research/obsidian-inventory-01-links.md` (rename rewrites links by name, verified; this spec chooses ids instead and states the difference).
- **Baseline:** [ ] no page rename or move exists.
- **Arabic and RTL:** Titles render in their own direction after a rename, and the tooltip path bidi isolates each title inside the separators.

### KNW-005 [ ] Transclusion (merged)

- **Parent / sub-features:** parent area 05. Superseded by KNW-120 to KNW-128.
- **What it does:** This entry is closed as a separate feature. The embed and transclusion behavior it described is specified in 05.04: KNW-120 (embed block and resolution), KNW-121 (targets), KNW-122 (cycles and depth), KNW-123 (media sizing), KNW-124 (views, canvases, mind maps), KNW-125 (permissions), KNW-126 (conversion and undo), KNW-127 (export and print) and KNW-128 (accessibility).
- **Rules and edge cases:**
  1. Implement the nine target entries; do not implement a second embed surface.
  2. The shared implementation with the synced block (BLK-061) is carried by KNW-120 rule 1 and BLK-061.
  3. The cycle detection it mentioned is carried by KNW-122.
  4. The Markdown syntax import and export it mentioned is carried by KNW-126 and KNW-127.
  5. This entry adds no acceptance criteria of its own and is not counted as a feature.
  6. A reference to KNW-005 resolves here and forwards to the target ids.
  7. If the target entries are renumbered, update this note in the same change.
- **Data:** none. See the target entries.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** none.
- **Dependencies:** KNW-120.
- **Acceptance:**
  - [ ] No code is written against KNW-005 directly.
  - [ ] Every reference to KNW-005 resolves to this note.
- **Test plan:** none; this is a bookkeeping entry.
- **Sources:** not applicable; sources are recorded on the target entries.
- **Baseline:** [ ] no embed exists; the target entries cover the work.
- **Arabic and RTL:** Not applicable; KNW-128 owns direction behavior for embeds.

## Graph

### KNW-010 [ ] Note graph view (merged)

- **Parent / sub-features:** parent area 05. Superseded by KNW-080 to KNW-094.
- **What it does:** This entry is closed as a separate feature. The graph is specified in 05.03: KNW-080 (data contract), KNW-081 (filters), KNW-082 (groups and colors), KNW-083 (display), KNW-084 (layout and forces), KNW-085 (local graph), KNW-086 (time-lapse), KNW-087 (orphans and unresolved), KNW-088 (node actions), KNW-089 (saved views), KNW-090 (list view and accessibility), KNW-091 (export), KNW-092 (performance), KNW-093 (course mind map) and KNW-094 (states).
- **Rules and edge cases:**
  1. Implement the target entries; do not implement a second graph surface.
  2. The 5,000 node render target it stated is carried by KNW-092.
  3. The accessible list alternative it stated is carried by KNW-090.
  4. The time-lapse it stated is carried by KNW-086.
  5. The merge with the learning concept graph it stated is carried by KNW-093 and the kind filter in KNW-081.
  6. This entry adds no acceptance criteria of its own and is not counted as a feature.
  7. A reference to KNW-010 resolves here and forwards to the target ids.
- **Data:** none. See the target entries.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** none.
- **Dependencies:** KNW-080.
- **Acceptance:**
  - [ ] No code is written against KNW-010 directly.
  - [ ] Every reference to KNW-010 resolves to this note.
- **Test plan:** none; this is a bookkeeping entry.
- **Sources:** not applicable; sources are recorded on the target entries.
- **Baseline:** [~] `apps/web/app/graph/page.tsx` exists; the target entries cover the work.
- **Arabic and RTL:** Not applicable; KNW-083 and KNW-090 own direction behavior for the graph.

## Canvas

### KNW-020 [~] JSON Canvas format support

- **Parent / sub-features:** parent area 05. Children KNW-020.1 to KNW-020.3.
- **What it does:** The board file format follows the open JSON Canvas 1.0 shape: nodes of type text, file, link and group with positions, sizes and colors, and edges with sides, arrowheads, labels and colors. Import and export use `.canvas` files, and the current canvas data migrates into the format. Board behavior inside the editor is 05.02.
- **Rules and edge cases:**
  1. A `.canvas` file exported by another tool imports with the same layout, checked against fixtures committed to the test suite.
  2. Export then import is lossless for supported fields and keeps unknown fields verbatim, so a round trip through Learning HUB does not strip another tool's extensions.
  3. The format version is recorded on import, and a file with an unknown major version is refused with the version stated rather than partially imported.
  4. Node ids from the file are preserved when they do not collide, and a colliding id gets a suffix with a report entry, because two tools can both start at "1".
  5. Coordinates are stored in the file's own units and converted to the board's world units on import, with the conversion factor stated in the report.
  6. An edge referencing a missing node is dropped with a report entry, never silently kept as a dangling reference.
  7. A file over 20 MB or over 5,000 nodes is refused with the measured size, matching the board read only limit in KNW-076.
- **Data:** the board stores the format's node and edge shapes inside the existing `canvases.items` and `canvases.edges` JSON columns plus a `format_version` column. New migration, number assigned at implementation.
- **API and events:** `POST /api/canvas/import`, `GET /api/canvas/[id]/export?format=canvas`.
- **UI:** import from a file drop or picker with a report, and export in the export dialog from KNW-074.
- **Repo placement:** validators `packages/core/src/canvas/format.ts` (new), migration of existing rows in `packages/db/src/migrations` (new), tests `packages/core/tests/canvas-format.test.ts` (new).
- **Dependencies:** KNW-060, KNW-066.
- **Acceptance:**
  - [ ] A fixture file from another tool imports with identical layout.
  - [ ] A round trip keeps unknown fields byte for byte.
  - [ ] An unknown major version is refused with the version named.
  - [ ] A colliding node id gets a suffix and a report entry.
- **Test plan:** fixture round trip tests for three files including one with unknown fields; version refusal test; id collision test.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` (open format node and edge shapes, verified).
- **Baseline:** [~] `apps/web/app/canvas/page.tsx` stores `{id, kind, text, x, y, w}` items and `{id, from, to, label}` edges, which is not the open format.
- **Arabic and RTL:** The format carries text without direction, so an Arabic card keeps its characters and its direction is derived on render. Node coordinates are left origin in the format and stay so, which keeps a shared file identical for both readers.

## Properties, tags, daily notes

### KNW-030 [ ] Tags (merged)

- **Parent / sub-features:** parent area 05. Superseded by PGS-050.
- **What it does:** This entry is closed as a separate feature. The tag registry, nesting, rename and merge, and the tag pane are specified in PGS-050 in the pages folder, with the search surface rules in PGS-041.
- **Rules and edge cases:**
  1. Implement PGS-050; do not implement a second tag registry.
  2. The Arabic tag rule it stated is carried by PGS-050 rule 4.
  3. The rename and merge transaction rule is carried by PGS-050 rule 2.
  4. The nested display rule is carried by PGS-050 rule 3.
  5. This entry adds no acceptance criteria of its own and is not counted as a feature.
  6. A reference to KNW-030 resolves here and forwards to PGS-050.
  7. If PGS-050 is renumbered, update this note in the same change.
- **Data:** none. See PGS-050.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** none.
- **Dependencies:** PGS-050.
- **Acceptance:**
  - [ ] No code is written against KNW-030 directly.
  - [ ] Every reference to KNW-030 resolves to this note.
- **Test plan:** none; this is a bookkeeping entry.
- **Sources:** not applicable; sources are recorded on PGS-050.
- **Baseline:** [~] notes and cards carry free text tags; PGS-050 covers the work.
- **Arabic and RTL:** Not applicable; PGS-050 owns direction behavior for tags.

### KNW-031 [ ] Aliases and properties as frontmatter

- **Parent / sub-features:** parent KNW-001. Children KNW-031.1 to KNW-031.3.
- **What it does:** A page's properties export and import as YAML frontmatter, and the `aliases`, `tags` and `cssclasses` conventions are honored so a page moves between Learning HUB and an Obsidian style vault without hand editing.
- **Rules and edge cases:**
  1. Frontmatter round trips for supported property types, and an unsupported YAML key is preserved as a text property with its original key name.
  2. `aliases` is a YAML list and feeds the alias index, so an alias typed in frontmatter appears in link pickers and unlinked mention search.
  3. `tags` accepts a list or a space separated string, because both forms exist in the wild, and both normalize to the same tag set.
  4. `cssclasses` is preserved but has no styling effect in the first version, and the import report says so rather than implying support.
  5. A frontmatter block that fails to parse is kept verbatim as a code block at the top of the page with a warning, so nothing is lost.
  6. Duplicate keys in one frontmatter block keep the last value with a warning naming the key.
  7. Dates in frontmatter are read in ISO form and in the vault's locale form, and an ambiguous value such as 03/04 is read as day first with a warning, never silently as month first.
- **Data:** properties on the page (PGS-010); no new table.
- **API and events:** the import and export handlers from PGS-100 and PGS-106 call the YAML reader and writer.
- **UI:** a properties panel that shows a "from frontmatter" marker on imported keys, and an import report line for every conversion.
- **Repo placement:** `packages/core/src/import/yaml.ts` (new), tests `packages/core/tests/yaml-round-trip.test.ts` (new).
- **Dependencies:** PGS-010, PGS-100, PGS-106, KNW-002.
- **Acceptance:**
  - [ ] A round trip of a fixture vault preserves every supported property.
  - [ ] An unsupported key survives as a text property with its name.
  - [ ] `tags` accepts both list and space separated forms.
  - [ ] An ambiguous date is read day first with a warning.
- **Test plan:** round trip fixtures from three real vaults; ambiguous date test; duplicate key test.
- **Sources:** `../research/obsidian-inventory-06-properties.md` (properties and YAML frontmatter, verified), `../research/obsidian-inventory-01-links.md` (aliases, verified).
- **Baseline:** [ ] notes have a `fields` JSON column and a supertag, with no YAML read or write.
- **Arabic and RTL:** Arabic property values and aliases keep their characters, the YAML writer escapes them safely, and an Arabic alias is indexed with the same folding as search.

### KNW-032 [ ] Daily notes and periodic notes

- **Parent / sub-features:** parent PGS-006. Children KNW-032.1 to KNW-032.4.
- **What it does:** A command opens or creates today's page from a template in a Daily collection. Weekly and monthly pages roll up from the days, and a calendar picker shows which days have notes.
- **Rules and edge cases:**
  1. Creating today's note twice opens the same page, keyed by the date and the collection, so a double command cannot create a duplicate.
  2. The day boundary is a setting with a default of 04:00, because many students study past midnight and a 00:00 boundary splits one session into two notes.
  3. A weekly page lists its days with their first heading and a link, and it regenerates its list on open rather than storing a copy.
  4. A monthly page aggregates counts (notes written, tasks completed, review cards) and links to the weeks.
  5. The template can pull yesterday's unfinished to-dos into today under a "carried over" heading, and a carried item keeps a link to its original day.
  6. A day with no note shows as empty in the picker, and clicking it offers to create one from the template rather than creating silently.
  7. A note created for a past date uses that date's calendar day, including the day boundary rule, so a note for the 3rd is not filed under the 4th.
- **Data:** `daily_notes(date, collection_id, page_id)`; the collection and template are settings. New migration, number assigned at implementation.
- **API and events:** `POST /api/daily/open` with `{date}`; emits `daily.opened`.
- **UI:** a calendar picker with dots for days that have notes, a today command, and a carried over section.
- **Repo placement:** `packages/core/src/daily/index.ts` (new), page `apps/web/app/journal/page.tsx` (exists, extend), tests `packages/core/tests/daily-notes.test.ts` (new).
- **Dependencies:** PGS-006, PGS-001, TSK-001.
- **Acceptance:**
  - [ ] Opening today twice yields one page.
  - [ ] The 04:00 boundary files a 02:00 note under the previous day.
  - [ ] A weekly page regenerates its list on open.
  - [ ] A carried over task keeps a link to its original day.
- **Test plan:** boundary tests at 03:59 and 04:01; duplicate creation test; weekly regeneration test.
- **Sources:** `../research/obsidian-inventory-09-daily-notes.md` (daily notes, verified; periodic variants listed as unknown there, so the weekly and monthly rules are our own design).
- **Baseline:** [~] `apps/web/app/journal` exists as a journal page; there is no daily collection, template or day boundary rule.
- **Arabic and RTL:** Dates follow the workspace calendar, including Hijri, the day boundary uses the workspace time zone (Africa/Cairo for the reference user), and the picker follows the interface direction with week start from settings.

### KNW-033 [ ] A view over pages

- **Parent / sub-features:** parent KNW-033. Children KNW-033.1 to KNW-033.2.
- **What it does:** A view over all pages, or a folder or tag scope, with their properties as columns, without creating a separate database. It reuses the database query engine and view layouts.
- **Rules and edge cases:**
  1. Saving such a view creates a linked view, not a copy, so a later page edit shows in the view.
  2. The scope selector offers all pages, a parent subtree, a tag and a saved search, and the active scope is stated in the view header.
  3. A page with no value for a column shows an empty cell, and an empty cell is distinct from an empty string, which is shown as a quoted empty value in the cell tooltip.
  4. Columns come from the properties that exist in the scope, ordered by frequency, and a user can pin columns to a fixed order.
  5. A view over 10,000 pages paginates at 50 rows and states the total, and sorting is done by the query engine rather than in the client.
  6. A page the viewer cannot read never appears, and the total count excludes it, so a count cannot be used to infer a hidden page.
  7. The view is read only for pages: a cell edit writes the page property through PGS-010, and a page's body is never editable from the view.
- **Data:** view rows use the databases lane tables with a `source: 'pages'` marker.
- **API and events:** `POST /api/views` with the scope; queries go through the existing engine.
- **UI:** a table view with scope chips, column pinning and a row open action.
- **Repo placement:** `packages/core/src/views/pages-source.ts` (new), tests `packages/core/tests/views-pages-source.test.ts` (new).
- **Dependencies:** DBS-095, DBS-003, PGS-010, PGS-021.
- **Acceptance:**
  - [ ] Saving creates a linked view, not a copy.
  - [ ] An empty cell is distinguishable from an empty string.
  - [ ] A denied page never appears and is excluded from the total.
  - [ ] A cell edit writes the page property.
- **Test plan:** linked view test; empty versus empty string test; permission count test.
- **Sources:** `../research/obsidian-inventory-07-bases.md` (Bases as a view over notes, verified).
- **Baseline:** [ ] no views exist.
- **Arabic and RTL:** Column headers and values render in their own direction, numeric columns align to the reading start, and dates follow the workspace calendar.

## Search

### KNW-040 [ ] Search operators, closed in favour of the page lane

- **Parent / sub-features:** parent PGS-040. Superseded by PGS-041.
- **What it does:** This entry is closed as a separate feature. The operator grammar, the AST, the error positions and the saved searches are specified in PGS-041 in the pages folder.
- **Rules and edge cases:**
  1. Implement PGS-041; do not implement a second parser.
  2. The tag operator descendant rule it stated is carried by PGS-041 rule 2.
  3. The 50 query test table is carried by PGS-041 test plan.
  4. The Arabic normalization requirement is carried by PGS-040 rule 2.
  5. The AI planner advisory rule is carried by PGS-070.
  6. This entry adds no acceptance criteria of its own and is not counted as a feature.
  7. A reference to KNW-040 resolves here and forwards to PGS-041.
- **Data:** none. See PGS-041.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** none.
- **Dependencies:** PGS-041.
- **Acceptance:**
  - [ ] No code is written against KNW-040 directly.
  - [ ] Every reference to KNW-040 resolves to this note.
- **Test plan:** none; this is a bookkeeping entry.
- **Sources:** not applicable; sources are recorded on PGS-041.
- **Baseline:** [~] `apps/web/app/search/page.tsx` and `recent-searches.ts` exist; PGS-041 covers the work.
- **Arabic and RTL:** Not applicable; PGS-040 and PGS-041 own direction behavior.

### KNW-041 [ ] Quick switcher, closed in favour of the page lane

- **Parent / sub-features:** parent KNW-001. Superseded by PGS-053, the page lane forwarding entry, which forwards to PGS-063 and PGS-064.
- **What it does:** This entry is closed as a separate feature, and it is not a second forwarding note. The switcher belongs to the page lane: PGS-053 is the single forwarding entry for it, PGS-063 specifies jump by title and alias, PGS-064 specifies create from a query, and PGS-060 to PGS-073 specify the palette that hosts both.
- **Rules and edge cases:**
  1. Implement PGS-053 and the entries it forwards to; do not implement a second switcher.
  2. PGS-053 is the only forwarding entry for the switcher, so this lane keeps no parallel copy of its rules and this note does not restate them.
  3. A reference to KNW-041 resolves here and then to PGS-053, which forwards to PGS-063 and PGS-064.
  4. The 100 ms open budget is carried by PGS-072 and is not restated here.
  5. The recent pages list is carried by PGS-091.
  6. This entry adds no acceptance criteria of its own and is not counted as a feature.
  7. If PGS-053 is renumbered, update this note in the same change.
- **Data:** none. See PGS-053.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** none.
- **Dependencies:** PGS-053.
- **Acceptance:**
  - [ ] No code is written against KNW-041 directly.
  - [ ] Every reference to KNW-041 resolves to this note.
- **Test plan:** none; this is a bookkeeping entry.
- **Sources:** not applicable; sources are recorded on the target entries.
- **Baseline:** [~] `CommandPalette.tsx` exists; the target entries cover the work.
- **Arabic and RTL:** Not applicable; the target entries own direction behavior.

## Vault, plugins and publish

### KNW-050 [ ] Plain files vault mirror

- **Parent / sub-features:** parent area 05. Children KNW-050.1 to KNW-050.3.
- **What it does:** Optionally mirror a workspace to a folder of Markdown and asset files in both directions, so other tools (an editor, git) can work with the content. It is off by default and states plainly that mirrored content leaves the encrypted store.
- **Rules and edge cases:**
  1. Enabling the mirror requires an explicit acknowledgement that content will exist as plain files, and the acknowledgement text is not skippable.
  2. File names come from titles with a stable sanitizer and a content id suffix on collision, so a rename does not break the mirror's identity mapping.
  3. A state file records the last synced hash per page, so deletions are detected rather than re-created.
  4. A conflict produces a `.conflict` copy of the losing side and never overwrites, and the conflict is listed in the sync log.
  5. A file changed outside the app is imported on the next scan, and a file deleted outside the app marks its page for review rather than deleting it.
  6. The mirror never writes a file outside its configured folder, and a symlink inside the folder is skipped with a warning, so a mirror cannot be used to escape its directory.
  7. Attachments over 50 MB are not mirrored, and the report lists them, so the mirror does not silently omit large media without a record.
- **Data:** `vault_mirror_config(workspace_id, folder, enabled, state_file_path)` and a state file on disk with per page hashes. New migration, number assigned at implementation.
- **API and events:** `POST /api/vault/mirror/scan`; emits `mirror.conflict`.
- **UI:** a settings section with the folder picker, the acknowledgement, a scan action and a conflict list.
- **Repo placement:** `packages/core/src/vault/mirror.ts` (new), tests `packages/core/tests/vault-mirror.test.ts` (new).
- **Dependencies:** PGS-106, BLK-009, KNW-031.
- **Acceptance:**
  - [ ] The acknowledgement is required before the mirror starts.
  - [ ] A conflict produces a `.conflict` copy and never overwrites.
  - [ ] A symlink inside the folder is skipped with a warning.
  - [ ] Attachments over 50 MB are listed as not mirrored.
- **Test plan:** two way sync test with external edits and deletions; symlink escape test; conflict test.
- **Sources:** `../research/obsidian-inventory-05-sync.md` (plain file vault model, comparison only), `../research/obsidian-inventory-15-importer.md` (file structure, verified).
- **Baseline:** [ ] no mirror exists.
- **Arabic and RTL:** Arabic titles become file names with Arabic characters preserved, and the mirror writes a `direction` key in frontmatter so a re-import restores it.

### KNW-051 [ ] Vault import

- **Parent / sub-features:** parent PGS-100. Children KNW-051.1 to KNW-051.3.
- **What it does:** Import a folder as a workspace: pages, folders as parents, wikilinks to refs, embeds, callouts, frontmatter to properties, attachments to assets, canvas files and daily notes.
- **Rules and edge cases:**
  1. A fixture folder of 500 notes imports with a report of unsupported syntax, and the report is grouped by syntax kind with counts.
  2. Links resolve by path first, then by file name, then by alias, and an unresolved link becomes an unresolved link record rather than plain text.
  3. The import can be cancelled with no partial state, because it runs as a job with chunks (PGS-105).
  4. Callouts become callout blocks with their type and title preserved, and an unknown callout type becomes a plain callout with the type in the title.
  5. A `.canvas` file becomes a board through the format importer in KNW-020, with the same report entries.
  6. Daily notes map to the daily collection only when the file name matches the configured date format, otherwise they import as ordinary pages with a note.
  7. Attachments import into assets and are referenced by id, and a duplicate attachment (same hash) is stored once and reported as deduplicated.
- **Data:** none beyond PGS-100.
- **API and events:** uses the import job endpoints from PGS-100 and PGS-105.
- **UI:** the import wizard from PGS-103 with a vault specific step for date format and attachment handling.
- **Repo placement:** `packages/core/src/import/vault.ts` (new), tests `packages/core/tests/import-vault.test.ts` (new).
- **Dependencies:** PGS-100, KNW-031, KNW-020.
- **Acceptance:**
  - [ ] 500 notes import with a grouped report.
  - [ ] Unresolved links become unresolved link records.
  - [ ] A cancelled import leaves no partial state.
  - [ ] Duplicate attachments are stored once and reported.
- **Test plan:** fixture folder test; cancellation test; hash dedupe test.
- **Sources:** `../research/obsidian-inventory-15-importer.md` (vault import, verified).
- **Baseline:** [ ] no vault import exists.
- **Arabic and RTL:** Arabic file names and titles import as Unicode without transliteration, and daily note date matching accepts the Arabic date format when configured.

### KNW-052 [ ] Plugin workspace APIs

- **Parent / sub-features:** parent area 07. Children KNW-052.1 to KNW-052.3.
- **What it does:** Extend the plugin contract with workspace APIs (block types, widgets, property types and commands) behind permissions, and an install screen that lists the permissions a plugin requests.
- **Rules and edge cases:**
  1. A plugin declares the capabilities it needs, and an undeclared capability call fails with a typed error rather than succeeding silently.
  2. A plugin can register a block type, a widget, a property type and commands, and each registration is namespaced by the plugin id so two plugins cannot collide.
  3. A failing plugin is isolated: its error is caught, its UI shows an error state, and the rest of the app keeps working.
  4. The install screen shows the requested capabilities in plain language before install, and an update that adds a capability requires a new confirmation.
  5. A plugin cannot read a page the user cannot read, and the permission check happens in the host API rather than in the plugin.
  6. Uninstalling a plugin keeps the data its block types created, shown as an unknown block placeholder, so removing a plugin never destroys content.
  7. A plugin cannot open a network connection to a host it did not declare, and a declared host is shown in the install screen.
- **Data:** `plugins(id, name, version, capabilities JSON, enabled)`; block data stays in the page body. New migration, number assigned at implementation.
- **API and events:** the plugin host exposes registration and data APIs; emits `plugin.installed`, `plugin.failed`.
- **UI:** an install screen with a capability list, a plugins settings page with enable and disable, and an error state per plugin.
- **Repo placement:** `packages/core/src/plugin.ts` (exists, extend), `plugin-loader.ts` (exists, extend), tests `packages/core/tests/plugin-capabilities.test.ts` (new).
- **Dependencies:** existing plugin system, PGS-021.
- **Acceptance:**
  - [ ] An undeclared capability call fails with a typed error.
  - [ ] Two plugins cannot collide on a registration name.
  - [ ] Uninstalling keeps the data behind unknown block placeholders.
  - [ ] An update that adds a capability asks again.
- **Test plan:** capability enforcement test per API; collision test; uninstall data retention test.
- **Sources:** `../research/obsidian-inventory-03-plugins.md` (plugin model, verified at the claim level), repo `packages/core/src/plugin.ts` (verified).
- **Baseline:** [~] `plugin.ts`, `plugin-loader.ts`, `apps/web/src/lib/plugins.ts` and `docs/plugins.md` exist with no capability model.
- **Arabic and RTL:** Capability descriptions are localized, plugin provided block types inherit the page direction, and a plugin cannot force a direction on user content.

## Research input

`../research/obsidian-inventory-01-links.md` (links, backlinks, embeds, aliases; fetched 2026-11-29) is the detailed source for KNW-001 to KNW-004. Its inferred and unknown items are not requirements until promoted here with a test: recursive sibling lookup, cross tool block incompatibility and persisted unresolved node records stay proposals.

`../research/obsidian-inventory-02-canvas.md` is the detailed source for the format entry KNW-020. Group membership rule, saved z-order mutation, duplicate suppression and export privacy are proposals or unknowns there and stay so until promoted with a test in 05.02.

`../research/obsidian-inventory-04-graph.md` is the source for the graph file 05.03. Layout, storage and traversal architecture there are proposals, not observed behavior, and unresolved target node behavior is inferred or unknown.

`../research/obsidian-inventory-08-search.md` informs the search requirements carried by PGS-040 and PGS-041, including the existing Arabic aware search. Content search and path matching stay distinct features, and indexing of attachment contents is not established by the source, so it is not assumed.

`../research/logseq-inventory-03-journals-graph-search.md` (Logseq journals, graph and search; ideas only under AGPL) overlaps the Obsidian search, daily notes and graph chunks. Query and journal primitives count once. Midnight rollover behavior is source described and was not run, and ontology examples do not prove product wide inheritance.

Research input: `../research/roam-inventory-01-core-model.md` and `../research/roam-inventory-02-queries.md`. These come from a community secondary source, not official or verified. They overlap earlier products, so they add only distinct semantics.

Research input: `../research/tana-inventory-01-core-model.md` and `../research/tana-inventory-02-live-search.md` (official mutable docs, nothing executed; Tana specific deltas only).

Research input: `../research/capacities-inventory-01-core-model.md`, `../research/capacities-inventory-02-linking-graph-dates.md`, `../research/capacities-inventory-03-search-queries.md` (official mutable docs, nothing tested; distinct deltas only).
