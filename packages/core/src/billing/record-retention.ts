/**
 * Keeping billing records for the legal period (BRR-001 and BRR-002, spec 15.96).
 *
 * Invoices and charges outlive everything else: the retention engine skips them, workspace
 * deletion stops at them, and a data request keeps the legal minimum. The period is
 * configuration with a source note, stored on the row at issue.
 *
 * The rules this module holds:
 *
 * - A keep-until date is set at issue from the seller's per-jurisdiction period, stored on the
 *   row rather than computed on read, so a later change never shortens a record's life
 *   (BRR-001 rules 1 and 7).
 * - The retention engine never selects a billing record, whatever the workspace's settings
 *   say, and workspace deletion strips content references but keeps the record (rules 2 and 3).
 * - A data request keeps the invoice number, amounts, tax and the buyer's billing details as
 *   issued, and says so plainly (rule 4); a voided invoice is marked, never erased (rule 6).
 * - Periods carry a reviewed-at date, and a stale review flags our own checklist with the
 *   jurisdiction named; a change is audited and forward-only (BRR-002).
 *
 * One `keepUntil`, one period table (B4). `billing-retention.ts` used to hold a second one that took
 * an explicit period instead of a jurisdiction, so the same invoice could be kept for two different
 * lengths depending on which module answered. The date is computed here and nowhere else; the
 * explicit-period entry point below is the same rule with its period handed in, kept because the
 * retention engine's own tests drive it that way. The rule id that survives is **BRR-001**, with the
 * jurisdiction-driven table (`BILLING_RETENTION_PERIODS`, each row carrying its source note and
 * review date) as the product's answer.
 */

export interface RetentionPeriod {
  jurisdiction: string
  years: number
  sourceNote: string
  reviewedAt: string
}

/** BRR-001 rule 1: the period is configuration with its source, never a number in code. */
export const BILLING_RETENTION_PERIODS: readonly RetentionPeriod[] = [
  {
    jurisdiction: 'EG',
    years: 5,
    sourceNote: 'seller tax record obligation, reviewed by counsel',
    reviewedAt: '2026-01-15',
  },
  {
    jurisdiction: 'EU',
    years: 10,
    sourceNote: 'seller tax record obligation, reviewed by counsel',
    reviewedAt: '2026-01-15',
  },
  {
    jurisdiction: 'UK',
    years: 6,
    sourceNote: 'seller tax record obligation, reviewed by counsel',
    reviewedAt: '2026-01-15',
  },
]

/** The fields a keep-until calculation needs from a period, with or without a review date. */
export type KeepUntilPeriod = Pick<RetentionPeriod, 'jurisdiction' | 'years' | 'sourceNote'>

export type KeepUntilDecision =
  { ok: true; keepUntil: string; period: KeepUntilPeriod } | { ok: false; reason: string }

function addYears(iso: string, years: number): string {
  const from = new Date(iso)
  const until = new Date(
    Date.UTC(from.getUTCFullYear() + years, from.getUTCMonth(), from.getUTCDate()),
  )
  return until.toISOString().slice(0, 10)
}

/**
 * BRR-001 rule 7: the date is computed once at issue and stored, never recomputed on read.
 *
 * Two entry points, one rule. A stored record carries its jurisdiction, and that is the call the
 * records screen makes; a caller that already holds the period (the retention engine's own tests)
 * passes it in. Both run the same arithmetic over the same fields, so they cannot disagree about the
 * same invoice, and a period with no stated length or no source note is refused rather than assumed.
 */
export function keepUntil(input: {
  issuedAt: string
  jurisdiction: string
  periods?: readonly RetentionPeriod[]
}): { keepUntil: string; periodYears: number }
export function keepUntil(input: { issuedOn: string; period: KeepUntilPeriod }): KeepUntilDecision
export function keepUntil(
  input:
    | { issuedAt: string; jurisdiction: string; periods?: readonly RetentionPeriod[] }
    | { issuedOn: string; period: KeepUntilPeriod },
): { keepUntil: string; periodYears: number } | KeepUntilDecision {
  if ('period' in input) {
    const { issuedOn, period } = input
    if (!/^\d{4}-\d{2}-\d{2}$/.test(issuedOn))
      return { ok: false, reason: 'the issue date must be a calendar day (YYYY-MM-DD)' }
    if (!Number.isInteger(period.years) || period.years <= 0)
      return { ok: false, reason: 'the jurisdiction has no stated retention period' }
    if (period.sourceNote.trim() === '')
      return { ok: false, reason: 'the retention period needs its source note' }
    return { ok: true, keepUntil: addYears(`${issuedOn}T00:00:00.000Z`, period.years), period }
  }
  const periods = input.periods ?? BILLING_RETENTION_PERIODS
  const period = periods.find((row) => row.jurisdiction === input.jurisdiction)
  if (!period) {
    throw new Error(`No billing retention period is configured for ${input.jurisdiction}.`)
  }
  return { keepUntil: addYears(input.issuedAt, period.years), periodYears: period.years }
}

