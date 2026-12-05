/**
 * One-off charges (OTC-001 to OTC-003, spec 15.82).
 *
 * A one-off is its own line kind with an explicit one-time marker where the period would be. It rides the
 * same line shape as every other line, never recurs, never changes entitlements and never sits inside the
 * recurring total. Issuing one is a team-only act with a reason. Amounts are integer minor units.
 */
import { message, type Message } from '../i18n/message'

export type LinePeriod = 'one-time' | { start: string; end: string }

export interface InvoiceLine {
  description: string
  quantity: number
  unit: string
  amountMinor: number
  period: LinePeriod
  /** The quote an accepted one-off came from, named on the line (OTC-002 rule 3). */
  quoteId?: string
}

export function isOneOff(line: InvoiceLine): boolean {
  return line.period === 'one-time'
}

export function makeOneOffLine(i: {
  description: string
  quantity?: number
  unit?: string
  amountMinor: number
  quoteId?: string
}): InvoiceLine {
  if (i.description.trim().length === 0) throw new RangeError('a one-off line needs a description')
  if (!Number.isInteger(i.amountMinor) || i.amountMinor <= 0)
    throw new RangeError('the amount must be a positive whole amount')
  return {
    description: i.description.trim(),
    quantity: i.quantity ?? 1,
    unit: i.unit ?? 'once',
    amountMinor: i.amountMinor,
    period: 'one-time',
    quoteId: i.quoteId,
  }
}

/** What the customer pays each period: one-time lines never count (OTC-003 rule 2). */
export function recurringTotalMinor(lines: readonly InvoiceLine[]): number {
  return lines.filter((l) => !isOneOff(l)).reduce((n, l) => n + l.amountMinor, 0)
}

/** What they also owe once, shown in its own section. */
export function oneOffTotalMinor(lines: readonly InvoiceLine[]): number {
  return lines.filter(isOneOff).reduce((n, l) => n + l.amountMinor, 0)
}

/** The lines that carry into the next invoice: a one-off is dated to its own invoice only (OTC-001 rule 3). */
export function carriedToNextInvoice(lines: readonly InvoiceLine[]): InvoiceLine[] {
  return lines.filter((l) => !isOneOff(l))
}

export type OneOffAct =
  | { ok: false; reason: Message }
  | {
      ok: true
      placement: 'own-invoice' | 'next-recurring-invoice'
      audit: { workspaceId: string; reason: string }
      /** Appears on the upcoming preview as soon as it exists (OTC-002 rule 4). */
      appearsOnPreview: true
      ledgerRow: { kind: 'one-time-charge' }
      /** None of these can happen from a one-off (OTC-003). */
      recurs: false
      changesEntitlements: false
    }

export function decideOneOffAct(i: {
  actorIsTeam: boolean
  workspaceId: string
  description: string
  amountMinor: number
  reason: string
  placement: 'own-invoice' | 'next-recurring-invoice' | null
}): OneOffAct {
  if (!i.actorIsTeam) return { ok: false, reason: message('billing.records.refusal.charge-team') }
  if (i.description.trim().length === 0)
    return { ok: false, reason: message('billing.records.refusal.charge-description') }
  if (!Number.isInteger(i.amountMinor) || i.amountMinor <= 0)
    return { ok: false, reason: message('billing.records.refusal.charge-amount') }
  if (i.reason.trim().length === 0)
    return { ok: false, reason: message('billing.records.refusal.charge-reason') }
  if (!i.placement)
    return {
      ok: false,
      reason: message('billing.records.refusal.charge-placement'),
    }
  return {
    ok: true,
    placement: i.placement,
    audit: { workspaceId: i.workspaceId, reason: i.reason.trim() },
    appearsOnPreview: true,
    ledgerRow: { kind: 'one-time-charge' },
    recurs: false,
    changesEntitlements: false,
  }
}
