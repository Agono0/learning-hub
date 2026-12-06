/**
 * The last measurement of the spec tree, written down once (spec 22.22, REL-2404).
 *
 * This is the record the ratchet compares against and the record the panel shows. It holds the
 * counts, the commit and the instant only: the per-file lists are not kept here, because a checked-in
 * list of 1104 rows is a merge conflict on every rebase and adds nothing a reader cannot get from the
 * check run that writes them. The lists are produced by
 * `packages/core/tests/spec-honesty-ratchet.test.ts` when it is asked to (`UPDATE_SPEC_HONESTY=1`)
 * and land in the ignored file next to this one, which is what the panel reads when it exists.
 *
 * Raising a number here is a deliberate act: the diff shows the old count and the new one, and the
 * test fails until someone makes that change on purpose.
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

/** Measured on main over docs/product-spec; `commit` below names the exact commit. */
export const SPEC_HONESTY_BASELINE: SpecHonestyBaseline = {
  measuredAt: '2026-12-06T06:21:54.175Z',
  commit: 'fc073e4dbe368197f5330d1b3efe9fa8f3bdd267',
  counts: {
    files: 7213,
    pinned: 3957,
    definitions: 31349,
    citations: 126931,
    dangling: 1075,
    duplicates: 1,
  },
}
