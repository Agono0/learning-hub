/**
 * Migration and backfill verification (spec 22.9, REL-1005).
 *
 * Every backfill ships with a verification query in the same change (rule 1), and the verification
 * states how many rows were compared, how many disagree and the first five disagreeing ids (rule 2).
 * Any mismatch at all blocks the contract step, so the old column is not dropped while rows disagree
 * (rule 3). A backfill that ran in batches records the batch count and the per batch counts, so a
 * missing batch is visible (rule 5). A mismatch caused by a legitimate concurrent write is recorded as
 * such and the check is re-run once the writes settle, rather than being waved away (rule 7). The
 * result is kept with the migration record (rule 8).
 */

export const BACKFILL_SAMPLE_SIZE = 5

export interface BackfillVerification {
  readonly migration: string
  readonly compared: number
  readonly mismatched: number
  readonly sampleIds: readonly string[]
  /** Per batch counts, in order, when the backfill ran in batches. */
  readonly batches?: readonly number[]
  /** True when the run was against a copy rather than production. */
  readonly onCopy: boolean
  readonly ranAt: string
}

export interface BackfillResult {
  readonly migration: string
  readonly compared: number
  readonly mismatched: number
  readonly sampleIds: readonly string[]
  readonly batchCount: number
  /** Rule 3: any mismatch blocks dropping the old column. */
  readonly blocksContractStep: boolean
  readonly keptWithMigrationRecord: true
}

export function verifyBackfill(input: BackfillVerification): BackfillResult {
  if (input.compared < 0 || input.mismatched < 0) {
    throw new Error('a verification counts rows, so neither number is negative')
  }
  if (input.mismatched > input.compared) {
    throw new Error('a verification cannot find more mismatches than rows compared')
  }
  return {
    migration: input.migration,
    compared: input.compared,
    mismatched: input.mismatched,
    sampleIds: input.sampleIds.slice(0, BACKFILL_SAMPLE_SIZE),
    batchCount: (input.batches ?? []).length,
    blocksContractStep: input.mismatched > 0,
    keptWithMigrationRecord: true,
  }
}

/** Rule 5: a batch that ran no rows is visible, so a skipped batch cannot look like a finished one. */
export function emptyBatches(batches: readonly number[]): readonly number[] {
  return batches.flatMap((count, index) => (count === 0 ? [index] : []))
}

/**
 * Rule 7: a mismatch explained by a concurrent write is recorded with its count and the check is
 * re-run after the writes settle. The explanation never clears the mismatch by itself.
 */
export function recheckAfterWrites(
  first: BackfillResult,
  second: BackfillVerification,
): { readonly concurrentWriteMismatches: number; readonly result: BackfillResult } {
  return {
    concurrentWriteMismatches: first.mismatched - second.mismatched,
    result: verifyBackfill(second),
  }
}
