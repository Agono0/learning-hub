/**
 * @file index.ts
 * @description Worker streaming body cap rules (spec 25, PLAT-1001).
 *
 * Contract only. No app file reads this: it is a contract for a platform that does
 * not exist yet, and its only reader is `packages/core/tests/`.
 *
 * Pure, no I/O. The reader counts while it streams and rejects the moment the running total
 * exceeds the cap (rule 1), so an over-cap upload costs at most one chunk past the limit instead of
 * the whole body (rule 2). Streaming rejection is the point: buffering first and checking after
 * makes the cap cosmetic (notes).
 */

/** The decision for one chunk, given the total after it. */
export type CapDecision = 'accept' | 'over-cap'

/** Count per chunk before any storage decision; `>` is strict, so exactly at the cap passes. */
export function capDecision(totalAfterChunk: number, maxBytes: number): CapDecision {
  return totalAfterChunk > maxBytes ? 'over-cap' : 'accept'
}

/** A request with no body reads as zero bytes, not an error (rule 3). */
export function emptyBodyBytes(): number {
  return 0
}

/** A failed cancel must not mask the rejection: the decision is already made (rule 4). */
export function swallowsCancelFailure(): true {
  return true
}

/** Peak memory for an over-cap upload is the cap plus at most one chunk (rule 2, acceptance 3). */
export function peakMemoryBound(maxBytes: number, chunkBytes: number): number {
  return maxBytes + chunkBytes
}

/** Buffering the body first would make the cap cosmetic (notes). */
export function buffersBeforeChecking(): false {
  return false
}

/** A direct `request.arrayBuffer()` is an unbounded read and a defect (rule 5). */
export function unboundedReadsAllowed(): false {
  return false
}
