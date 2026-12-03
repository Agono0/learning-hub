# 03 Databases, formulas, views

FINAL (spec batch 1): 10,140 lines in 40 files. Closed by order, no further batches in this pass. No active writer at close; the folder was last edited on Nov 29 and is final as it stands.

## Where the code actually lives

A note from lane A2, added after auditing this folder against the tree. Several entries name a per-topic module in their Repo placement line: `filter-text.ts`, `filter-number.ts`, `filter-date.ts`, `sort-text.ts`, `group-select.ts` and about a hundred more of that shape. Those files were never created. The implementation consolidated instead, and the consolidation is the working design:

- Filter operators: `packages/core/src/databases/operators.ts` (registry, matching, empty and junk rules), with the tree, budgets and ordering in `filters.ts`.
- Sorting and grouping: `sort.ts` and `grid-groups.ts`.
- Query execution: `query.ts`.
- Property registry and cell semantics: `properties.ts`, with the per-type modules that earned their own file: `relation.ts`, `rollup.ts`, `autonumber.ts`, `uniqueness.ts`, `rules.ts`, `button.ts`.
- View config load, repair and defaults: `view-config.ts` and `presentation.ts`.
- Grid, board, calendar, timeline, chart, gallery, feed and form rendering: `apps/web/src/components/databases/`.

Read a Repo placement name as a proposal about where the behaviour belongs, not as a path to check. A missing `filter-text.ts` is not a missing feature: the text operators are in `operators.ts` with tests in `database-view-operators.test.ts`. This note exists because the opposite reading produces a gap list of roughly a hundred phantom files.
