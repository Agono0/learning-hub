/**
 * The last measurement of the spec tree, written down once (spec 22.22, REL-2404).
 *
 * This is the record the panel shows. It holds the counts, the commit and the instant only: the
 * per-file lists are not kept here, because a checked-in list of 1104 rows is a merge conflict on
 * every rebase and adds nothing a reader cannot get from the check run that wrote them. The lists
 * were produced by `packages/core/tests/spec-honesty-ratchet.test.ts` when it was asked to
 * (`UPDATE_SPEC_HONESTY=1`) and landed in the ignored file next to this one, which is what the panel
 * reads when a build still has one. That ratchet was retired with the folder in `97ddee9`, so
 * nothing re-measures these counts: they are the folder's last measurement, and
 * `scripts/baseline-quantities.json` records that no check compares them.
 *
 * Raising a number here is a deliberate act: the diff shows the old count and the new one, and no
 * check can raise it for you.
 */
export interface SpecHonestyCounts {
  readonly files: number
  readonly pinned: number
  readonly definitions: number
  readonly citations: number
  readonly dangling: number
  readonly duplicates: number
}

export interface SpecHonestyBaseline {
  readonly measuredAt: string
  readonly commit: string
  readonly counts: SpecHonestyCounts
}

/** Measured on main over the spec folder before phase 4 removed it; `commit` below names the exact commit. */
export const SPEC_HONESTY_BASELINE: SpecHonestyBaseline = {
  measuredAt: '2026-12-06T07:19:43.141Z',
  commit: '62e59aa02',
  counts: {
    files: 7215,
    pinned: 3958,
    definitions: 31354,
    citations: 126971,
    dangling: 1075,
    duplicates: 1,
  },
}
