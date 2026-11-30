# Learning Hub research: Logseq chunk 3 — Journals, graph views, page management, search

Area: Logseq (docs-only). Self-contained; numbering starts at 1.
Claim tags: [V] source-verified, [D] dated/version-bound, [I] inferred, [U] unknown.

## 1. Provenance and source state

- Primary source: official Logseq docs repo `logseq/docs`, fetched as raw Markdown via commit-pinned paths at `db1d242dfb09b56013bfd8c16d55fba0788c48de` (authored 2026-11-27T10:33:48Z). Commit-pinned paths are immutable. [V][D]
- No source was inaccessible. Three official pages in this area are unwritten TODO stubs (Journals page, Linked References, and the functionality section of Knowledge Graph); see 2.6. [V]
- Measured fetch times (wall clock, `date` command, EET = UTC+2, 2026-11-29):
  - Batch H, 5 pages (Journals page; Getting started with the Journals page; setting/enable journals; setting/preferred journal format; Filename format): 00:49:26.961–00:49:29.545 (2.58 s). [V]
  - Batch I, 5 pages (Graph Overview; Page graph; Linked References; Knowledge Graph; All pages): 00:49:29.545–00:49:31.169 (1.62 s). [V]
  - Batch J, 3 pages (Search; How to filter linked references; Find in page): 00:49:31.170–00:49:33.639 (2.47 s). [V]
  - Per-URL splits are not measurable from one batched call. [V]

## 2. What Logseq documents

### 2.1 Journals

- Logseq opens on the Journals page; every day at midnight a new Journals page is created with that day's date. The docs recommend new users write everything on the day's Journals page instead of scattering notes across pages. [V — Getting started with the Journals page.md]
- Resurfacing: the linked references of a day's Journals page show mentions of that date, which the docs present as a way to send reminders or TODOs to one's future self. [V — Getting started with the Journals page.md]
- The docs explicitly map Journals to Roam Research's Daily Notes page for newcomers. [V — Getting started with the Journals page.md]
- Setting `enable journals`: an empty journal file is created by default each day; toggling the setting off disables that. [V — setting/enable journals.md]
- Journal date format: configurable in `Settings > Editor` or via config.edn key `:journal/page-title-format` (example `"yyyy-MM-dd"`); the docs list 14 supported formats including `"MMM do, yyyy"`, `"E, MM/dd/yyyy"`, `"yyyy_MM_dd"`, and `"yyyy年MM月dd日"`. [V — setting/preferred journal format.md]

### 2.2 Graph views

- Global graph view (page titled "Knowledge Graph", alias "Graph view"): opened via the main menu (profile picture) > "Graph". Its "Functionality" section is an unwritten TODO; the page otherwise carries background prose about connections and linked references. [V — Knowledge Graph.md; U — feature behavior undocumented]
- Page graph: "Like Graph view but only for the current page"; opened as the `Page graph` tab in the right sidebar; shows the graph of the current page in the sidebar. [V — Page graph.md]

### 2.3 Page management (All pages)

- `All pages` page (shortcut `g a` or left-sidebar link): lists and paginates all pages, sorts by available columns, searches pages, selects individual or all current pages for deletion, has a calendar-icon toggle to filter to journal pages only, and can remove orphaned pages. [V — All pages.md]

### 2.4 Search surfaces

- Global search modal: `Cmd-k`/`Ctrl-k` or the top-left search bar; searches pages, blocks, files, and commands. Typing `/` in the modal sets a filter for pages, blocks, file, or commands; `Esc` unsets it. `Enter` searches a result, `Shift-Enter` opens it in the sidebar, `Cmd-Enter`/`Ctrl-Enter` moves the whole search to the sidebar. Typing a new unique string and pressing `Enter` creates a page or whiteboard. [V — Search.md]
- Scope rules: page search finds any page under `journals` or `pages`; block search finds blocks only within pages, not elsewhere in the app (not in linked references, sidebar, settings). [V — Search.md]
- Desktop full-text search matches terms across multiple blocks and matches out-of-order terms. [V — Search.md; D — platform-scoped]
- Accent folding is on by default (`räämat` -> `raamat`); disabled with `:feature/enable-search-remove-accents? false` in config.edn, followed by the `Rebuild search index` command. The docs state search is powered by a search index and `Rebuild search index` is the fix for a stale or buggy index. [V — Search.md]
- In-page search: command `Search in the current page` or `Cmd-Shift-k`/`Ctrl-Shift-k` searches blocks within a page. [V — Search.md]
- Find in page (Desktop, `initial-version:: 0.8.3`): `Cmd-f` finds text visible or loaded in the current page, including places global Search misses such as query results, linked references, and static pages; navigation via `Cmd-g`/`Shift-Cmd-g`; non-visible text must be made visible first (expand blocks, scroll to load). [V — Find in page.md; D]

