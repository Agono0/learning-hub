# Learning Hub research: Logseq chunk 2 — Queries (simple, advanced/Datalog, builder, functions, table)

Area: Logseq (docs-only). Self-contained; numbering starts at 1.
Claim tags: [V] source-verified, [D] dated/version-bound, [I] inferred, [U] unknown.

## 1. Provenance and source state

- Primary source: official Logseq docs repo `logseq/docs`, fetched as raw Markdown via commit-pinned paths at commit `db1d242dfb09b56013bfd8c16d55fba0788c48de` (authored 2026-11-27T10:33:48Z), i.e. `raw.githubusercontent.com/logseq/docs/db1d242…/pages/…`. Commit-pinned paths are immutable; the same pages were also fetched via mutable `master` paths and the bodies compared byte-for-byte (identical), so `master` equaled the recorded commit at fetch time. [V][D]
- Note on doc age: the Queries and Advanced Queries pages carry block-level `created-at`/`updated-at` properties from late December 2020; the content is old but still what the official docs publish at the recorded commit. Statements below are what the docs say there, not necessarily what current app builds do. [D][V]
- No source was inaccessible.
- Measured fetch times (wall clock, `date` command, EET = UTC+2, 2026-11-29):
  - Batch F (master paths), 5 raw pages (Queries; Advanced Queries; Query Builder; Query function; Query table): 00:47:56.270–00:47:58.126 (1.86 s). [V]
  - Batch G (master paths), 3 raw pages (Query; Learn Datalog Today; Community/Query Learning Sprint): 00:47:58.224–00:47:59.554 (1.33 s). [V]
  - Batch F-pinned (commit paths, same 5 pages): 00:48:58.317–00:49:00.506 (2.19 s). [V]
  - Batch G-pinned (commit paths, same 3 pages): 00:49:00.506–00:49:02.704 (2.20 s). [V]
  - Per-URL splits are not measurable from one batched call. [V]

## 2. What Logseq documents

### 2.1 Two query kinds

- Queries are "for asking questions from your knowledge base and the outside world (in the future)". [V — Queries.md; D — doc block timestamps Dec 2020]
- Two kinds: (1) simple queries via the `{{query ...}}` macro, insertable with `/query`; (2) Advanced Queries. [V — Queries.md]
- Advanced queries "are written with Datalog and query the Datascript database". [V — Advanced Queries.md]
- `Query.md` exists as a stub: the `/query` command "starts a simple query". [V]

### 2.2 Simple-query operators and filters

- Operators wrapping any filters: `and`, `or`, `not`, e.g. `(and (task now later done) [[page]])`. [V — Queries.md]
- Most filters match blocks. Page-only filters `page`, `page-property`, `page-tags`, `all-page-tags` cannot be mixed with block filters. [V — Queries.md]
- Filters documented:
  - `between`: `(between start end)`, only supports blocks on journal pages; built-in symbols `today|yesterday|tomorrow|now` and relative offsets `+|-` number + `y|m|w|d|h|min` (e.g. `(between -7d +7d)`, `(between -2w today)`); also accepts explicit journal page refs, e.g. `(between [[Dec 5th, 2020]] [[Dec 7th, 2020]])`. [V — Queries.md]
  - `page`: restrict to a page, e.g. `(page "term/alias")`. [V]
  - `property`: matches pages or tags inside a property value, e.g. `(property type book)` for `type:: [[book]]`; does not match non-link words in a value (`(property description liked)` would not match "liked" as plain text). [V]
  - Full-text query: a query whose `:query` is a bare string, e.g. `"alias"`; documented note: "only enabled on the desktop app at the moment". [V; D — currency of that platform note unknown]
  - `task` (formerly `todo`): `(task now)`, `(task now later)`. [V]
  - `priority`: `(priority a)`, `(priority a b c)`. [V]
  - `page-property`, `page-tags`, `all-page-tags`: page-level matching, e.g. `(page-property related "Block embed")`. [V]
  - `sort-by`: `(sort-by property-name order)`, order `desc`/`asc` (default `desc`); built-in keys `created-at`/`updated-at` work for pages only. [V]

### 2.3 Advanced query shape

- An advanced query is an EDN map in a `#+BEGIN_QUERY` block with keys: `:title` (string or hiccup), `:query` (Datascript query or simple query), `:inputs`, `:view` (fn or keyword from config.edn), `:result-transform` (fn or keyword), `:collapsed?` (default false), `:group-by-page?` (default true, list view only), `:remove-block-children?` (default true, block queries only), `:rules`. Only `:query` is required. [V — Advanced Queries.md]
- `remove-block-children?`: when true, child blocks are not returned separately if already shown under a matching parent; only applies to block queries and only relevant when `group-by-page?` is false. [V]
- Documented tips: `?b` and `?p` are the special symbols for blocks and pages; page names are stored lower-case in the database; most simple-query operators are available as Datalog rules; with Developer mode on, `(Dev) Show page data` / `(Dev) Show block data` expose the underlying entity data. [V — Advanced Queries.md]
- The docs link the file-based database schema in the app repo (`deps/db/src/logseq/db/file_based/schema.cljs`) as the attribute reference; per task scope (no repo code copying) that file was not fetched or reproduced. [V — link existence; U — schema contents not inspected]

