/**
 * The last measurement of the spec registry, written down once (spec 22.22 neighbour).
 *
 * This is the record the panel shows when no check has written a fresher one. It holds counts only:
 * the per-file lists were produced by `packages/core/tests/spec-registry-ratchet.test.ts` when it was
 * asked to (`UPDATE_SPEC_REGISTRY=1`) and landed in the ignored file next to this one, because a
 * checked-in list of ~1,700 rows is a merge conflict on every rebase and tells a reader nothing the
 * counts do not. That ratchet was retired with the folder in `97ddee9` and no module imports this
 * record, so it is a record and not a gate: `scripts/baseline-quantities.json` states both.
 *
 * Raising a number here is a deliberate act: the diff shows the old count and the new one, and no
 * check can raise it for you.
 */
import type { RegistryCounts } from './spec-registry'

export interface SpecRegistryBaseline {
  readonly measuredAt: string
  readonly commit: string
  readonly counts: RegistryCounts
}

/** Measured 2026-12-02 at e083a9440, plus this change's edit to 00-README.md (recorded in docs/spec-inventory.md). */
export const SPEC_REGISTRY_BASELINE: SpecRegistryBaseline = {
  measuredAt: '2026-12-02T22:24:53.000Z',
  commit: 'e083a9440',
  counts: {
    specFiles: 6137,
    entries: 1698,
    templateEntries: 182,
    bulletEntries: 1514,
    unknownShapeEntries: 2,
    ticked: 2,
    partial: 10,
    open: 1686,
    dependencies: 209,
    danglingDependencies: 2,
    dependencyCycles: 1,
    unknownPrefix: 18,
    wrongFolder: 0,
    missingParent: 0,
    parentChildContradictions: 0,
    missingFields: 33,
    adrs: 5,
    adrProblems: 0,
    docsIndexLinks: 31,
    docsIndexBroken: 0,
  },
}
