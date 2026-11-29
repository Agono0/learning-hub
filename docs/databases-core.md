# Database and view contracts, bundle 3a

A pure core foundation under `packages/core/src/databases`. This is partial
DBS-001.2, DBS-002, DBS-003.1 to 003.3, DBS-006, DBS-010.1 and DBS-011 to 015/019.
It is not a persisted database UI, a formula system or a completed bundle 3.
No table, migration, sync, dependency, secret or economy change is included.

## Contracts

Stable ULIDs identify databases, properties, rows, row pages and views. A
new database has one title property and a table view. A title cannot be deleted
or added again. Property rename and reorder leave cell values and row identities
alone. Soft deletion retains values, and restore makes them readable again.
A property used by a query cannot be deleted until filters, sorts and grouping
are cleared. The pure model does not schedule retention purges.

Rows refer to distinct page IDs. Title is stored once on the row metadata, not
in its cell map. A persistence adapter must keep that title and the row page
consistent transactionally, and must create/trash/restore its page in the same
transaction. This slice creates no pages and does not modify existing task,
board, note, card or planner storage. Row values are validated, computed
timestamps cannot be written as cells, and stale edit times are rejected.

The fixed property registry supports title, plain text, finite number, select,
multi-select, date/range, checkbox and computed created/edited timestamps.
Text limits count UTF-8 bytes. Select values store IDs; label/color changes
require no cell writes. Removing an option still used by a cell is refused,
not silently cleared. Dates distinguish calendar days from offset timestamps,
validate ranges and timezone names, and never shift an all-day stored value.
Numeric display uses Intl for plain/percent/currency. Arabic numeric input
parsing, rich text, files, relations, formulas, plugins and data-loss conversion
previews are not implemented.

Each table or board view owns a versioned configuration. Duplicate copies the
configuration, not the rows, without aliasing nested config. Layout conversion
keeps filters/sorts; board conversion needs an explicit supported grouping.
Deleting the final view is refused. Deleting a default view selects a remaining
view. A show-new-properties flag controls visibility additions.

Nested AND/OR filters are bounded by depth and total condition count. Operators
and operand types are checked against property types before a query scans rows.
Empty conjunction is true and empty disjunction false. Zero and false are not
empty. Empty cells do not satisfy ordering comparisons. Sorting is locale-aware,
uses manual position and ID as deterministic tie-breaks, and keeps empty values
last in either direction. Query results are offset windows with a total and
next offset. Group counts and row IDs describe that returned window, not all
matching rows. Multi-select rows may appear in multiple groups; option groups
follow option order and the missing-value group has a distinct null key.

## Limits and gaps

Bounds are 100 active properties, 200,000 active rows, 50 views, 1,000 options,
100 KB per text cell, 8 filter levels, 100 filter nodes and 1,000 returned rows.
These are validation bounds, not measured performance promises. The in-memory
query baseline scans and sorts the supplied rows. It is not SQL pushdown,
incremental maintenance, indexed full-text search or a stable cursor under
concurrent edits. It claims no 10k/100k latency target. Relative-date filters,
rollups, import/export, bulk edits, row reorder, keyboard table/board UI,
permissions, lock inheritance and collaboration are future work.

Storage adapters validate a loaded state at their trust boundary. Inputs must be
plain data from an authorized, workspace-scoped adapter; no expression code is
executed. This core alone is not an authorization layer. Returned unchanged
substructures can share references for efficiency, so consumers must treat state
as immutable. Only changed caller-supplied value/config objects are cloned.

## Verification

Unit suites cover property shapes, Unicode byte limits, date/range errors,
stable IDs and no cell rewrites, title/computed invariants, soft delete/restore,
nested filters and limits, locale sorts, grouping, windows and independent views.
The PR description records the checks actually run. There is no visual UI in
this slice, so no browser-render claim.
