# Find sources in the Reading library

Search titles, choose a source kind or choose queued/reading/done status, then
load more matching sources. Filters are applied before the page limit. This is
literal title search, not full-document, semantic or AI search. Percent,
underscore and backslash are literal characters. All statuses includes older
custom status values, without creating a new status workflow.

The list is ordered by priority descending, then id descending to break ties.
It reports loaded sources, not a counted total. Offset pages are not a snapshot:
new sources or changing priorities can shift items between pages. Duplicate ids
are hidden, but an item shifted before the current offset can still be missed.
Refresh from start restarts the list. Scope changes start a separate query and
do not let a late older response replace the current results.

Filtering never selects another source, advances a fragment, changes priority or
status, starts SQ3R or generates cards. A selected source outside the loaded
results stays open, with a notice and Clear filters when applicable. Selection
may also be outside the list simply because its page has not been loaded yet.
Ingest, source mutations, study modes and resurfacing use their existing flows.

Loading, empty library, no matches, request failure and continuation failure are
separate states. A failed next-page request keeps existing rows and offers a
retry of that next page. There are no persisted filters or new background jobs.

## Existing API compatibility

Queryless GET /api/reading still returns the legacy `{ sources }` envelope with
the existing 200-row cap. Scoped requests add `q`, `kind`, `status`, `limit` and
`offset` to that same endpoint. They return sources, hasMore, nextOffset and scope.
The title query is bounded to 200 characters, limit to 1–100 and offset to
0–100000. The UI loads 24 at a time. Invalid filters and bounds return 400.
There is no new service, endpoint, index, schema or migration.

## Verification

Real isolated DB fixtures include more than 200 equal-priority sources and a
low-priority source that must be reached through filtering. Tests cover literal
search, deterministic ordering, continuation, API compatibility, invalid bounds
and no-write GET behavior. State/browser fixtures cover reset, late responses,
retry, deduplication and active selection. Browser fixtures are not proof of a
live ingest, live reading session or snapshot-consistent pagination.