### 2.4 Query inputs

- Context inputs: `:current-page` (sanitized lower-case name of the page being viewed), `:query-page` (page the query lives in, for embedded queries that must not change with navigation), `:current-block` (`:db/id` of current block), `:parent-block`. [V — Advanced Queries.md]
- Date inputs: `:today`, `:yesterday`, `:tomorrow`, `:right-now-ms`. [V]
- Relative date inputs: direction `+`/`-`, amount `X`, unit `d|w|m|y`, e.g. `:-7d`, `:+1m`, `:-2y`. [V]
- Timestamp suffixes on relative dates (millisecond precision for attrs like `:block/created-at`): `-start` (00:00:00.000), `-end` (23:59:59.999), `-HH`, `-HHMM`, `-HHMMSS`, `-HHMMSSmmm`, and `-ms` (start for past dates, end for future). Suffixes cannot be combined with each other; all except `-ms` combine with `:today` (e.g. `:today-start`, `:today-1430`). [V]
- Deprecated inputs still supported: `:Xd`, `:Xd-before`, `:Xd-after`, `:Xd-before-ms`, `:Xd-after-ms`, `:start-of-today-ms`, `:end-of-today-ms`, each with a named modern replacement. [V]

### 2.5 Documented example patterns (19 numbered examples)

- Task inventory by marker attribute (`[?b :block/marker _]`); blocks by tag via `[?p :block/name "project"]` + `[?b :block/refs ?p]`; rules `(between ?b ?start ?today)`, `(page-ref ?b ?tag)`, `(task ?b #{"TODO"})`, `(property ?b :type "…")`, `(block-content ?b ?query)` with custom `:rules` (e.g. a `not-task` rule), and a `starts-with` rule calling `clojure.string/starts-with?`. [V — Advanced Queries.md]
- Time-windowed task dashboards: inputs like `[:-2w :today]` with `(task …)` + `(between …)`; `:result-transform` sorting by `:block/priority` or `:block/created-at`. [V]
- Deadline/schedule query over `:block/scheduled` and `:block/deadline` attributes with date comparisons against `:today`/`:+7d`. [V]
- Simple query nested inside an advanced map (`:query (and (todo DOING) (priority A))`). [V]
- `:current-block` input to pull child blocks of the query block itself; aggregate `:find (count ?b)` over `:block/page` for a per-page block count. [V]
- Custom `:view` fns render hiccup (e.g. tag links built with `(str "#/page/" tag)`). [V]

### 2.6 Query Builder (UI)

- A visual builder for simple queries: `+` adds operators or filters; picking a filter like `page reference` gives a dropdown of valid values; results update immediately; filters can be clicked to delete, replace, or wrap in an operator. [V — Query Builder.md]
- Two query modes, blocks (default) and pages, switched with an upper-right dropdown; the mode must be chosen while the query is empty because some operators only work for one type. [V]
- Filter UIs vary: single-choice dropdowns (`page reference`), multi-choice (`task`), or paired dropdowns (`property` name then value, with a special `Select all` value). [V]

### 2.7 Query function macro

- `{{function ...}}` runs transformations on a query's results, written in a child block under the query. Works on simple and advanced queries, in table and list views. Marked `initial-version:: 0.2.6`. [V — Query function.md; D]
- Built-in aggregates: `sum`, `average`, `min`, `max`, `count`, each taking a property keyword (must start with `:`). [V]
- Custom Clojure functions allowed; the query result is bound to the symbol `result`, e.g. `(sum (map (fn [x] (* (:price x) (:qty x))) result))`. [V]

### 2.8 Query table (results UI)

- Gear icon selects visible columns; a second icon toggles table view vs list view (blocks grouped by page), visible only for block queries since page queries have no list view. [V — Query table.md]
- Clicking a column header sorts, click again reverses; sort state is saved to the file; table sorting takes precedence over `sort-by`/`result-transform` sorting in the query. [V]
- Date sorting on values like `Aug 12th, 2022` requires `:logseq.query/nlp-date:: true` on the query block. [V]

### 2.9 Linked learning resources (pointers only)

