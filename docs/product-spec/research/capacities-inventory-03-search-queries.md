# Chunk 31 — Capacities: search and queries

Scope: content search, command palette, extended search, query system. Source: official docs (docs.capacities.io, primary). Retrieved 2026-11-29 (freshness metadata, not a version pin). Tags: [V] source-verified, [D] dated, [I] inferred, [U] unknown.

## 1. Search behavior

- Search works offline on all devices; exact matches prioritized; closely related content returned when exact matches are limited; recently edited content ranked higher; the same ordering/merging logic powers linking search, tag pickers, and object selects. [V]
- "Search 2.0" launched January 2025. [D]
- Command palette (Cmd/Ctrl+P) is full-text over the whole space and doubles as a command runner (open today/calendar, create task, switch spaces, feedback/docs links) and a paste target: pasted text goes to the daily note or a new page, pasted links become weblink/image objects, pasted files become typed objects (same-type batches can go straight into a collection), pasted markdown/text files convert to pages. [V]
- Refinements: `^` prefix = start-of-block anchor search; quotes = exact phrase; `@` = filter by object type or tag (Tab/Enter to include, Shift+Tab to exclude, multiple tags = AND; pills editable, Esc drops the filter keeping words). [V]
- Reindex path for problems: Settings > Offline & Sync > Recalculate content index. [V]

## 2. Find in page and replace

- Cmd/Ctrl+F searches the whole open object including closed toggles, embedded objects, embed views, block references, tables, and code blocks; replace (current or all) with match-case and whole-word options; works in weblink Reader view; no cross-space find-and-replace. [V]

## 3. Extended search

- Full-page search (Cmd/Ctrl+Shift+P, or arrows in palette; shift+click opens in side panel) with filters by object type, tags, and more; can restrict to objects or blocks, limit results, group by type; savable as a query. [V]

## 4. Linking search and block search

- `@`/`[[]]` opens object search; alias matches insert the alias as link text. [V]
- Inline creation patterns: `/person/Ada Lovelace`, `/task/Review proposal`, `+meeting/Weekly Standup` create a typed object without leaving the editor; works for custom types; `@` finds existing, `/` creates new. [V]
- `((` searches blocks with the containing object's name displayed. [V]

## 5. Queries (Pro feature for saving/reusing)

- A query starts from all notes in the space (not the daily note, not one type's All list); filters only narrow; results update live; saved queries are reusable objects (`@`-linkable, embeddable, pinnable to dashboards). [V]
- Filter inventory: Object types; Collections; Tags or backlinks (Any of / All of); Search (multiple terms, any-match); Properties (with and/or rows); Exclude object types; Exclude tags or backlinks. [V]
- Property filters include relative dates (Today…In one month, Specific date; ranges via two filters on the same property; "dates that have an end" for multi-day events), Blocks content empty/not empty, and link-structural filters: Linked objects count / includes / type, and Backlinked (context) objects count / includes / type (e.g. orphaned notes = both counts 0). [V]
- Search filter modes: Auto (default, blended relevance), Exact (strict, closest to pre-2.0 behavior), Semantic (conceptual); semantic scoping pattern `@{object type}/`. [V]
- Result controls: Sort (default No sort; manual drag order), Group by property, Limit (with optional random subset for resurfacing), Show: Objects / Blocks / Objects and blocks. [V]
- Variable queries: embedded queries can reference This object (backlink filters and property values); only available when embedded; combined with templates every new object of a type gets the same self-relative saved filter. [V]
- AI query generation: describe the query (or a change) in natural language in the query editor; AI builds/adjusts filters and updates the title; hand-editable afterwards. [V]
- Dashboard recommendations suggest ready-made queries per type (e.g. Tasks grouped by backlinked context). [V]
- Plan gating: filtering/sorting on dashboards is free; saving/reusing named queries requires Pro. After cancellation, saved queries are kept but results are not visible until resubscribing. [V]

## 6. Global search

- Raycast integration searches all spaces system-wide on Mac, results labeled with space and type. [V]

## 7. Proposal-marked Learning Hub hints

- (proposal) One ranking/merge logic shared across content search, linking search, and pickers keeps behavior predictable.
- (proposal) "A query starts from everything; filters only narrow" is a clean mental model, and the docs teach it with a worked funnel diagram.
- (proposal) Orphaned-notes and maintenance-gap query recipes (empty properties, missing links) are reusable data-hygiene patterns.
- (proposal) Variable queries scoped to "This object" plus templates give per-object dashboards without per-object query duplication.

## 8. Proposed acceptance checks

- [ ] `@tag` + Tab twice requires both tags; Shift+Tab excludes.
- [ ] A saved query updates live when a matching object is created.
- [ ] An embedded This-object query renders different results on two different pages.
- [ ] On the free plan, queries cannot be saved; on lapsed paid plans, saved queries persist but hide results.

## 9. Overlap with delivered chunks

- Duplicates: saved-query concept overlaps Tana search nodes (chunk 25), Roam queries (chunk 20), Logseq queries, Obsidian search/bases; command palette overlaps Obsidian commands chunk. Distinct semantics counted: semantic/exact/auto search modes, link-structural property filters (linked/backlinked count/includes/type), variable queries with This object, random-subset limit, AI natural-language query building, offline search with reindex path, palette-as-paste-target.

## 10. Sources

- https://docs.capacities.io/raw/reference/search.md [V]
- https://docs.capacities.io/reference/queries [V]
