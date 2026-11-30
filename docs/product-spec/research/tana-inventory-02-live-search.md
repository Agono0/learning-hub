# Tana live search and query builder — docs-only research chunk

Area: Tana → live search (chunk 25). Claim tags: `[V]` source-verified, `[D]` dated/version-bound, `[I]` inferred, `[U]` unknown. Sources are Tana's own documentation domain (outliner.tana.inc) — primary source. Retrieval date 2026-11-29 is freshness metadata, not a version pin.

## 1. Sources and fetch measurements

All times measured with the shell `date` command around the call on 2026-11-29 ~01:02 EET; not estimated.

| #   | URL                                                   | Status                                                         | Measured time                                                    |
| --- | ----------------------------------------------------- | -------------------------------------------------------------- | ---------------------------------------------------------------- |
| T4  | https://outliner.tana.inc/learn/features/search-nodes | Fetched                                                        | 198 ms wall clock, 3-URL batch with T3 (fields, chunk 24) and T5 |
| T5  | https://outliner.tana.inc/help/search-and-finding     | Fetched (not yet mined; reserved for search/navigation detail) | same batch                                                       |

## 2. Search nodes — live queries in the outline [V T4]

- A search node is a live query stored in the outline (magnifying-glass bullet). It retrieves nodes from ANY workspace you can access; results are REFERENCES — editing a result edits the original everywhere. [V T4]
- Freshness semantics: live searches run only when expanded; they do NOT run in the background while collapsed. A "Run once" button refreshes while the query builder is open. [V T4]
- Result cap: 2500 nodes maximum; over-cap queries refuse to run and ask for a narrower query. The visible result limit is adjustable via "Set result limit to". [V T4]
- Adding nodes from the result list creates them on the search node's workspace daily page, attempting to match the query conditions; failures show as "mismatch". Views (table etc.) apply to search results like any children. [V T4]
- Creation: command line "Find nodes" (guided), or `?` + "Create search node" for an empty query. [V T4]

## 3. Query builder and linter [V T4]

- The query builder composes conditions (top level is implicitly AND-wrapped); a linter shows the query as plain code with canonical forms (e.g. `Tag:task`, `is:Done`, `StringMatch:"x"`, `fieldName==value`, `DescendantOf:node`, `LinksTo:node`). [V T4]

## 4. Operator inventory (documented) [V T4]

- Object operators: a reference (descendants only; referencing a Workspace scopes to it), a supertag (instances), a field definition (nodes where set), field with values (`==`, any-of), plain text, a date (name contains date), regex between `/…/`. [V T4]
- Checkbox keywords: TODO, DONE, NOT DONE, DONE LAST [n] DAYS, OVERDUE (legacy, based on the system Due date field). [V T4]
- Created/edited: CREATED LAST [n] DAYS, EDITED LAST [n] DAYS, EDITED BY [email] LAST [n] DAYS / ANYTIME. [V T4]
- Node-type keywords: IS TAG, IS FIELD, IS CALENDAR NODE, IS SEARCH NODE, IS COMMAND, IS PUBLISHED, IS CHAT (AI chats), IS ENTITY. [V T4]
- Content keywords: HAS FIELD, HAS TAG, HAS MEDIA/AUDIO/VIDEO/IMAGE, FOR DATE [yyyy-mm-dd]. No HAS PDF: documented workarounds are HAS MEDIA + NOT audio/video/image, or searching the hidden mime-type system field copied from a debugged node. [V T4]
- Scope keywords: PARENTS/GRANDPARENTS DESCENDANTS (excluding references), …WITH REFS, and …WITH NON SEARCH REFS (ignores references produced by search nodes themselves — prevents a negated search from oscillating between runs; these variants are NOT in the keyword picker and the linter renders them identically to WITH REFS). IN LIBRARY, ON DAY NODE, SIBLING NAMED "x". [V T4]
- Field operators: >AND, >OR, >NOT (one clause each), >LT, >GT (numbers and dates), >LINKS TO (backlink search), >CHILD OF, >OWNED BY (child = any first-level child incl. references; owned = the single permanent parent), >COMPONENTS REC (recursive Part of walk, experimental, slow on large trees), >DATE OVERLAPS. [V T4]
- Field values: PARENT / GRANDPARENT (relative to the search node), with dot notation (`PARENT.Description`), calendar granularity awareness, and date arithmetic (`PARENT-7`, `PARENT.Due date+3`); FOR RELATIVE DATE (yesterday/today/tomorrow, last/this/next week/month/year, plus NEXT 14 DAYS / LAST 3 MONTHS / PAST 2 YEARS; day counts roll, week/month/year use whole calendar periods); system nodes "Set" / "Not Set" (has any value) and "Defined" / "Not Defined" (field actually added or edited at least once — a template field with no default is NOT Defined on a fresh node). [V T4]
- Reading ancestors beyond grandparent: bake `${sys:owner.Field}` chains into a title expression and search the title (documented workaround). [V T4]
- Documented patterns: searches inside day-supertag templates (PARENT = the day), searches inside supertag templates (PARENT = the instance, e.g. a #person's meetings), overdue-tasks query (checkbox + date older than PARENT on the daily page). [V T4]

## 5. Overlap accounting (per peer standard)

Duplicated with delivered areas, NOT unique credit: saved queries living in the notes (Roam chunk 20, Obsidian Bases/search); boolean AND/OR/NOT with field operators (Notion filters, Obsidian search operators); relative-date filters (Roam `between`, Notion date filters).
Distinct Tana semantics that ARE unique credit: results-as-editable-references; expand-to-run freshness (no background evaluation); the 2500-node hard cap with refusal; the owned-by vs child-of distinction grounded in single ownership; WITH NON SEARCH REFS anti-oscillation variants; PARENT/GRANDPARENT dot-notation and date arithmetic inside field values; Set/Not Set vs Defined/Not Defined four-state field-existence model; template-relative searches (PARENT = day or instance).

## 6. Proposed Learning Hub design hints (proposal — NOT Tana documentation)

- Data model hint (proposal): query results as live references into the same store, so a search is a view, not a copy — edits in results write through. [I]
- Data model hint (proposal): lazy evaluation (run on expand) with a hard result cap as the scaling contract. [I]
- Data model hint (proposal): relative context variables (PARENT/GRANDPARENT) that make one saved query reusable inside every instance of a template. [I]
- Data model hint (proposal): distinguish "has any value" from "field was ever materialized" in the existence model. [I]

## 7. Proposed acceptance checks (proposed tests only)

- [ ] A search node's results are references: editing one updates the source node everywhere.
- [ ] A collapsed search node does not re-run on graph changes; expanding it refreshes results.
- [ ] A query matching more than 2500 nodes refuses to run and asks to be narrowed.
- [ ] `PARENT.Due date+3` inside a day template resolves relative to that day.
- [ ] "Defined" does not match a freshly tagged node whose template field has no default; "Set" does not match an empty field.
- [ ] A NOT-PARENTS-DESCENDANTS-WITH-NON-SEARCH-REFS query does not drop nodes it surfaced on its previous run.

## 8. Unknown / not covered

- The Search and navigation page (T5) — fetched but not yet mined (global search, navigation). [U]
- Performance characteristics beyond the documented caps. [U]
- Whether queries can be composed/nested as saved sub-queries. [U]
