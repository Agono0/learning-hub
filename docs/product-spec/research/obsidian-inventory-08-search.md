# Obsidian Search — docs-only research chunk

Area: Obsidian → Search (third chunk; Properties and Bases delivered before it). Claim tags: `[V]` source-verified, `[D]` dated/version-bound, `[I]` inferred, `[U]` unknown.

## 1. Sources and fetch measurements

| #   | URL                                     | Status                                                 | Measured time                                                                                             |
| --- | --------------------------------------- | ------------------------------------------------------ | --------------------------------------------------------------------------------------------------------- |
| C1  | https://help.obsidian.md/plugins/search | Fetched, full page body ("Search - Obsidian Help")     | 588 ms wall clock (`date +%s%3N` around the call), two-URL call with the failed C2, 2026-11-29 ~00:47 EET |
| C2  | https://help.obsidian.md/search         | INACCESSIBLE: CRAWL_NOT_FOUND; the canonical URL is C1 | same call as C1                                                                                           |

## 2. What the Search core plugin documents [V C1]

### 2.1 Basics

- Search is a core plugin for finding data in the vault with search terms and operators; it lives in the left sidebar and opens with `Ctrl+Shift+F` / `Cmd+Shift+F`. Searching inside the active note is a separate feature (Find and replace). [V C1]
- Selecting text in the editor and opening Search with the keyboard shortcut searches the selected text; opening Search with an empty field lists recent search terms. [V C1]
- Files matching Settings → "Excluded files" patterns do not appear in results. [V C1]
- Search covers only the contents of notes and canvases; by default only paths/filenames of notes and canvases are searchable, and `path:`/`file:` operators extend that to any file in the vault. [V C1]

### 2.2 Search-term language [V C1]

- Each word matches independently per file. Exact phrases use double quotes; quotes inside phrases are escaped with backslash. [V C1]
- Space-separated words are AND (`meeting work` = both present); `OR` for either; the two combine, and parentheses control priority (`meeting (work OR meetup) personal`). [V C1]
- Negation with a leading hyphen, including grouped negation (`meeting -(work meetup)` = meeting but not both work and meetup). [V C1]
- `<` and `>` comparisons work when wrapped in square brackets or quotes (`[duration:<5]`). [V C1]
- An "Explain search term" action breaks down a complex term in plain text. [V C1]

### 2.3 Operators [V C1]

- `file:` text in filename (any file), e.g. `file:.jpg`. [V C1]
- `path:` text in file path (any file), e.g. `path:"Daily notes/2022-07"`. [V C1]
- `content:` text in file content. [V C1]
- `match-case:` / `ignore-case:` explicit case sensitivity. [V C1]
- `tag:` finds a tag in a file; `tag:#work` does not return `#myjob/work`; documented as often faster and more accurate than full text because it ignores code blocks and non-Markdown content. [V C1]
- `line:` files with at least one matching line; `-line` negates to files where no line matches. [V C1]
- `block:` matches in the same block; documented as potentially slower because Search must parse the Markdown of every file. [V C1]
- `section:` matches in the same section (text between two headings). [V C1]
- `task:`, `task-todo:`, `task-done:`: matches in tasks / uncompleted / completed tasks, block by block. [V C1]
- Operators can nest sub-queries in parentheses, e.g. `task:(call OR email)`. [V C1]

### 2.4 Property search [V C1]

- `[property]` returns files that have the property; `[property:value]` matches property and value; `[property:null]` matches files where the property exists but has no value. [V C1]
- The `null` match works for an empty value but NOT for empty quotes (`""`) or empty brackets (`[]`). [V C1]
- Property and value both allow sub-queries: parentheses, `OR`, double quotes, and regex (example `[status:Draft OR Published]`). [V C1]

### 2.5 Case, sorting, results UI [V C1]

- Search is case-insensitive by default; a "Match case" toggle in the search bar switches to exact case. [V C1]
- Sort orders: File name A→Z (default), File name Z→A, Modified time new→old / old→new, Created time new→old / old→new. [V C1]
- "Copy search results" via the three-dots menu next to the result count. [V C1]
- Settings toggles: Explain search term, Collapse results (hide match context), Show more context. [V C1]

### 2.6 Regular expressions [V C1]

- Wrap in forward slashes (`/\d{4}-\d{2}-\d{2}/`); combinable with operators (`path:/\d{4}-\d{2}-\d{2}/`); Obsidian uses JavaScript-flavored regex. [V C1]

### 2.7 Embedding search results [V C1]

- A `query` fenced code block embeds live search results in a note. Obsidian Publish does not support embedded search results (cross-reference to Publish limitations). [V C1]

## 3. Overlap notes

- Plugins chunk: Search is a core plugin; this chunk is the dedicated deep-dive. Properties chunk: the `[property]` syntax is the "search syntax for properties" it pointed to. Bases chunk: Bases' toolbar Search is a separate, per-base item search ("search for items using their displayed properties") and is not this vault-wide Search. [V C1, B4 of the Bases chunk]
- Publish: the embed limitation is flagged here and belongs to the Publish chunk as well. [V C1]
- Sync/graph/canvas: the only canvas fact is that canvas contents are in scope for search. [V C1]
- Notion chunk 1 / AppFlowy inventory: no new cross-product detail; this chunk is Obsidian-only. [I]

## 4. Proposed Learning Hub design hints (proposal — NOT Obsidian documentation)

- Data model hint (proposal): a query AST supporting implicit-AND terms, OR, grouping, negation, quoted phrases, regex leaves, and typed operators scoped to filename/path/content/tag/line/block/section/task. [I]
- Data model hint (proposal): a metadata predicate form `[key]`, `[key:value]`, `[key:null]` sharing the same sub-query grammar as full-text terms. [I]
- Data model hint (proposal): block/section granularity requires a parsed block index per note, at a documented parse cost. [I]
- Data model hint (proposal): saved/embedded queries as named blocks re-evaluated at render time. [I]

## 5. Proposed acceptance checks (proposed tests only)

- [ ] `a b` returns only notes containing both words; `a OR b` returns either; `a -(b c)` excludes notes with both b and c.
- [ ] A quoted phrase matches exactly, including escaped inner quotes.
- [ ] `tag:#x` does not match `#y/x`.
- [ ] `[status:Draft OR Published]` matches both values; `[key:null]` matches an empty value but not `""`.
- [ ] `task-todo:` matches only uncompleted tasks.
- [ ] Regex terms work standalone and inside `path:`.
- [ ] Excluded-files patterns remove matching notes from results.
- [ ] An embedded query block renders current results.

## 6. Unknown / not covered

- Index internals, incremental indexing, and performance limits are not stated on the Search page. [U]
- Whether search operators apply to attachment file content beyond path/filename matching is not stated. [U]