- Docs point to Learn Datalog Today (learndatalogtoday.org, mirrored statically in the docs), Datomic query docs, Datascript docs, and several community tutorials; a 2022 community "Query Learning Sprint" page catalogs video and text resources. [V — Learn Datalog Today.md; Community/Query Learning Sprint (Summer 2022).md; D — sprint is dated Summer 2022]

## 3. Proposed Learning Hub design (proposal, not Logseq documentation)

Per-capability data-model hints. All of section 3 is proposal.

- Two-tier query: a structured filter language (operators + typed filters over block/page entities) for the common case, with an escape hatch to a full datalog-style query for power users. Mirrors Logseq's simple/advanced split. [I]
- Query as content: store each saved query as a block/node property set (title, query text, inputs, view options, collapsed state), so queries are versionable, linkable, and embeddable like any other content. [I — informed by 2.3]
- Context inputs: resolve `:current-page`/`:current-block`-style inputs at render time against the viewing context, so the same saved query behaves per-page. [I — informed by 2.4]
- Result dedup option: a `remove-block-children`-style flag so parent/child matches do not double-render; default on for block results. [I — informed by 2.3]
- Aggregates as child blocks: computed nodes (sum/avg/min/max/count over result properties) attached under a query, re-evaluated when results change. [I — informed by 2.7]
- View layer: table view with column visibility and header sorting stored as view state on the query node, kept separate from the query definition so UI sort never rewrites the query. (Logseq saves sort state to the file and lets table sort override query sort; proposal keeps both but makes precedence explicit.) [I — informed by 2.8]

## 4. Acceptance checks (proposed tests only)

- [ ] `(and [[a]] [[b]])`-style boolean composition returns only blocks/pages matching all branches; `not` excludes. (Tests 2.2)
- [ ] `(between -7d today)` returns only journal blocks in the window; the same filter against non-journal blocks returns nothing. (Tests 2.2)
- [ ] Page-only filters combined with block filters are rejected with a clear error. (Tests 2.2)
- [ ] A property filter matches linked values (`type:: [[book]]`) but not plain words in the value. (Tests 2.2)
- [ ] A saved query using a current-page input returns different results when rendered on two different pages. (Tests 2.4)
- [ ] Relative input `:-7d` evaluated on consecutive days shifts the window by one day. (Tests 2.4)
- [ ] With dedup on, a matching parent and child render once; with it off, both render. (Tests 2.3)
- [ ] An aggregate child block shows `sum`/`count` of a numeric property over the query result and updates when a matching block changes. (Tests 2.7)
- [ ] Header sort in table view overrides query-level sort and survives reload. (Tests 2.8)

## 5. Overlap with already delivered chunks

- Obsidian delivered chunks (links, graph, canvas, plugins, sync): no query engine covered there, so no overlap. If a later Obsidian Search or Bases chunk lands, this chunk's filter set (boolean ops, property match, date windows) is the comparison baseline; do not duplicate.
- Notion chunk 1 (automations): no overlap; Logseq queries are read-time projections, not automations.
- AppFlowy inventory: no overlap; Anytype sets/collections (its nearest analog) come in the Anytype chunks.
- Logseq chunk 1: block refs/embeds feed queryable edges (`block/refs`); referenced, not repeated.

## 6. Source ledger (exact URLs)

Official, commit-pinned raw files (`logseq/docs@db1d242dfb09b56013bfd8c16d55fba0788c48de`):

1. https://raw.githubusercontent.com/logseq/docs/db1d242dfb09b56013bfd8c16d55fba0788c48de/pages/Queries.md
2. https://raw.githubusercontent.com/logseq/docs/db1d242dfb09b56013bfd8c16d55fba0788c48de/pages/Advanced%20Queries.md
3. https://raw.githubusercontent.com/logseq/docs/db1d242dfb09b56013bfd8c16d55fba0788c48de/pages/Query%20Builder.md
4. https://raw.githubusercontent.com/logseq/docs/db1d242dfb09b56013bfd8c16d55fba0788c48de/pages/Query%20function.md
5. https://raw.githubusercontent.com/logseq/docs/db1d242dfb09b56013bfd8c16d55fba0788c48de/pages/Query%20table.md
6. https://raw.githubusercontent.com/logseq/docs/db1d242dfb09b56013bfd8c16d55fba0788c48de/pages/Query.md
7. https://raw.githubusercontent.com/logseq/docs/db1d242dfb09b56013bfd8c16d55fba0788c48de/pages/Learn%20Datalog%20Today.md
8. https://raw.githubusercontent.com/logseq/docs/db1d242dfb09b56013bfd8c16d55fba0788c48de/pages/Community___Query%20Learning%20Sprint%20(Summer%202022).md
9. Commit metadata: https://api.github.com/repos/logseq/docs/commits/master
