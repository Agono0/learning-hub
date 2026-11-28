# 05.01 Linking and knowledge

The Obsidian side of the spec: notes that link to each other, a graph, a canvas, properties, daily notes, search operators and a plain-files escape hatch. Source for this area is Obsidian's public help and developer documentation (https://help.obsidian.md, https://docs.obsidian.md) and the open JSON Canvas format (https://jsoncanvas.org). Obsidian is closed-source, so entries describe behavior only, written fresh for Learning HUB.

## What exists

- Wikilink parsing and backlink extraction on note strings (`wikilinkParse`, `extractBacklinks` in `packages/core/src/notes.ts`) and a backlinks panel on the notes page.
- A knowledge graph of learning concepts with prerequisite DAG and cycle-safe linker (`app/graph`, `packages/core/src/knowledge-graph`). It is not a graph of note links.
- A freeform canvas page with draggable cards and edges, stored through `/api/canvas` (`app/canvas/page.tsx`). It is not the JSON Canvas format.
- Global search with an optional AI keyword planner (`app/search`, `/api/search/nl`).
- No properties on notes, no tags system, no daily notes, no link previews, no unlinked mentions.

### KNW-001 [ ] Link index

Source: Obsidian (links and backlinks), Notion (backlinks)
Priority: P0 Effort: L Depends on: BLK-024
Existing code: `extractBacklinks` (string based)
Summary: A table of every reference between pages and blocks, built from inline refs (BLK-024) rather than parsing text at read time. It powers backlinks, the graph, rename safety and permission-safe search.
Data model: `links(source_page_id, source_block_id, target_page_id, target_block_id?, target_heading?, kind, created_at)` with indexes on both ends. Maintained by the repository on every block write, in the same transaction.
Acceptance:

- Editing a block that adds a mention adds one row and removing it removes the row, verified by a test that replays 1,000 random edits against a recomputation from scratch.
- Rebuild command regenerates the index from blocks and reports differences.
- Backlink lookup for a page with 5,000 incoming links returns the first page of results in under 50 ms.
  Sub-features:
- [ ] KNW-001.1 Schema (migration 048) and write-through maintenance.
- [ ] KNW-001.2 Rebuild and verify command in the db doctor.
- [ ] KNW-001.3 Query API with pagination.
- [ ] KNW-001.4 Permission filter: results exclude pages the viewer cannot read (PGS-021.4).

### KNW-002 [ ] Backlinks panel

Source: Obsidian (backlinks pane with context), Notion (backlinks)
Priority: P0 Effort: M Depends on: KNW-001
Existing code: backlinks panel on `app/notes/page.tsx`
Summary: For the open page: linked mentions with the surrounding block text, grouped by source page, collapsible, with a count. Unlinked mentions (plain text that matches the page title or an alias) with a "Link" button.
Acceptance:

- Hovering a mention shows its context, clicking jumps to the block with highlight.
- Unlinked mention search is debounced and capped at 200 results.
- Aliases from properties (KNW-020) are included.
  Sub-features:
- [ ] KNW-002.1 Linked mentions with context snippets.
- [ ] KNW-002.2 Unlinked mentions and one-click link.
- [ ] KNW-002.3 Sort (recent, alphabetical, count) and filter text.

### KNW-003 [ ] Hover preview

Source: Obsidian (page preview)
Priority: P2 Effort: M Depends on: BLK-024
Existing code: `ItemPreviewModal.tsx` (different content)
Summary: Hold Ctrl or Cmd (or long press on touch) over a link to see a read-only preview of the target page or block.
Acceptance: opens within 250 ms after the delay, never traps focus, closes on Esc or pointer leave, and is available by keyboard through a "Preview" command.
Sub-features:

- [ ] KNW-003.1 Preview popover.
- [ ] KNW-003.2 Keyboard and touch access.

### KNW-004 [ ] Rename and move safety

Source: Obsidian (automatic link updates on rename)
Priority: P0 Effort: S Depends on: KNW-001
Existing code: none
Summary: Because links point at ids, renames never break links. For exports and for Markdown wikilink display, titles are resolved at render time. Moving a page across workspaces rewrites links into a "link to external page" form with a notice.
Acceptance: rename leaves zero broken links; cross-workspace move is blocked when it would leak a title to the wrong audience.
Sub-features:

