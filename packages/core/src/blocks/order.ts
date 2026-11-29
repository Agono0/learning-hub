/**
 * Sibling ordering with fractional indexes (BLK-004).
 *
 * A block's `position` is a base-62 string. Inserting between two siblings
 * changes one row, never the rows after it, which is what makes offline merge
 * safe: two devices inserting at the same spot cannot corrupt each other's order.
 *
 * Keys are compared as plain strings (digits < upper case < lower case in ASCII,
 * the same order as the digit alphabet below). A key is read as the base-62
 * fraction 0.k, so `between(a, b)` is the fraction halfway between two others.
 * Invariant: a key never ends in the digit '0' (that would make it equal to the
 * same key without the zero, and leave no room to insert before it).
 *
 * Two devices can still pick the same key for the same slot. Ties break by
 * block id (`compareSiblings`), which both devices know, so they converge.
 */

export const POSITION_DIGITS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'
const BASE = POSITION_DIGITS.length // 62

/** Keys longer than this trigger a rebalance of their parent (BLK-004.2). */
export const MAX_POSITION_LENGTH = 48

function digitIndex(ch: string): number {
  const i = POSITION_DIGITS.indexOf(ch)
  if (i < 0) throw new Error(`invalid position digit: ${JSON.stringify(ch)}`)
  return i
}

/** True when `key` is a well formed position. */
export function isPosition(key: unknown): key is string {
  if (typeof key !== 'string' || key.length === 0) return false
  for (const ch of key) if (POSITION_DIGITS.indexOf(ch) < 0) return false
  return key[key.length - 1] !== '0'
}

/**
 * Midpoint of two digit strings read as fractions. `a` may be empty (0), `b` may be
 * null (1). Requires a < b. Port of the standard fractional indexing midpoint step.
 */
function midpoint(a: string, b: string | null): string {
  if (b !== null) {
    // Strip the common prefix (treating a as zero padded) and recurse on the rest.
    let n = 0
    while (n < b.length && (a[n] ?? '0') === b[n]) n++
    if (n > 0) return b.slice(0, n) + midpoint(a.slice(n), b.slice(n))
  }
  const digitA = a.length > 0 ? digitIndex(a[0]) : 0
  const digitB = b !== null ? digitIndex(b[0]) : BASE
  // Appending (no upper neighbour) steps the first digit up by one instead of halving the
  // remaining range. Halving would add a character every few appends; stepping keeps a
  // long run of appends at one or two characters until the digit space is used up.
  if (b === null && a.length > 0 && digitA + 1 < BASE) {
    return POSITION_DIGITS[digitA + 1]
  }
  if (digitB - digitA > 1) {
    return POSITION_DIGITS[Math.round((digitA + digitB) / 2)]
  }
  // The first digits are adjacent: either b is longer (take its first digit, which
  // is strictly above a) or both are single digits and we must extend a.
  if (b !== null && b.length > 1) return b.slice(0, 1)
  return POSITION_DIGITS[digitA] + midpoint(a.slice(1), null)
}

/**
 * A key strictly between `a` and `b`. `null` means "no neighbour on that side",
 * so `between(null, null)` is the first key of an empty list, `between(last, null)`
 * appends and `between(null, first)` prepends.
 */
export function between(a: string | null, b: string | null): string {
  if (a !== null && !isPosition(a)) throw new Error(`invalid position: ${JSON.stringify(a)}`)
  if (b !== null && !isPosition(b)) throw new Error(`invalid position: ${JSON.stringify(b)}`)
  if (a !== null && b !== null && a >= b) {
    throw new Error(
      `positions out of order: ${JSON.stringify(a)} is not before ${JSON.stringify(b)}`,
    )
  }
  return midpoint(a ?? '', b)
}

/**
 * `count` increasing keys strictly between `a` and `b`, spread by repeated halving
 * so lengths stay balanced (log2 growth) instead of one key chaining off the last.
 */
export function positionsBetween(a: string | null, b: string | null, count: number): string[] {
  if (!Number.isInteger(count) || count < 0) throw new Error('count must be a non-negative integer')
  if (count === 0) return []
  if (count === 1) return [between(a, b)]
  const mid = between(a, b)
  const left = Math.floor((count - 1) / 2)
  const right = count - 1 - left
  return [...positionsBetween(a, mid, left), mid, ...positionsBetween(mid, b, right)]
}

/** True when a key is long enough that its parent should be renumbered. */
export function needsRebalance(key: string): boolean {
  return key.length > MAX_POSITION_LENGTH
}

/**
 * Fresh, short, evenly spread keys for `count` children, used to rebalance one
 * parent in a single transaction. The caller assigns them in current sibling order.
 */
export function rebalancedPositions(count: number): string[] {
  return positionsBetween(null, null, count)
}

export interface Positioned {
  id: string
  position: string
}

/** Deterministic sibling order: by position, then by id (BLK-004.3). */
export function compareSiblings(a: Positioned, b: Positioned): number {
  if (a.position < b.position) return -1
  if (a.position > b.position) return 1
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0
}

export function sortSiblings<T extends Positioned>(siblings: readonly T[]): T[] {
  return siblings.slice().sort(compareSiblings)
}

/**
 * The key for inserting at `index` among already sorted siblings (0 = first,
 * length = last). Returns the key and whether the parent now needs a rebalance.
 */
export function positionForIndex(
  sorted: readonly Positioned[],
  index: number,
): { position: string; rebalance: boolean } {
  const i = Math.max(0, Math.min(index, sorted.length))
  const before = i > 0 ? sorted[i - 1].position : null
  const after = i < sorted.length ? sorted[i].position : null
  // Equal neighbours (a merge tie) leave no room between them: renumber instead of throwing.
  if (before !== null && after !== null && before >= after) {
    return { position: between(before, null), rebalance: true }
  }
  const position = between(before, after)
  return { position, rebalance: needsRebalance(position) }
}
