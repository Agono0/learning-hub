# Known-red baseline

Recorded 2026-12-02 against main `99533427c7a4d210731e6b69d6d2cf6306a7d604` (run 46782138836, workflow_dispatch, full run).

The gate is "no new failures beyond this list", not "all green": a batch passes when typecheck,
build and E2E are green and the unit and Playwright runs add nothing here. A baseline failure that
turns into a different failure is a new failure and does not pass.

These failures predate the 2026-12-02 merges: the only difference between main `2daa60710` and
main `99533427c` is `docs/decisions/DECISIONS.md`, so every spec and source file below is
byte-identical on both trees and fails identically on the earlier one.

## Unit tests (affected workspaces) - 2 failed of 5323

- `apps/web/tests/review-setup-a11y.test.ts` > review setup accessibility contract > names the session size input
- `apps/web/tests/review-setup-a11y.test.ts` > review setup accessibility contract > keeps exactly one primary Start session button on the setup screen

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
- `tests/ui/print-shots.spec.ts:52:3 › print view, both layouts (light en)`
- `tests/ui/print-shots.spec.ts:52:3 › print view, both layouts (dark en)`
- `tests/ui/print-shots.spec.ts:52:3 › print view, both layouts (light ar)`
- `tests/ui/print-shots.spec.ts:52:3 › print view, both layouts (dark ar)`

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

## Shard results in the run that produced this baseline

The per-shard counts below are the runner's own summary. The lists above are the test names the logs
named; where a count is larger than its list, the extra case aborted before Playwright named it and
is not enumerated here.

- shard 1/4: 12 failed, 185 passed
- shard 2/4: 2 failed, 196 passed
- shard 3/4: 4 failed, 198 passed
- shard 4/4: study-session and sync-diagnostics-panel cases failed, 173 passed