### 2.5 Filtering linked references

- Next to linked references, a funnel-icon filter lists the links (brackets or hashtags) present in the linked references. Click includes a value (only matching blocks show); Shift-click excludes it (matching blocks hidden). Active include filters turn green, exclude red. Logseq remembers the filter per page on return. [V — How to filter linked references.md]

### 2.6 Documentation gaps found (reported, not filled by invention)

- `Journals page.md` is a TODO stub; the tutorial page carries the actual content. [V; U — reference-level docs absent]
- `Linked References.md` is a TODO stub. Behavior is partially documented elsewhere: filtering (2.5), backlinks/unlinked references (chunk 1), embed exclusion from Linked References (chunk 1). [V; U]
- `Knowledge Graph.md` "Functionality" section is a TODO. [V; U]

### 2.7 Filename format (Desktop, storage mapping)

- Every page is stored as an individual file named from the page title; special characters (`/`, `?`) need encoding, which the "filename format" handles. Two formats: `:legacy` (percent-encoding, older versions used `.` for `/` and `_` for special characters, with `title::` properties to disambiguate) and `:triple-lowbar` (triple underscore `___` for `/`, percent-encoding for other characters, no auto `title::` needed). Feature `initial-version:: 0.8.9`; new graphs since 0.8.9 default to `:triple-lowbar`. [V — Filename format.md; D]
- Stored per graph in config.edn as `:file/name-format`; synced with the graph if sync is set up. A settings panel converts formats with rename previews, optional/required/breaking indicators, and a documented "point of no return"; re-indexing on all clients is required afterward. [V — Filename format.md]

### 2.8 Docs graph's own ontology (demonstrated usage)

- The docs graph organizes itself with a class hierarchy rooted at `Thing` (Class, DataType, Boolean, String, Uri, FeatureTag, Feature, Command, Property, Platform, UI Element, Whiteboard/Tool, Whiteboard/Object), where a class "groups pages that share a common set of properties" and child classes inherit parent properties. [V — Graph Overview.md]
- The same page demonstrates live `page-property` queries with display-config block properties in use: `query-table:: true`, `query-properties:: [:page :type :platforms :description :initial-version :tags]`, `query-sort-by:: page`, `query-sort-desc:: false`. [V — Graph Overview.md, demonstrated usage; I — these properties are shown in use, not specified by a reference page]

## 3. Proposed Learning Hub design (proposal, not Logseq documentation)

Per-capability data-model hints. All of section 3 is proposal.

- Daily note as an auto-created page keyed by date: one node per calendar day, created at local midnight (configurable), with its title format user-configurable from a fixed format list. Date links anywhere resolve to that day's node, so "send to future self" is just a forward date link surfaced via backlinks. [I — informed by 2.1]
- Journal toggle and format as workspace settings, not per-page data. [I]
- Graph view as a projection: nodes = pages, edges = reference index from chunk 1's proposal; page-graph = the same projection filtered to one hop neighborhood. (Hop count is not specified in the docs; filter definition is proposal.) [I; U — docs do not specify what the page graph includes]
- Orphan detection as a maintenance query over the reference index (pages with no inbound links), matching the All pages "remove orphaned pages" affordance. [I — informed by 2.3]
- Search as an index over page titles, block text, file names, and command names, with accent folding as a config flag and an explicit rebuild-index operation; block search scoped to page content only. [I — informed by 2.4]
- Per-page reference filters stored as view state (include/exclude sets), persisted per page. [I — informed by 2.5]
- Title-to-storage mapping behind a format strategy interface (legacy vs triple-underscore-style encodings), per-workspace setting, only if Learning Hub is file-backed; if DB-backed, this capability disappears. [I — informed by 2.7]

## 4. Acceptance checks (proposed tests only)

- [ ] Opening the app lands on today's daily page; at local midnight a new dated page exists and is the new landing page. (Tests 2.1)
- [ ] A block on any page linking `[[tomorrow's date]]` appears in that future date page's linked references. (Tests 2.1)
- [ ] Changing the journal title format changes new journal page titles without rewriting existing ones. (Tests 2.1; behavior assumption proposal)
- [ ] The page graph in the sidebar shows only nodes connected to the current page. (Tests 2.2)
- [ ] All-pages view sorts, searches, filters to journal pages, deletes selected pages, and lists orphaned pages for removal. (Tests 2.3)
- [ ] Global search finds pages, blocks, files, and commands; block results come only from page bodies; accented query matches unaccented text by default and stops matching after the accent-folding flag is disabled and the index rebuilt. (Tests 2.4)
- [ ] In-page find locates text inside rendered query results that global block search does not return. (Tests 2.4)
- [ ] Setting an include filter on a page's linked references hides non-matching blocks; the filter is still applied after leaving and returning to the page. (Tests 2.5)

