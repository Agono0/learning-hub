# Learning Hub research: Anytype chunk 2 — Queries, Collections, Views, Advanced Filters, Inline Views, Graph

Area: Anytype (docs-only). Self-contained; numbering starts at 1.
Claim tags: [V] source-verified, [D] dated/version-bound, [I] inferred, [U] unknown.

## 1. Provenance and source state

- Primary source: official Anytype documentation at doc.anytype.io (GitBook), English; no version pin available. Freshness labels as displayed at fetch time (2026-11-29): Queries, Collections, Views, Advanced Filters "Last updated 3 months ago"; Graph, Inline Views "Last updated 4 months ago". [V][D — relative labels, approximate]
- Terminology: current English docs call the rule-based grouping feature "Queries" (older materials say "Sets"); the fetched pages do not document the rename. [V — current term; I — equivalence; U — rename undocumented]
- No source was inaccessible. Fetch provenance is shared with Anytype chunk 1 (same batches): batch K 1.38 s (5 pages incl. Queries) at 00:50:42-00:50:43, batch L 0.45 s (4 pages incl. Collections, Graph, Views) at 00:50:44, batch M 0.42 s (3 pages incl. Advanced Filters, Inline Views) at 00:51:10, EET 2026-11-29. [V]

## 2. What Anytype documents

### 2.1 Queries (rule-based groupings)

- A Query is "a question you ask your knowledge base, answered instantly and kept up to date automatically"; the user defines criteria and the Query assembles results as a View. Creating or deleting Queries never affects the underlying Objects. [V — Queries]
- Creation: Sidebar Create dropdown > Query; choose a source (a Type, or a Property such as "all Objects with a Reviewed tag"), set filters and sorts, choose a layout. Queries live in the same places as Types (Sidebar, Create menu, Channel Settings) and every Query has Views. [V]
- "Types are effectively built-in Queries, they are the same thing"; because an Object has only one Type, Queries are the tool for grouping across Types. Types also appear as sources in the Inline Query picker for this reason. [V]
- Documented examples: tag + recency ("tagged idea, created in the last 30 days"); multi-condition ("status active, priority high, not done"); cross-Type Genre query returning books, movies, games; unsorted-inbox query (no tags, sorted by date modified). [V]
- Queries can be sidebar Widgets and inline blocks. Deleting a Query does not affect Objects. [V]

### 2.2 Collections (hand-curated groupings)

- A Collection is a container of hand-picked Objects, "the closest thing to a folder in Anytype"; Objects exist independently of Collections, can live in many Collections at once, and removing one from a Collection only unlinks it. [V — Collections]
- Documented contrast: Collections for stable, manually curated groups with no defining rule; Queries for rule-defined groups that change over time (docs give a 3-row comparison table). [V]
- Adding an Object to a Collection creates a link between them. Removal options: "Unlink from Collection" (Object stays in the space) vs "Move to Bin" (removes from all Collections and the space, restorable). [V]
- Bulk flow: use a Query to find Objects, then add them to a Collection in bulk. A Collection can set a default Type and Template for Objects created inside it. [V]
- Folder-like sidebar hierarchies are explicitly redirected: instead of simulating folders with Collections, docs prescribe a Page with link blocks (`/link` or `@`), pinned to the Sidebar, with the widget's "Hierarchical Structure" view setting. [V]
- Dragging a desktop folder onto an open Collection uploads its files and packages them into a single Collection. [V]
- Deleting a Collection does not affect the Objects in it. [V]

### 2.3 Views (display layer)