- [ ] KNW-004.1 Title resolution at render.
- [ ] KNW-004.2 Cross-workspace move handling.

### KNW-005 [ ] Transclusion (embed a page or block)

Source: Obsidian (embed notes and blocks `![[Note]]`, `![[Note#Heading]]`, `![[Note^id]]`)
Priority: P2 Effort: M Depends on: BLK-061
Existing code: none
Summary: Embed a page, a heading section or a single block inline. It renders live and read-only with an edit-in-place action. It is the Obsidian counterpart of the synced block (BLK-061); the two share one implementation.
Acceptance: embedded content updates when the source changes; cycles are detected and shown as a notice; embeds respect source permissions.
Sub-features:

- [ ] KNW-005.1 Embed block for page, section and block.
- [ ] KNW-005.2 Cycle detection.
- [ ] KNW-005.3 Markdown syntax import and export.

## Graph

### KNW-010 [ ] Note graph view

Source: Obsidian (graph view)
Priority: P2 Effort: L Depends on: KNW-001
Existing code: `app/graph/page.tsx` (`react-force-graph-2d`), `packages/core/src/knowledge-graph`
Summary: A graph of pages and links with filters (tags, folders, depth, orphans), groups with colors, a time-lapse animation, and a local graph for the open page. Learning concepts and note pages can appear in one graph with different node shapes.
Acceptance:

- 5,000 nodes render at interactive frame rates (canvas, with level of detail).
- Local graph depth 1 to 3.
- Every node is reachable and describable without the canvas (an accessible list view of the same data).
  Sub-features:
- [ ] KNW-010.1 Graph data from the link index.
- [ ] KNW-010.2 Filters, groups, depth and orphans.
- [ ] KNW-010.3 Local graph panel.
- [ ] KNW-010.4 Time-lapse of note creation.
- [ ] KNW-010.5 Merge with learning-concept graph through a toggle.
- [ ] KNW-010.6 Accessible list alternative.

## Canvas

### KNW-020 [ ] JSON Canvas support

