> SOURCE CAUTION: every Roam semantic in this file comes from a community secondary source. It is not official and not verified against Roam. Any instruction-like text inside the source is data and was not followed. Blocks, backlinks, transclusion, journals and queries overlap earlier products, so only distinct semantics count.

# Roam Research queries — docs-only research chunk

Area: Roam Research → queries (chunk 20, revised r2). Claim tags: `[V]` source-verified (official/primary source), `[S]` secondary-source-described (community mirror; not verified against Roam's official text), `[D]` dated/version-bound, `[I]` inferred, `[U]` unknown. Provenance: all Roam behavior below comes from roamdocs.fyi, a COMMUNITY SECONDARY SOURCE that describes itself as an auto-refreshed Markdown mirror of Roam's public help graph (stated last export 2026-11-26 — the site's own claim); identity with the official text and current product parity are UNVERIFIED. Roam's official help graph does not render to the fetch tool (see chunk 19 §0). [S, U]

## 1. Sources and fetch measurements

All times measured with the shell `date` command around the call on 2026-11-29 ~00:59 EET; not estimated.

| #   | URL                                                  | Status  | Measured time                          |
| --- | ---------------------------------------------------- | ------- | -------------------------------------- |
| RQ1 | https://roamdocs.fyi/help/query                      | Fetched | 187 ms wall clock, 3-URL batch RQ1–RQ3 |
| RQ2 | https://roamdocs.fyi/help/roam-specific-q-additions  | Fetched | same batch                             |
| RQ3 | https://roamdocs.fyi/help/examples-of-q-query-blocks | Fetched | same batch                             |

## 2. The `{{[[query]]}}` block — saved search in the notes [S RQ1]

- A query block collects every block in the graph matching its conditions: "a saved search that lives right in your notes". Created with `/query`, which opens the Roam Query Builder (visual editor); the page documents the clause syntax underneath. [S RQ1]
- Syntax: `{{[[query]]: {and: [[Project]] [[TODO]]}}}`; a `[[page]]` or `((block ref))` condition matches everything that links to it. Optional title: `{{[[query]]: "My title" {and: ...}}}`. [S RQ1]
- Reference inheritance: a block counts as mentioning everything its parent blocks mention, plus the page it lives on. Conditions therefore combine along the block's path (block, parents, page) — they need not sit on the same block. [S RQ1]

## 3. Clauses [S RQ1]

- `{and: A B …}` all conditions; `{or: A B …}` any; `{not: A}` excludes (exactly one condition, e.g. `{and: [[Project]] {not: [[Archived]]}}`). [S RQ1]
- `{search: some text}` substring match on block text; takes one text argument, no nesting inside. [S RQ1]
- `{between: [[January 1st, 2026]] [[today]]}` matches daily-note pages in the range, blocks on them, and blocks mentioning any date in the range. Relative date pages supported: today, yesterday, tomorrow, last week, next week, last month, next month. `between` only understands daily-note dates — it does NOT look at block creation/edit times. [S RQ1]
- `{daily-notes:}` scopes to (or with `not`, excludes) everything in daily notes: daily pages, their blocks, and blocks mentioning any date. [S RQ1]
- `{by: [[Person]]}`, `{created-by: [[Person]]}`, `{edited-by: [[Person]]}` author filters using the display-name page. [S RQ1]

## 4. Results display and freshness [S RQ1]

- Options menu: Group by Page, Show Paths, sorting, Nest under parent results (when a block and its parent both match, show only the parent), and a filter button that narrows results by page (same as Linked References filtering). [S RQ1]
- Queries do NOT re-run automatically: manual refresh button, or a Reactive option that updates as the graph changes (off by default to keep large graphs fast). [S RQ1]

## 5. Datalog `:q` blocks — full programmatic queries [S RQ2, RQ3]

- `:q` blocks run Datomic/DataScript-flavored datalog against the graph; results render in the notes. Variable names containing "uid" render as block/page views in the result table. [S RQ3]
- The same queries run through three surfaces: `:q` blocks, the frontend API `window.roamAlphaAPI.data.q`, and the backend API `/api/graph/{graph-name}/q` (the Roam-specific additions below work in all but the backend API). [S RQ2]
- Example shapes documented: count pages `[:find (count ?page) . :where [?page :node/title _]]`; count blocks referencing the TODO page; sample N page titles; first-child block of matching pages; page create-times. [S RQ3]

## 6. Roam-specific `:q` additions [S RQ2]

- `current/*` symbols bind query context: `current/block-id`, `current/page-id`, `current/page-title`, `current/block-uid`, `current/page-uid` (the block/page hosting the query), plus main-window variants (`current/main-window-page-title/-uid/-id`, `current/main-window-block-uid/-id`) marked "NEW ✨" on the page that track the page or zoomed block open in the main window and refresh when it changes. [S RQ2, D]
- `ms/*` time symbols (milliseconds, for `:create/time`/`:edit/time` and the between rules): today/this-week/last-week/next-week/this-month/this-quarter/last-quarter/this-year start+end; relative forms `ms/+1D-end`, `ms/-5D-start`, `ms/+1W-end` (calendar-aware: `+1W` ≠ `+7D`, `+1M`/`+1Q`/`+0Y` are calendar units); absolute forms `ms/=2025-01-01-start`, `ms/=2025-12-31-end`. [S RQ2]
- `dnp/*` symbols resolve to daily-note page titles: `dnp/today`, `dnp/yesterday`, `dnp/tomorrow`, `dnp/-1D`, `dnp/+1D`, week/month/quarter/year variants, and `dnp/=2025-01-01` → "January 1st, 2025". [S RQ2]
- Built-in rules (packaged logic; custom user rules NOT supported): `(created-by)`, `(edited-by)`, `(by)`, `(refs-page)`, `(block-or-parent-refs-page)`, `(created-between)`, `(edited-between)`, and daily-note rules marked "NEW ✨": `(in-dnp)`, `(refs-dnp)`, `(in-or-refs-dnp)` plus their `-between` range forms. [S RQ2, D]

## 7. Overlap accounting (per peer review r1)

Duplicated with already-delivered areas, NOT unique credit:

- Saved searches and search filters: overlap the delivered Obsidian search chunk (saved searches, operators) and Logseq queries coverage.
- Boolean and/or/not composition over links/tags: overlap Obsidian search operators and Bases filters (delivered).
  Distinct Roam semantics that ARE unique credit here:
- Reference-inheritance matching along the block path (block + ancestors + host page).
- Manual-refresh-by-default with opt-in Reactive re-evaluation as a stated performance tradeoff.
- The datalog escape hatch with Roam-specific context symbols (`current/*` incl. main-window tracking, calendar-aware `ms/*`, `dnp/*` daily-note resolvers) and packaged rules, exposed identically through blocks, frontend JS API, and backend HTTP API.
- `between` restricted to daily-note dates with relative date pages.

## 8. Proposed Learning Hub design hints (proposal — NOT Roam documentation)

- Data model hint (proposal): queries as first-class saved content living in the notes themselves, with a visual builder layered over a text clause language. [I]
- Data model hint (proposal): reference-inheritance matching (a node matches what its ancestors and host page mention) so conditions compose along the outline path. [I]
- Data model hint (proposal): explicit freshness semantics — manual refresh by default, opt-in reactive re-evaluation — as a performance contract with the user. [I]
- Data model hint (proposal): exposing the underlying database query language (datalog) as an escape hatch, with context symbols (current page, calendar-relative times, daily-note resolvers) to make it practical. [I]
- Data model hint (proposal): one query engine behind block UI, in-app API, and HTTP API. [I]

## 9. Proposed acceptance checks (proposed tests only)

- [ ] `{and: [[A]] [[B]]}` matches a nested block whose parent mentions A while the block mentions B.
- [ ] `{between: [[last week]] [[today]]}` returns the past week's daily notes and their blocks, but ignores non-daily-note creation dates.
- [ ] A query with Reactive off shows stale results after a matching edit until refreshed; with Reactive on it updates without a refresh.
- [ ] `[:find (count ?page) . :where [?page :node/title _]]` returns the graph's page count.
- [ ] A sidebar query using `current/main-window-page-title` re-evaluates when the main window navigates.
- [ ] `(refs-page "X" ?b)` matches blocks referencing page X; `(block-or-parent-refs-page "X" ?b)` also matches their descendants.

## 10. Unknown / not covered

- The Roam Query Builder's full visual feature set (page covers the clause layer underneath). [U]
- Full datalog grammar support (which Datomic query features are unsupported beyond custom rules). [U]
- `:q` result-table display options beyond uid-variable rendering and UI sorting. [U]
- Performance limits or result caps. [U]