- Views are lenses over content used by Types, Queries, and Collections alike; three components: Layouts, Filters, Sorts. Views never change the underlying data and can be edited, duplicated, reordered, or deleted freely. [V — Views]
- Documented layouts and options: List (compact/regular), Grid ("spreadsheet-like", wrap content), Calendar (date property), Kanban (group by, color columns, cover), Gallery (cover, card size, icon, fit media), Graph (graph settings). Not all layouts are available on mobile. [V; D — platform note]
- Filters: each filter is Property + Condition + Value; multiple filters join with AND in the basic bar (OR and grouping live in Advanced Filters). [V]
- Sorts: ascending/descending; multiple sorts apply in order. [V]
- View settings: layout, displayed Properties and their order, filter & sort, duplicate view, remove view. [V]
- Sidebar Widgets: pin a Type/Query/Collection to the Channel, set widget view to "Same as Object"; cycling between saved Views works in the Sidebar. [V]
- Search in a View: a toolbar search that temporarily filters the View's Objects by entered text. [V]
- Bulk editing: select via `Cmd/Ctrl+A`, drag highlight box, or left handle (Grid and List only) with Shift-click; actions: Change Type, Edit Properties, Add to Collection, Export, Duplicate, Move to Bin. [V]
- Dragging an Object from one View to another updates its Properties to match the destination View's filters (docs example: dragging a task into a "Completed" view sets Status to Done). [V]

### 2.4 Advanced Filters