## 5. Overlap with already delivered chunks

- Obsidian graph chunk: both products have a global graph view and a local/page graph; that overlap is noted, but Logseq's page here is largely a stub (2.6), so the only verified Logseq graph facts are the two entry points above. No Obsidian content repeated.
- Obsidian sync chunk: Logseq filename-format syncs per graph if sync is set up (2.7); Logseq Sync itself is out of this area's scope and was not covered. Obsidian daily-notes/search content was not in the delivered list; 2.1 and 2.4 are new.
- Obsidian Search chunk (delivered): Obsidian's search operators and search UX are covered there. Section 2.4 intentionally carries only Logseq-specific facts (modal filters, block-search scope limited to page bodies, desktop full-text with out-of-order matching, accent folding config, rebuild-index command, Find-in-page vs Search split); generic search concepts are not re-explained.
- Obsidian Bases chunk (delivered): Bases' query syntax, filters and formulas are the Obsidian-side baseline for query primitives. This chunk adds no query primitives; Logseq's own query engine is chunk 2 of this area, and the Graph Overview query-* display properties in 2.8 are Logseq-specific demonstrated usage, not Bases overlap.
- Obsidian links chunk: linked-reference filtering (2.5) is Logseq-specific view state over backlinks; chunk 1 of this Logseq area covered backlinks themselves, cross-referenced not repeated.
- Obsidian Daily notes chunk: not in the delivered list relayed to me; if it has since been delivered, 2.1 should be diffed against it and reduced to Logseq-specific deltas (midnight auto-creation, linked-references resurfacing, 14 title formats). [I — based on the delivered list I was given]
- Notion chunk 1 (automations): no overlap.
- AppFlowy inventory: no overlap.
- Logseq chunks 1-2: journals leverage date links/backlinks (chunk 1) and `between`/journal queries (chunk 2); cross-referenced only.

## 6. Source ledger (exact URLs, commit-pinned)

Official, `logseq/docs@db1d242dfb09b56013bfd8c16d55fba0788c48de`:

1. https://raw.githubusercontent.com/logseq/docs/db1d242dfb09b56013bfd8c16d55fba0788c48de/pages/Journals%20page.md
2. https://raw.githubusercontent.com/logseq/docs/db1d242dfb09b56013bfd8c16d55fba0788c48de/pages/Getting%20started%20with%20the%20Journals%20page.md
3. https://raw.githubusercontent.com/logseq/docs/db1d242dfb09b56013bfd8c16d55fba0788c48de/pages/setting___enable%20journals.md
4. https://raw.githubusercontent.com/logseq/docs/db1d242dfb09b56013bfd8c16d55fba0788c48de/pages/setting___preferred%20journal%20format.md
5. https://raw.githubusercontent.com/logseq/docs/db1d242dfb09b56013bfd8c16d55fba0788c48de/pages/Filename%20format.md
6. https://raw.githubusercontent.com/logseq/docs/db1d242dfb09b56013bfd8c16d55fba0788c48de/pages/Graph%20Overview.md
7. https://raw.githubusercontent.com/logseq/docs/db1d242dfb09b56013bfd8c16d55fba0788c48de/pages/Page%20graph.md
8. https://raw.githubusercontent.com/logseq/docs/db1d242dfb09b56013bfd8c16d55fba0788c48de/pages/Linked%20References.md
9. https://raw.githubusercontent.com/logseq/docs/db1d242dfb09b56013bfd8c16d55fba0788c48de/pages/Knowledge%20Graph.md
10. https://raw.githubusercontent.com/logseq/docs/db1d242dfb09b56013bfd8c16d55fba0788c48de/pages/All%20pages.md
11. https://raw.githubusercontent.com/logseq/docs/db1d242dfb09b56013bfd8c16d55fba0788c48de/pages/Search.md
12. https://raw.githubusercontent.com/logseq/docs/db1d242dfb09b56013bfd8c16d55fba0788c48de/pages/How%20to%20filter%20linked%20references.md
13. https://raw.githubusercontent.com/logseq/docs/db1d242dfb09b56013bfd8c16d55fba0788c48de/pages/Find%20in%20page.md