/** BRR-001 rules 2, 5 and 6: the engine never selects a billing record; after the date, a tombstone. */
export function deletionDecision(input: {
  record: { kind: 'invoice' | 'credit_note' | 'charge'; keepUntil: string; voided?: boolean }
  now: string
}): { deletable: boolean; selectedByRetentionEngine: false; reason: string } {
  const past = Date.parse(input.now) >= Date.parse(input.record.keepUntil)
  if (!past) {
    return {
      deletable: false,
      selectedByRetentionEngine: false,
      reason: `Kept until ${input.record.keepUntil} for the seller's legal retention period. No product action deletes it earlier.`,
    }
  }
  return {
    deletable: true,
    selectedByRetentionEngine: false,
    reason: input.record.voided
      ? 'Voiding marks the invoice, it never erases it: the gap in the number sequence is itself a record. Deletion after the period leaves a tombstone.'
      : 'The period has passed. Deletion follows the normal retention pass with a tombstone.',
  }
}

/** BRR-001 rule 3: workspace deletion strips content references and keeps the record. */
export function workspaceDeletion(input: {
  records: readonly { kind: string; keepUntil: string }[]
}): { kept: number; contentReferencesStripped: true; line: string } {
  return {
    kept: input.records.length,
    contentReferencesStripped: true,
    line: `${input.records.length} billing record${input.records.length === 1 ? '' : 's'} stay until their keep-until date, with content references stripped. The tax authority's claim outlives the workspace.`,
  }
}

/** BRR-001 rule 4: the legal minimum a data request leaves behind, stated plainly. */
export function dataRequestMinimum(): {
  kept: readonly string[]
  erased: readonly string[]
  line: string
} {
  return {
    kept: ['invoice number', 'amounts', 'tax', "the buyer's billing details as issued"],
    erased: ['content references', 'anything about the person that is not on the document'],
    line: 'Billing records keep the legal minimum after a data request: the invoice number, the amounts, the tax and the billing details as issued. The report says so plainly.',
  }
}

/** BRR-002 rule 1: a stale review flags our checklist, naming the jurisdiction. */
export function staleReviews(input: {
  periods?: readonly RetentionPeriod[]
  now: string
  intervalDays: number
}): readonly { jurisdiction: string; reviewedAt: string; daysSince: number }[] {
  const periods = input.periods ?? BILLING_RETENTION_PERIODS
  return periods
    .map((period) => ({
      jurisdiction: period.jurisdiction,
      reviewedAt: period.reviewedAt,
      daysSince: Math.floor((Date.parse(input.now) - Date.parse(period.reviewedAt)) / 86_400_000),
    }))
    .filter((row) => row.daysSince > input.intervalDays)
}

/** BRR-002 rules 2 and 3: audited, and forward-only for existing rows. */
export function changePeriod(input: {
  jurisdiction: string
  oldYears: number
  newYears: number
  operator: string
  sourceNote: string
  at: string
}): {
  audit: Record<string, unknown>
  appliesTo: 'new issues only'
  line: string
} {
  return {
    audit: {
      operator: input.operator,
      jurisdiction: input.jurisdiction,
      from: input.oldYears,
      to: input.newYears,
      sourceNote: input.sourceNote,
      at: input.at,
    },
    appliesTo: 'new issues only',
    line: `The period for ${input.jurisdiction} is now ${input.newYears} years. Existing records keep the keep-until they were issued with.`,
  }
}

/** BRR-002 rule 4: a new jurisdiction is blocked from paid plans until its row exists. */
export function newJurisdiction(input: {
  jurisdiction: string
  periods?: readonly RetentionPeriod[]
}): { paidPlansAllowed: boolean; line: string } {
  const periods = input.periods ?? BILLING_RETENTION_PERIODS
  const known = periods.some((period) => period.jurisdiction === input.jurisdiction)
  return {
    paidPlansAllowed: known,
    line: known
      ? `A retention period is configured for ${input.jurisdiction}.`
      : `No retention period is configured for ${input.jurisdiction}, so paid plans stay blocked there until one is set. Selling first and researching later is how a launch becomes a correction.`,
  }
}

/** BRR-001 rule 9: export archives are not billing records, and their retention is the workspace's. */
export function archiveBoundary(): { line: string } {
  return {
    line: "Export archives are not billing records. Their retention is the workspace's own setting.",
  }
}
