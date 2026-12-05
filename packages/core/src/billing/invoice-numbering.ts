/**
 * Invoice numbers (NUM-001 to NUM-003, spec 15.74).
 *
 * One boring scheme: a Latin prefix, the issue year in the billing timezone, and a sequence that is per
 * workspace, monotone, never reused, assigned at issue and continuing across year rollover. Padding grows
 * without renumbering. A gap is a recorded event with a reason class. Pure; the issuing transaction owns
 * the uniqueness constraint.
 */

export const DEFAULT_PAD_WIDTH = 6
const PREFIX_RE = /^[A-Z]{2,6}$/

export function validPrefix(prefix: string): boolean {
  return PREFIX_RE.test(prefix)
}

/** The issue year in the workspace's billing timezone (an invoice at 00:30 on 1 January is the new year). */
export function issueYear(issuedAt: string, timeZone: string): number {
  const y = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric' }).format(
    new Date(issuedAt),
  )
  return Number(y)
}

/** The number as stable text; a sequence wider than the padding grows without re-padding earlier numbers. */
export function formatInvoiceNumber(i: {
  prefix: string
  year: number
  sequence: number
  padWidth?: number
}): string {
  if (!validPrefix(i.prefix)) throw new RangeError('the prefix is 2 to 6 Latin capitals')
  if (!Number.isInteger(i.sequence) || i.sequence < 1)
    throw new RangeError('the sequence starts at 1')
  if (!Number.isInteger(i.year) || i.year < 1970 || i.year > 9999)
    throw new RangeError('the year is four digits')
  return `${i.prefix}-${i.year}-${String(i.sequence).padStart(i.padWidth ?? DEFAULT_PAD_WIDTH, '0')}`
}

const NUMBER_RE = /^([A-Z]{2,6})-(\d{4})-(\d{6,})$/

export function parseInvoiceNumber(
  n: string,
): { prefix: string; year: number; sequence: number } | null {
  const m = NUMBER_RE.exec(n)
  return m ? { prefix: m[1]!, year: Number(m[2]), sequence: Number(m[3]) } : null
}

/**
 * The next sequence after the highest ever assigned. The sequence continues across the year (rule 3), and a
 * number is never reused even after deletion, so the input is the highest sequence ever used, not a count.
 */
export function nextSequence(highestEverAssigned: number): number {
  if (!Number.isInteger(highestEverAssigned) || highestEverAssigned < 0)
    throw new RangeError('highest must be a non-negative integer')
  return highestEverAssigned + 1
}

export type GapReason = 'rollback' | 'erasure'

export interface GapRecord {
  number: string
  recordedOn: string
  reason: GapReason
}

/** Sequences missing between the first and last issued, that no gap record explains (should be empty). */
export function unexplainedGaps(i: {
  issued: readonly number[]
  gaps: readonly { sequence: number }[]
}): number[] {
  if (i.issued.length === 0) return []
  const have = new Set([...i.issued, ...i.gaps.map((g) => g.sequence)])
  const lo = Math.min(...i.issued)
  const hi = Math.max(...i.issued)
  const missing: number[] = []
  for (let s = lo; s <= hi; s++) if (!have.has(s)) missing.push(s)
  return missing
}

/** A lawful erasure keeps the number and the reason, never the content (NUM-003 rule 2). */
export function erasureGap(
  number: string,
  recordedOn: string,
): GapRecord & { keepsContent: false } {
  return { number, recordedOn, reason: 'erasure', keepsContent: false }
}

/**
 * The ledger export's gap lines (NUM-003 rules 3 and 4): every gap the record already explains,
 * written where the owner reads it. A gap the ledger states is a fact; a gap it leaves out is a
 * hole someone finds later and cannot account for.
 */
export function gapsInLedger(input: { gaps: readonly { number: string; reason: string }[] }): {
  lines: readonly string[]
  ownerVisible: true
} {
  return {
    lines: input.gaps.map((gap) => `${gap.number}: gap, ${gap.reason}`),
    ownerVisible: true,
  }
}
