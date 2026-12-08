# Seat-ratchet scanner port

`scan_main.py` is a Python 3 port of `scanSeatViolations` in
`apps/web/tests/helpers/seat-scan.ts`, for measuring the workspace-seat ratchet
in an environment where nothing runs.

Run it from the repo root:

    python3 scan_main.py

It prints the flagged count, the baseline count, the fresh (flagged and not in
the baseline) list and the stale (baseline row that no longer trips the
scanner) list, and writes all of it to `/tmp/seat/main.json`.

## Calibration

It is not an approximation, it is checked against the tree's own history:

- At `1024d37cd`, the commit that set the baseline: 54 flagged, 54 entries,
  0 fresh, 0 stale - exactly what that commit records.
- At `aecc9ac32`: 54 flagged, the count that commit's message names.

## Reading at 50cd55ef0

149 flagged, 52 entries, 98 fresh, 1 stale. After PR #7617: 148 flagged,
51 entries, 97 fresh, 0 stale.

The scanner change the tests lane is making will move all of these, so treat
the counts as the calibration record and the baseline regeneration as theirs.
