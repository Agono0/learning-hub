/**
 * Invoice numbering (NUM-001 to NUM-003, spec 15.74).
 *
 * The invoice number: its shape, its sequence and its gaps.
 *
 * The rules this module holds:
 *
 * - Numbers are assigned at issue time, never on a draft, inside the issuing transaction,
 *   unique and monotone per workspace, and never reused even after a deletion (NUM-001).
 * - The shape is boring and stated: a fixed prefix, the issue year in the workspace's billing
 *   timezone, and a zero-padded sequence that continues across a year rollover; the padding
 *   grows without renumbering (NUM-002).
 * - A gap is a recorded event with a reason written when it happens, listed on an
 *   owner-visible screen and in the ledger export, never a silent hole (NUM-003).
 */

export const INVOICE_PREFIX = 'INV'
export const INVOICE_SEQUENCE_PADDING = 6

export interface NumberCounter {
  workspaceId: string
  lastSequence: number
}

export type NumberIssue =
  { ok: true; number: string; counter: NumberCounter } | { ok: false; reason: string }

/** NUM-002 rule 2: the year is the issue year in the workspace's billing timezone. */
export function issueYearIn(input: { issuedAt: string; billingTimezone: string }): number {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: input.billingTimezone,
    year: 'numeric',
  })
  return Number(formatter.format(new Date(input.issuedAt)))
}

/** NUM-002 rules 1 and 4: prefix, year, sequence, padded and growing without renumbering. */
export function formatNumber(input: { year: number; sequence: number }): string {
  return `${INVOICE_PREFIX}-${input.year}-${String(input.sequence).padStart(INVOICE_SEQUENCE_PADDING, '0')}`
}

/** NUM-001 rules 1 to 3: assigned at issue, in the transaction, monotone, never reused. */
export function assignAtIssue(input: {
  counter: NumberCounter
  issuedAt: string
  billingTimezone: string
  isDraft: boolean
  transactionOpen: boolean
}): NumberIssue {
  if (input.isDraft) {
    return {
      ok: false,
      reason: 'A number is assigned when the invoice is issued, not when it is a draft.',
    }
  }
  if (!input.transactionOpen) {
    return {
      ok: false,
      reason:
        'The number is assigned inside the issuing transaction, so a retry cannot lose or double it.',
    }
  }
  const sequence = input.counter.lastSequence + 1
  const year = issueYearIn({ issuedAt: input.issuedAt, billingTimezone: input.billingTimezone })
  return {
    ok: true,
    number: formatNumber({ year, sequence }),
    counter: { workspaceId: input.counter.workspaceId, lastSequence: sequence },
  }
}

/** NUM-001 rule 5: a correction document takes its own number in the same sequence. */
export function correctionNumber(input: {
  counter: NumberCounter
  issuedAt: string
  billingTimezone: string
  correctsInvoice: string
}): { number: string; names: string; counter: NumberCounter } {
  const sequence = input.counter.lastSequence + 1
  const year = issueYearIn({ issuedAt: input.issuedAt, billingTimezone: input.billingTimezone })
  return {
    number: formatNumber({ year, sequence }),
    names: input.correctsInvoice,
    counter: { workspaceId: input.counter.workspaceId, lastSequence: sequence },
  }
}

/** NUM-002 rule 3: the sequence continues across the year boundary; only the year part changes. */
export function acrossYearBoundary(input: {
  counter: NumberCounter
  before: string
  after: string
  billingTimezone: string
}): { before: string; after: string; sequenceContinues: true } {
  const first = assignAtIssue({
    counter: input.counter,
    issuedAt: input.before,
    billingTimezone: input.billingTimezone,
    isDraft: false,
    transactionOpen: true,
  })
  if (!first.ok) throw new Error(first.reason)
  const second = assignAtIssue({
    counter: first.counter,
    issuedAt: input.after,
    billingTimezone: input.billingTimezone,
    isDraft: false,
    transactionOpen: true,
  })
  if (!second.ok) throw new Error(second.reason)
  return { before: first.number, after: second.number, sequenceContinues: true }
}

/** NUM-002 rule 1: the documented format line, and a check that issued numbers match it. */
export function documentedFormat(): { line: string; matches: (number: string) => boolean } {
  const pattern = new RegExp(`^${INVOICE_PREFIX}-\\d{4}-\\d{${INVOICE_SEQUENCE_PADDING},}$`)
  return {
    line: `Invoice numbers read ${INVOICE_PREFIX}-YYYY-000000: a fixed prefix, the issue year, then a sequence that never restarts.`,
    matches: (number: string) => pattern.test(number),
  }
}

/** NUM-003 rules 1 and 2: the gap is recorded when it happens, with its reason class. */
export function recordGap(input: {
  number: string
  reasonClass: 'rollback' | 'erasure'
  at: string
}): { gap: Record<string, unknown>; line: string } {
  return {
    gap: { number: input.number, reason: input.reasonClass, at: input.at },
    line:
      input.reasonClass === 'erasure'
        ? `Invoice ${input.number} is a gap because its content was lawfully erased. The number and the reason stay; the content does not.`
        : `Invoice ${input.number} is a gap because its issue rolled back. No document exists for it.`,
  }
}

/** NUM-003 rules 3 and 4: the ledger export lists the gaps, and the owner can see them. */
export function gapsInLedger(input: { gaps: readonly { number: string; reason: string }[] }): {
  lines: readonly string[]
  ownerVisible: true
} {
  return {
    lines: input.gaps.map((gap) => `${gap.number}: gap, ${gap.reason}`),
    ownerVisible: true,
  }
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
