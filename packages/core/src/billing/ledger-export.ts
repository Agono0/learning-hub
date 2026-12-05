/**
 * Exporting the charges ledger (CEX-001 to CEX-003, spec 15.60).
 *
 * The money timeline as rows, for the owner whose bookkeeping wants a spreadsheet
 * rather than a folder of documents. The invoice documents stay the tax documents;
 * this file is a list of what money moved.
 *
 * The rules this module holds:
 *
 * - Every row carries the provider's identifier and our own reference where one
 *   exists (CEX-001 rule 2): a row with only ours cannot be matched to the bank,
 *   and a row with only theirs cannot be matched to our documents.
 * - The window and the generation time are stated in the file (rule 3).
 * - Events the provider has not finalized are left out with a stated note and are
 *   never estimated (rule 5).
 * - The columns are fixed and documented in the file's own header (CEX-002 rule 1),
 *   amounts are numbers with the currency in its own column (rule 2), refunds and
 *   credits are negative by sign (rule 3), times carry their offset (rule 4), and
 *   the note column carries no personal data (rule 5).
 * - No running balance and no invented categories (CEX-003 rules 1 and 2), and the
 *   screen states the file's purpose and its limit in two lines (rule 3).
 */
import { message, type Message } from '../i18n/message'

import { toCsv, withBom } from '../export/csv'

export const LEDGER_COLUMNS = [
  'kind',
  'time',
  'amount',
  'currency',
  'provider_id',
  'app_reference',
  'note',
] as const

export const LEDGER_KINDS = ['charge', 'refund', 'credit', 'fee'] as const
export type LedgerKind = (typeof LEDGER_KINDS)[number]

export const LEDGER_DECIMAL_RULE =
  'amount is a decimal with two places written from the currency minor units; the currency code has its own column'

export const LEDGER_TIME_RULE =
  'time is ISO 8601 in the billing timezone with the offset written, so a charge at midnight keeps its own day'

export const LEDGER_SIGN_RULE =
  'refunds and credits are negative amounts; the kind column says what each row is'

/** CEX-002 rule 5 and CEX-003 rules 1 and 2: things this file must never carry. */
export const LEDGER_FORBIDDEN_COLUMNS = [
  'balance',
  'running_balance',
  'category',
  'tax_code',
  'member_name',
  'member_email',
  'card_last4',
] as const

/** CEX-001 rule 1: the ledger follows the billing roles, never the member role. */
export const LEDGER_EXPORT_CAPABILITY = 'billing.manage'

export const LEDGER_STATEMENT = {
  purpose: 'A record of the money events on this workspace, for your own books.',
  limit:
    'It is not an accounting system and not a tax document. The invoice documents are the tax documents.',
} as const

export const LEDGER_PENDING_NOTE =
  'Events the provider has not finalized are left out of this file. They are never estimated.'

export interface MoneyEvent {
  id: string
  kind: LedgerKind
  /** ISO 8601 with an offset, e.g. 2026-05-01T00:00:00+02:00. */
  at: string
  amountMinor: number
  currency: string
  providerId: string
  appReference: string | null
  note: string | null
  finalized: boolean
}

const ISO_WITH_OFFSET = /T\d{2}:\d{2}(:\d{2})?(Z|[+-]\d{2}:\d{2})$/

export function ledgerAccess(role: 'owner' | 'billing' | 'admin' | 'member'): {
  allowed: boolean
  reason: Message | null
} {
  if (role === 'owner' || role === 'billing') return { allowed: true, reason: null }
  return {
    allowed: false,
    reason: message('billing.records.refusal.ledger-role'),
  }
}

/** CEX-002 rule 3: the sign convention lives in the amount, not in a column name. */
export function signedAmountMinor(kind: LedgerKind, amountMinor: number): number {
  const magnitude = Math.abs(Math.trunc(amountMinor))
  return kind === 'refund' || kind === 'credit' ? -magnitude : magnitude
}

/** CEX-002 rule 2: a plain number from minor units, never a currency-formatted string. */
export function formatLedgerAmount(kind: LedgerKind, amountMinor: number): string {
  const signed = signedAmountMinor(kind, amountMinor)
  const abs = Math.abs(signed)
  const whole = Math.trunc(abs / 100)
  const cents = String(abs % 100).padStart(2, '0')
  return `${signed < 0 ? '-' : ''}${whole}.${cents}`
}

/** CEX-002 rule 5: the note carries what was bought, never who. */
export function minimizedNote(label: string): string {
  const stripped = label
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '')
    .replace(/\+?\d[\d\s-]{7,}\d/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  return stripped.slice(0, 80)
}

function assertEventTime(at: string): void {
  if (!ISO_WITH_OFFSET.test(at)) {
    throw new Error(`a ledger row needs an ISO time with an offset, got "${at}"`)
  }
}

/**
 * CEX-001 rules 2 and 5, CEX-002 rules 1 to 4: the rows themselves, pending events
 * excluded with a note.
 */
export function ledgerRows(
  events: readonly MoneyEvent[],
  options: { includePending?: boolean } = {},
): { rows: (string | null)[][]; excluded: { count: number; note: string } } {
  const includePending = options.includePending === true
  const rows: (string | null)[][] = []
  let pending = 0
  for (const event of events) {
    if (!event.finalized && !includePending) {
      pending += 1
      continue
    }
    assertEventTime(event.at)
    rows.push([
      event.kind,
      event.at,
      formatLedgerAmount(event.kind, event.amountMinor),
      event.currency,
      event.providerId,
      event.appReference,
      event.note === null ? null : minimizedNote(event.note),
    ])
  }
  return {
    rows,
    excluded: { count: pending, note: pending > 0 ? LEDGER_PENDING_NOTE : '' },
  }
}

/**
 * CEX-001 rule 3 and CEX-002: the file, with its period, its generation time and its
 * column notes written into it.
 */
export function buildLedgerCsv(input: {
  events: readonly MoneyEvent[]
  periodFrom: string
  periodTo: string
  generatedAt: string
  timezone: string
}): {
  csv: string
  columns: readonly string[]
  window: { from: string; to: string }
  excludedNote: string
} {
  const { rows, excluded } = ledgerRows(input.events)
  const notes = [
    `# charges ledger, period ${input.periodFrom} to ${input.periodTo}`,
    `# generated ${input.generatedAt} in ${input.timezone}`,
    `# columns: ${LEDGER_COLUMNS.join(', ')}`,
    `# ${LEDGER_DECIMAL_RULE}`,
    `# ${LEDGER_TIME_RULE}`,
    `# ${LEDGER_SIGN_RULE}`,
    '# there is no balance column: each row is one event',
    `# ${LEDGER_STATEMENT.limit}`,
  ]
  if (excluded.count > 0) notes.push(`# ${excluded.note} (${excluded.count} left out)`)
  const body = toCsv(LEDGER_COLUMNS, rows)
  return {
    csv: withBom(`${notes.join('\n')}\n${body}`),
    columns: LEDGER_COLUMNS,
    window: { from: input.periodFrom, to: input.periodTo },
    excludedNote: excluded.note,
  }
}
