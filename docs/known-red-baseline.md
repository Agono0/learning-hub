# Known-red baseline

Recorded 2026-12-02 against main `99533427c7a4d210731e6b69d6d2cf6306a7d604` (run 46782138836, workflow_dispatch, full run).

The gate is "no new failures beyond this list", not "all green": a batch passes when typecheck,
build and E2E are green and the unit and Playwright runs add nothing here. A baseline failure that
turns into a different failure is a new failure and does not pass.

These failures predate the 2026-12-02 merges: the only difference between main `2daa60710` and
main `99533427c` is `docs/decisions/DECISIONS.md`, so every spec and source file below is
byte-identical on both trees and fails identically on the earlier one.

## Unit tests (affected workspaces) - 0 failed

The two `review-setup-a11y` failures that used to be here are fixed: #1350 (2e215de90) pinned the
catalog keys the page renders, and the unit job on `4c042394c` passed with 1909 and 3685 tests and
zero failures. They are removed rather than kept "for safety": a baseline entry that no longer fails
is a pre-excused red waiting to absorb a real one.

## Playwright UI smoke - four clusters

### Databases (shard 1/4 reported 12 failed of 197; the log names 11)

- `tests/ui/databases-calendar.spec.ts:2:1 › calendar setup drafts, range rendering, overflow, zone navigation and day creation persist`
- `tests/ui/databases-chart.spec.ts:2:1 › chart drafts, aggregates, table, negative refusal and narrow RTL rendering`
- `tests/ui/databases-grid.spec.ts:4:1 › range paste, fill handle, undo, and import as a new database`
- `tests/ui/databases-list.spec.ts:2:1 › list drafts groups unique selection editing persistence and narrow RTL`
- `tests/ui/databases-mapping-memory.spec.ts:3:1 › remembers a mapping, then flags it stale after the property is trashed`
- `tests/ui/databases-table-presentation.spec.ts:2:1 › table bounds draft persistence fixed window pins and RTL`
- `tests/ui/databases-timeline.spec.ts:2:1 › timeline setup, scales, grouped bars/list, viewer zones and reviewed dates persist`
- `tests/ui/databases-view-errors.spec.ts:12:1 › a held refresh cannot wipe a refused Review`
- `tests/ui/databases-xlsx.spec.ts:4:1 › imports an Excel sheet with typed dates and a sheet picker`
- `tests/ui/l1-databases-screens.spec.ts:201:1 › row views render in light and dark, and stay still under reduced motion`
- `tests/ui/l1-databases-screens.spec.ts:252:1 › row views render in Arabic RTL`

### Card replace (shard 1/4)

- `tests/ui/card-replace-shots.spec.ts:85:3 › card replace, preview and run (dark en)`
- `tests/ui/card-replace-shots.spec.ts:85:3 › card replace, preview and run (light ar)`
- `tests/ui/card-replace-shots.spec.ts:85:3 › card replace, preview and run (dark ar)`

### Print (shard 3/4)

- `tests/ui/print-shots.spec.ts:52:3 › print view, both layouts (light en)`
- `tests/ui/print-shots.spec.ts:52:3 › print view, both layouts (dark en)`
- `tests/ui/print-shots.spec.ts:52:3 › print view, both layouts (light ar)`
- `tests/ui/print-shots.spec.ts:52:3 › print view, both layouts (dark ar)`

Four specs, listed once. This block used to repeat all four, so the cluster read as eight and a shard
failing eight times would have looked baseline-clean.

### Study session and sync diagnostics (shard 4/4)

- `tests/ui/study-session.spec.ts:134:3 › study session renders cleanly (desktop)`
- `tests/ui/study-session.spec.ts:134:3 › study session renders cleanly (narrow)`
- `tests/ui/study-session.spec.ts:134:3 › study session renders cleanly (reduced-motion)`
- `tests/ui/study-session.spec.ts:241:3 › study session says which filter emptied the list (desktop)`
- `tests/ui/study-session.spec.ts:241:3 › study session says which filter emptied the list (narrow)`
- `tests/ui/sync-diagnostics-panel.spec.ts:153:5 › sync diagnostics panel states › renders the healthy report in English`
- `tests/ui/sync-diagnostics-panel.spec.ts:157:5 › sync diagnostics panel states › renders the healthy report in Arabic RTL`
- `tests/ui/sync-diagnostics-panel.spec.ts:153:5 › sync diagnostics panel states › renders the error report in English`
- `tests/ui/sync-diagnostics-panel.spec.ts:157:5 › sync diagnostics panel states › renders the error report in Arabic RTL`
- `tests/ui/sync-diagnostics-panel.spec.ts:153:5 › sync diagnostics panel states › renders the empty report in English`
- `tests/ui/sync-diagnostics-panel.spec.ts:157:5 › sync diagnostics panel states › renders the empty report in Arabic RTL`

## Open defects (not baseline)

An entry here is red on main and is not excused. It has an owner to find and it stays a failure.

### Capacity screen: "capacity says it has no measurement instead of showing an empty one"

`apps/web/tests/ui/diagnostics-shots.spec.ts:164`, Playwright shard 1/4. It has failed on every full run since #1353 added the spec and the page together (95f82fc4a); shard 1 went from 12 failed to 13 on run 46810739075. It is not one of the baseline failures and was never green.

The spec stubs `/api/diagnostics/capacity` with a 404 and expects the sentence "No measurement has been written yet". The page does render that sentence on a failed query (`diagnostics.capacity.unmeasured`), so the behaviour the spec guards exists. The failure message was not recoverable from the CI annotations. Hypothesis, not verified: `Providers.tsx` builds the QueryClient with react-query's default of 3 retries, so `isError` only turns true after about 7 seconds of backoff, and the spec's `toBeVisible()` gives up after the default 5 seconds. If that is the cause, the page should stop retrying a 404 (`retry: false` on that query), not the spec lengthen its wait, and the fix must keep the honest-dash text: no fixture capacity.

Left open because #1423 (`feat(diagnostics): the capacity screen shows the observability contract`) rewrites the same page, and a fix here would collide with it. Whoever resumes the diagnostics lane takes it with #1423.

## Shard results in the run that produced this baseline

The per-shard counts below are the runner's own summary. The lists above are the test names the logs
named; where a count is larger than its list, the extra case aborted before Playwright named it and
is not enumerated here.

- shard 1/4: 12 failed, 185 passed
- shard 2/4: 2 failed, 196 passed
- shard 3/4: 4 failed, 198 passed
- shard 4/4: study-session and sync-diagnostics-panel cases failed, 173 passed