- Advanced filters add AND/OR logic and nested groups ("parentheses") on top of the flat AND basic bar; they live in the filter bar of any Query or Collection in list-style views (Grid, List, Gallery, Board). [V — Advanced Filters]
- Documented operator sets by Property format: Text/Title (is, is not, contains, doesn't contain, is empty, is not empty); Number (=, not-equals, >, <, >=, <=, empty variants); Date (is, is before, is after, is on or after, is on or before, is within, empty variants, plus dynamic dates: today, tomorrow, yesterday, N days ago, N days from now, exact date); Select/Multi-select (contains any, contains all, doesn't contain, empty variants); Checkbox (is checked, is not checked); Object (contains any/all, doesn't contain, empty variants). [V]
- AND/OR toggling by clicking the operator label; groups are created via a three-dots "Turn into group" action and are visually indented; each group has its own internal operator. Docs warn AND has higher default precedence, so `A AND B OR C` may not mean what the user thinks. [V]
- Dynamic filter values: Current User (per-member personalization in shared Channels), This Object (scopes an inline Query/Collection to its host Object), Today (date context). [V]
- Filter bar UX: value picker auto-opens on Property selection; active filters show as editable/removable chips with a Clear button; the bar shows how many rules are applied. [V]

### 2.5 Inline Views (embedded live views)

- An Inline Query or Inline Collection embeds a live, auto-updating View inside another Object's editor (`/inline`), turning pages into dashboards. [V — Inline Views]
- Embedding an existing Query renders it with the source's default View; creating a "New Inline Query" from scratch also saves it as a standalone, reusable Object in the sidebar. [V]
- View customizations made on an inline block (layout, visible properties, view-level filters, sort, Kanban grouping) are saved to that block only; the master View at the Type/Query/Collection level stays intact. By contrast, editing Objects and their Properties through an inline View does change the underlying Objects everywhere. [V]
- Dynamic values in inline context: Current User personalizes shared dashboards; This Object scopes results to the hosting Object, enabling reusable Project templates with `Tasks where Project = This Object`. [V]
- Multiple independent inline Queries can coexist on one Object; docs show a "Today / This week / Reading" command-center pattern and suggest setting such a page as the Channel Homepage. [V]

### 2.6 Graph

- The Graph is "a live, visual map of every Object in your Channel and how they connect"; each Object is a node and "each link or Property reference is an edge". [V — Graph]
- Opened from the Graph icon at the top of every Object, or a keyboard shortcut. [V]
- Edges represent three relationship kinds: editor links, Object Properties pointing to other Objects, or backlinks. With arrows enabled, A -> B means A links to or references B; bidirectional arrows mean mutual links. Hovering a node shows its title and Type. [V]
- Display settings (gear icon): Appearance toggles (titles, arrows, icons); Connections toggles (links, Properties, Unlinked = orphaned Objects); changes apply in real time. [V]
- Filter by Types limits the Graph to chosen Object Types. Search in the Graph highlights matching nodes by title substring, dims the rest, Enter jumps to first match, arrow keys cycle. [V]

## 3. Proposed Learning Hub design (proposal, not Anytype documentation)

Per-capability data-model hints. All of section 3 is proposal.

- One grouping abstraction with two membership kinds: rule-based (stored filter/sort/layout definition, membership computed live) and curated (explicit membership edges). Anytype's documented "Types are built-in Queries" suggests making Type membership a special case of the rule-based kind. [I — informed by 2.1, 2.2]
- Views as first-class saved configurations (layout, visible properties, filters, sorts) attachable to any grouping; inline embeds store per-block view overrides that never write back to the master view. [I — informed by 2.3, 2.5]
- Filter model: conditions of (property, operator, value) with format-dependent operator sets; an expression tree (AND/OR at each group node) instead of a flat list; dynamic value atoms (current user, host object, today) resolved at evaluation time. [I — informed by 2.4]
- Drag-between-views as a write gesture: dropping an Object into a filtered view applies the view's filters as property writes. Needs care when filters are not simple equalities; docs demonstrate only the simple case. [I — informed by 2.3; U — behavior for non-equality filters undocumented]
- Graph as a projection over the link index with edge-kind toggles (editor links, property references, backlinks) and an orphan toggle; per chunk-1 proposal, one edge index can feed backlinks, graph, and queries. [I — informed by 2.6]
- Collection membership as link edges, so Bin/restore and backlink behavior stay uniform. [I — informed by 2.2]

## 4. Acceptance checks (proposed tests only)

- [ ] A Query defined by criteria updates its membership when an Object gains or loses a matching Property; deleting the Query leaves all Objects intact. (Tests 2.1)
- [ ] One Object can belong to two Collections; unlinking from one leaves it in the other and in the space. (Tests 2.2)
- [ ] A View with layout/filters/sorts can be duplicated, reordered, and deleted without data changes. (Tests 2.3)
- [ ] A filter expression `(A OR B) AND C` returns only matching Objects; the flat form `A AND B OR C` evaluates with documented AND precedence. (Tests 2.4)
- [ ] A Current User filter shows different results to two different members of a shared space. (Tests 2.4)
- [ ] An inline Query block with view-level filters keeps its overrides while the master Query view is unchanged; editing an Object through the inline view updates it everywhere. (Tests 2.5)
- [ ] An inline Query using This Object on a template-created page scopes to that page's Object without manual filter setup. (Tests 2.5)
- [ ] Toggling off "links" in the Graph leaves Property-reference edges visible; enabling "Unlinked" reveals orphaned Objects. (Tests 2.6)
- [ ] Dragging an Object into a filtered View sets the filtered Property on that Object. (Tests 2.3)

## 5. Overlap with already delivered chunks

- Obsidian Bases chunk (147): Obsidian's base views, filters, and formulas are covered there. This chunk keeps Anytype-distinct mechanics: Types-as-built-in-Queries, Collections vs Queries split, dynamic values (Current User, This Object), per-block inline view overrides, drag-between-views property writes. Generic "database view" framing not repeated.
- Obsidian graph chunk (182): graph visualization basics covered there; Anytype deltas are the three edge kinds, connection-kind toggles, orphan toggle, and type filtering.
- Obsidian Search chunk (80): Anytype's in-View toolbar search (2.3) is a temporary text filter, not a search product; one line only.
- Notion databases chunk (1001, includes automations): Notion views/filters covered there; no Notion content repeated. Anytype has no automation feature in these pages; nothing to dedup against Notion automations.
- Notion templates chunk (433): per-view templates were covered in Anytype chunk 1; cross-referenced.
- AppFlowy inventory: Anytype organization model is a distinct area; cross-reference only.
- Logseq chunk 2 (queries): Logseq's query engine is code-oriented (Datalog); Anytype's is UI-filter-oriented. Both are documented; contrast noted here without repeating either. [I]

## 6. Source ledger (exact URLs)

Official Anytype docs (doc.anytype.io, English):

1. https://doc.anytype.io/anytype/organize/queries
2. https://doc.anytype.io/anytype/organize/collections
3. https://doc.anytype.io/anytype/organize/views
4. https://doc.anytype.io/anytype/features/advanced-filters
5. https://doc.anytype.io/anytype/features/inline-queries
6. https://doc.anytype.io/anytype/features/graph