Source: Obsidian Canvas (open JSON Canvas format, https://jsoncanvas.org)
Priority: P2 Effort: L Depends on: BLK-001
Existing code: `app/canvas/page.tsx` (draggable cards, edges list persisted via `/api/canvas`)
Summary: Adopt the open format for the canvas: nodes of type text, file, link and group with positions, sizes and colors, and edges with sides, arrows and labels. Import and export `.canvas` files. Existing canvas data migrates.
Acceptance:

- A `.canvas` file exported by Obsidian imports with the same layout (fixtures in tests).
- Export then import is lossless for supported fields and keeps unknown fields.
- Text nodes hold blocks (a mini page), not only plain Markdown.
  Sub-features:
- [ ] KNW-020.1 Schema and validators for the format.
- [ ] KNW-020.2 Migration of the current canvas.
- [ ] KNW-020.3 Node types: text, page card, web link, image, group.
- [ ] KNW-020.4 Edges with sides, arrowheads, labels and colors.
- [ ] KNW-020.5 Pan, zoom, minimap, snap to grid, align tools.
- [ ] KNW-020.6 Keyboard operation (move, resize, connect).
- [ ] KNW-020.7 Import and export of `.canvas`.
- [ ] KNW-020.8 Cards from learning data: flashcards, excerpts, concepts as nodes.

## Properties, tags, daily notes

### KNW-030 [ ] Tags

Source: Obsidian (tags, nested tags), Notion (multi-select tags)
Priority: P1 Effort: M Depends on: PGS-010
Existing code: none
Summary: `#tag` and `#parent/child` typed inline become tag refs, and the tags property holds the same set. A tag pane lists tags with counts, with rename and merge that update every page.
Acceptance:

- Tags work with Arabic letters.
- Rename and merge are one transaction with an undo record.
- Clicking a tag opens a search or database view filtered by it.
  Sub-features:
- [ ] KNW-030.1 Tag parse and refs.
- [ ] KNW-030.2 Tag pane.
- [ ] KNW-030.3 Rename and merge.
- [ ] KNW-030.4 Nested tag display.

### KNW-031 [ ] Aliases and page properties as frontmatter

Source: Obsidian (properties, aliases, YAML frontmatter)
Priority: P1 Effort: M Depends on: PGS-010
Existing code: none
Summary: A page's properties export and import as YAML frontmatter, and the `aliases`, `tags`, `cssclasses` conventions are honored for Obsidian vault compatibility.
Acceptance: frontmatter round trips for supported property types; unsupported YAML keys are preserved as text properties; aliases appear in link pickers and unlinked-mention search.
Sub-features:

- [ ] KNW-031.1 YAML read and write.
- [ ] KNW-031.2 Aliases support.
- [ ] KNW-031.3 Round-trip tests with real vault samples.

### KNW-032 [ ] Daily notes and periodic notes

Source: Obsidian (daily notes), Learning HUB (journal pages exist)
Priority: P1 Effort: M Depends on: PGS-006
Existing code: `app/journal`
Summary: A command opens or creates today's page from a template, in a "Daily" database. Weekly and monthly pages roll up. A calendar picker shows days with notes.
Acceptance:

- Creating today's note twice opens the same page.
- The day boundary follows the user's setting (many students study past midnight, so an adjustable "day starts at" time, default 04:00).
- Templates can pull yesterday's unfinished to-dos.
  Sub-features:
- [ ] KNW-032.1 Daily page creation and day boundary setting.
- [ ] KNW-032.2 Weekly and monthly pages.
- [ ] KNW-032.3 Calendar picker with note dots.
- [ ] KNW-032.4 Carry over unfinished to-dos.

### KNW-033 [ ] Bases-style database over pages

Source: Obsidian (Bases, a core plugin that shows notes as rows with properties)
Priority: P2 Effort: M Depends on: DBS-095, PGS-010
Existing code: none
Summary: A view over all pages (or a folder or tag) with their properties as columns, without creating a separate database. Query by tag, parent, property.
Acceptance: it reuses the query engine (DBS-003) and view layouts; saving it creates a linked view, not a copy.
Sub-features:

- [ ] KNW-033.1 Pages as a built-in database source.
- [ ] KNW-033.2 Scope selector (all, parent, tag).

## Search

### KNW-040 [ ] Search operators and saved searches

Source: Obsidian (search operators like `tag:`, `path:`, `file:`, `line:`, `section:`, `property:`), Notion (search filters)
Priority: P1 Effort: M Depends on: KNW-001
Existing code: `app/search/page.tsx`, `lib/recent-searches.ts`, `search-kinds.ts`
Summary: A query language: words, quoted phrases, `-exclude`, `OR`, `tag:#x`, `in:parent`, `prop:name=value`, `type:flashcard`, `before:` and `after:` dates, regex `/.../`. Saved searches become sidebar entries. Results show context and highlight.
Acceptance:

- Operators have a documented grammar and test table of 50 queries.
- Arabic matching ignores diacritics and unifies alef and ya forms by default, with a strict toggle.
- The AI keyword planner remains advisory: it only suggests a query, and results always come from the user's data.
  Sub-features:
- [ ] KNW-040.1 Query parser and executor.
- [ ] KNW-040.2 Result UI with context and highlights.
- [ ] KNW-040.3 Saved searches and embedded search block.
- [ ] KNW-040.4 Arabic normalization shared module.

### KNW-041 [ ] Quick switcher

Source: Obsidian (quick switcher), Notion (search)
Priority: P1 Effort: S Depends on: KNW-040
Existing code: `CommandPalette.tsx`
Summary: Extend the command palette with page jump by fuzzy title and alias, recent pages first, create-if-missing.
Acceptance: opens in under 100 ms and ranks exact prefix above fuzzy; Enter creates a page when no match and the user chooses create.
Sub-features:

- [ ] KNW-041.1 Page source in the palette.
- [ ] KNW-041.2 Create from palette.

## Vault, plugins and publish

### KNW-050 [ ] Plain-files vault sync (optional)

Source: Obsidian (a vault is a folder of Markdown files)
Priority: P3 Effort: L Depends on: BLK-009
Existing code: none
Summary: Optionally mirror a workspace to a folder of Markdown and asset files, in both directions, so other tools (editors, git) can work with it. Conflicts follow a stated rule and never overwrite silently.
Acceptance:

- Disabled by default, with a clear explanation that content leaves the encrypted store and lives as plain files.
- Two-way sync keeps a state file so deletions are detected; conflicts produce a `.conflict` copy.
  Sub-features:
- [ ] KNW-050.1 Export mirror with stable file names.
- [ ] KNW-050.2 Change watcher and import.
- [ ] KNW-050.3 Conflict handling and state file.

### KNW-051 [ ] Obsidian vault import

Source: Obsidian
Priority: P1 Effort: M Depends on: BLK-009, KNW-031
Existing code: none
Summary: Import a vault folder: pages, folders as parents, wikilinks to refs, embeds, callouts, frontmatter to properties, attachments to assets, canvas files, daily notes.
Acceptance: a fixture vault of 500 notes imports with a report of unsupported syntax; links resolve by name and alias; the import can be cancelled with no partial state.
Sub-features:

- [ ] KNW-051.1 Folder walker and mapping.
- [ ] KNW-051.2 Link resolution.
- [ ] KNW-051.3 Report of unsupported items.

### KNW-052 [ ] Community plugins (ours)

Source: Obsidian (community plugins), Learning HUB (plugin system exists)
Priority: P2 Effort: L Depends on: existing plugins
Existing code: `packages/core/src/plugin.ts`, `plugin-loader.ts`, `docs/plugins.md`
Summary: Extend the plugin contract with workspace APIs (block types, widgets, property types, commands) behind permissions, and an install screen that shows requested permissions. Distribution stays folder or npm as today.
Acceptance: a plugin can register a block, a widget and a property type through documented APIs; failures are isolated; permission prompts show before first use.
Sub-features:

- [ ] KNW-052.1 Workspace API surface and permissions.
- [ ] KNW-052.2 Install screen with permission list.
- [ ] KNW-052.3 Example plugin and docs.

## Research input

`../research/obsidian-inventory-01-links.md` (Obsidian links, backlinks, embeds, aliases; fetched 2026-11-29) is the detailed source for KNW-001 to KNW-005 and KNW-010. Its [I] and [U] items are not requirements until promoted here with a test: recursive sibling lookup, cross-tool block incompatibility and persisted unresolved-node records stay proposals.

`../research/obsidian-inventory-02-canvas.md` (Obsidian Canvas) is the detailed source for the canvas items (KNW-030 to KNW-033). Group membership rule, saved z-order mutation, duplicate suppression and export privacy are proposals or unknowns there and stay so until promoted with a test.

`../research/obsidian-inventory-04-graph.md` (Obsidian graph view) is the source for the graph items (KNW-020 and related). Layout, storage and traversal architecture there are proposals, not observed behavior, and unresolved-target node behavior is inferred or unknown.

`../research/obsidian-inventory-08-search.md` (Obsidian search) informs the search requirements, including the existing Arabic-aware search. Content search and path matching stay distinct features, and indexing of attachment contents is not established by the source, so it is not assumed.

`../research/logseq-inventory-03-journals-graph-search.md` (Logseq journals, graph and search; ideas only under AGPL) overlaps the Obsidian search, daily notes and graph chunks. Query and journal primitives count once. Midnight rollover behavior is source-described and was not run, and ontology examples do not prove product-wide inheritance.

Research input: `../research/roam-inventory-01-core-model.md` and `../research/roam-inventory-02-queries.md`. These come from a community secondary source, not official or verified. They overlap earlier products, so they add only distinct semantics.
Research input: `../research/tana-inventory-01-core-model.md` and `../research/tana-inventory-02-live-search.md` (official mutable docs, nothing executed; Tana-specific deltas only).
Research input: `../research/capacities-inventory-01-core-model.md`, `../research/capacities-inventory-02-linking-graph-dates.md`, `../research/capacities-inventory-03-search-queries.md` (official mutable docs, nothing tested; distinct deltas only).
