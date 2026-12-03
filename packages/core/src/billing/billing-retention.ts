/**
 * Keeping billing records for the legal period (BRR-001, spec 15.96).
 *
 * Invoices, credit notes and charges outlive everything else: retention jobs,
 * workspace deletion and export cleanup stop at the legal retention period for
 * billing records. The retention engine (RET-001) deliberately does not list
 * invoices among its kinds; this module is why, and it holds the guard clause
 * that keeps it that way.
 *
 * The rules this module holds:
 *
 * - The keep-until date is set at issue from a stated period per seller
 *   jurisdiction, kept in one config table with its source note (rule 1). The
 *   exact lengths are `[unverified]`; nothing here hard-codes one.
 * - The retention engine never selects a billing record, whatever a workspace's
 *   retention settings say (rule 2).
 * - Workspace deletion deletes content on schedule but keeps billing records
 *   until their keep-until, stripped of content references (rule 3).
 * - A member data request can erase personal data in content, and the billing
 *   record keeps the legal minimum, with the report saying so plainly (rule 4).
 * - After the keep-until date, deletion follows the normal retention pass with a
 *   tombstone (rule 5).
 * - A voided invoice is still kept: the gap in the number sequence is itself a
 *   record (rule 6).
 * - The keep-until is stored on the row at issue, never computed on read, so a
 *   later config change cannot retroactively shorten a record's life (rule 7).
 * - Support cannot shorten the period; a config mistake is fixed forward and
 *   audited (rule 8).
 * - Export archives are not billing records; their retention is the workspace's
 *   own setting (rule 9).
 */

export const BILLING_RECORD_KINDS = ['invoice', 'credit_note', 'charge'] as const
export type BillingRecordKind = (typeof BILLING_RECORD_KINDS)[number]

/** Everything the retention engine may select, including the kinds it must not. */
export const RETENTION_KINDS = [...BILLING_RECORD_KINDS, 'content', 'export_archive'] as const
export type RetentionKind = (typeof RETENTION_KINDS)[number]

/** The legal minimum a data request cannot take out of a billing record (rule 4). */
export const BILLING_LEGAL_MINIMUM = [
  'invoice number',
  'amounts',
  'tax',
  "the buyer's billing details as issued",
] as const

export interface RetentionPeriod {
  jurisdiction: string
  /** Years the jurisdiction requires the record be kept. */
  years: number
  /** Where the number came from - the config's own footnote (rule 1). */
  sourceNote: string
}

export type KeepUntilDecision =
  { ok: true; keepUntil: string; period: RetentionPeriod } | { ok: false; reason: string }

function dayKey(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10)
}

/**
 * The keep-until date for a record issued on `issuedOn` under one jurisdiction's
 * period. Computed once at issue and stored (rule 7).
 */
export function keepUntil(input: { issuedOn: string; period: RetentionPeriod }): KeepUntilDecision {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.issuedOn)) {
    return { ok: false, reason: 'the issue date must be a calendar day (YYYY-MM-DD)' }
  }
  if (!Number.isInteger(input.period.years) || input.period.years <= 0) {
    return { ok: false, reason: 'the jurisdiction has no stated retention period' }
  }
  if (input.period.sourceNote.trim() === '') {
    return { ok: false, reason: 'the retention period needs its source note' }
  }
  const issued = new Date(`${input.issuedOn}T00:00:00.000Z`)
  const until = new Date(issued.getTime())
  until.setUTCFullYear(until.getUTCFullYear() + input.period.years)
  return { ok: true, keepUntil: dayKey(until.getTime()), period: input.period }
}

/** Rule 2: the retention engine may never select a billing record. */
export function retentionMaySelect(kind: RetentionKind): boolean {
  return !(BILLING_RECORD_KINDS as readonly string[]).includes(kind)
}

/**
 * Whether a retention pass may delete one record today: only after its stored
 * keep-until, and never on the basis of a freshly computed date (rule 7).
 */
export function retentionPassDecision(input: {
  kind: RetentionKind
  keepUntil: string | null
  today: string
}): { delete: boolean; reason: string; tombstone: boolean } {
  if (!retentionMaySelect(input.kind)) {
    if (input.keepUntil === null) {
      return {
        delete: false,
        reason: 'billing record with no stored keep-until; fix the row, do not delete it',
        tombstone: false,
      }
    }
    if (input.today <= input.keepUntil) {
      return { delete: false, reason: `kept until ${input.keepUntil}`, tombstone: false }
    }
    return { delete: true, reason: 'the legal period has passed', tombstone: true }
  }
  return { delete: true, reason: 'ordinary retention kind', tombstone: true }
}

/** Rule 3: workspace deletion. */
export function workspaceDeletionEffect(): {
  deletesContentOnSchedule: true
  deletesBillingRecords: false
  stripsContentReferences: true
  showsKeptUntilLine: true
} {
  return {
    deletesContentOnSchedule: true,
    deletesBillingRecords: false,
    stripsContentReferences: true,
    showsKeptUntilLine: true,
  }
}

/** Rule 4: a member data request. */
export function dataRequestEffect(): {
  erasesContentPersonalData: true
  keepsBillingMinimum: readonly string[]
  reportSaysSo: true
} {
  return {
    erasesContentPersonalData: true,
    keepsBillingMinimum: BILLING_LEGAL_MINIMUM,
    reportSaysSo: true,
  }
}

/** Rule 6: voiding marks a record, it never erases it. */
export function voidedRecordEffect(): {
  kept: true
  reason: 'the number gap is itself a record'
  keepUntilUnchanged: true
} {
  return { kept: true, reason: 'the number gap is itself a record', keepUntilUnchanged: true }
}

export type ConfigChangeDecision =
  | {
      ok: true
      shortensExistingRows: false
      appliesForward: true
      audit: { action: 'billing.retention.period.changed' }
    }
  | { ok: false; reason: string }

/** Rule 8: support cannot shorten a period; the fix goes forward and is audited. */
export function decideRetentionPeriodChange(input: {
  actorCanEditConfig: boolean
  currentYears: number
  nextYears: number
  sourceNote: string
}): ConfigChangeDecision {
  if (!input.actorCanEditConfig) {
    return {
      ok: false,
      reason: 'only the billing configuration owner can change a retention period',
    }
  }
  if (!Number.isInteger(input.nextYears) || input.nextYears <= 0) {
    return { ok: false, reason: 'a retention period needs a positive number of years' }
  }
  if (input.sourceNote.trim() === '') {
    return { ok: false, reason: 'a retention period change needs its source note' }
  }
  return {
    ok: true,
    shortensExistingRows: false,
    appliesForward: true,
    audit: { action: 'billing.retention.period.changed' },
  }
}

/** Rule 9: an export archive is the workspace's own setting, not a billing record. */
export function exportArchiveRetention(): { kind: 'workspace-setting'; isBillingRecord: false } {
  return { kind: 'workspace-setting', isBillingRecord: false }
}
