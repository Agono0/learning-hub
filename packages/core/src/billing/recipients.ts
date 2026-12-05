/**
 * Extra recipients for invoices (CPY-001 to CPY-003, spec 15.75).
 *
 * The accountant's inbox: invoices copied to addresses beyond the billing
 * contact. The billing contact always gets the invoice; an extra recipient is a
 * copy, never a replacement, and this module keeps that hierarchy.
 *
 * The rules this module holds:
 *
 * - The list is owner-only to edit, bounded to a stated small count, and
 *   re-authenticated on change (rule 1): every address on it receives the
 *   workspace's money documents.
 * - An address is stored only after a confirmation mail to it is answered
 *   (rule 2): an invoice stream to a mistyped address is a data leak that renews
 *   itself monthly.
 * - The copy rides with the billing contact's send, never instead of it (rule 3).
 * - The list shows each address's confirmation state to the owner (rule 4).
 */
import { message, type Message } from '../i18n/message'

/** Stated small bound on the list (rule 1). */
export const MAX_EXTRA_RECIPIENTS = 5

export interface ExtraRecipient {
  address: string
  confirmed: boolean
}

const ADDRESS = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function normalizeAddress(raw: string): string {
  return raw.trim().toLowerCase()
}

export type AddRecipientDecision =
  | {
      ok: true
      address: string
      /** Rule 2: nothing is sent to it until the confirmation is answered. */
      receivesInvoicesUntilConfirmed: false
      confirmationMailSent: true
      event: 'invoice.recipient_added'
    }
  | { ok: false; reason: Message }

/** Add one address. Owner only, re-authenticated, bounded (rules 1 and 2). */
export function decideAddRecipient(input: {
  actorIsOwner: boolean
  reauthenticated: boolean
  existing: readonly ExtraRecipient[]
  rawAddress: string
}): AddRecipientDecision {
  if (!input.actorIsOwner) {
    return { ok: false, reason: message('billing.records.refusal.recipient-owner') }
  }
  if (!input.reauthenticated) {
    return { ok: false, reason: message('billing.records.refusal.recipient-reauth') }
  }
  const address = normalizeAddress(input.rawAddress)
  if (!ADDRESS.test(address)) {
    return { ok: false, reason: message('billing.records.refusal.recipient-format') }
  }
  if (input.existing.some((r) => normalizeAddress(r.address) === address)) {
    return { ok: false, reason: message('billing.records.refusal.recipient-duplicate') }
  }
  if (input.existing.length >= MAX_EXTRA_RECIPIENTS) {
    return {
      ok: false,
      reason: message('billing.records.refusal.recipient-limit', { max: MAX_EXTRA_RECIPIENTS }),
    }
  }
  return {
    ok: true,
    address,
    receivesInvoicesUntilConfirmed: false,
    confirmationMailSent: true,
    event: 'invoice.recipient_added',
  }
}

/** Confirm an address when its confirmation mail is answered (rule 2). */
export function decideConfirmRecipient(input: {
  existing: readonly ExtraRecipient[]
  address: string
  tokenMatches: boolean
}):
  | { ok: true; recipients: ExtraRecipient[]; event: 'invoice.recipient_confirmed' }
  | { ok: false; reason: Message } {
  const address = normalizeAddress(input.address)
  const found = input.existing.find((r) => normalizeAddress(r.address) === address)
  if (!found) return { ok: false, reason: message('billing.records.refusal.recipient-missing') }
  if (!input.tokenMatches)
    return { ok: false, reason: message('billing.records.refusal.recipient-token') }
  return {
    ok: true,
    recipients: input.existing.map((r) =>
      normalizeAddress(r.address) === address ? { ...r, confirmed: true } : r,
    ),
    event: 'invoice.recipient_confirmed',
  }
}

/** Remove an address. Owner only; the billing contact is not on this list at all. */
export function decideRemoveRecipient(input: {
  actorIsOwner: boolean
  existing: readonly ExtraRecipient[]
  address: string
}): { ok: true; recipients: ExtraRecipient[] } | { ok: false; reason: Message } {
  if (!input.actorIsOwner) {
    return { ok: false, reason: message('billing.records.refusal.recipient-owner') }
  }
  const address = normalizeAddress(input.address)
  const next = input.existing.filter((r) => normalizeAddress(r.address) !== address)
  if (next.length === input.existing.length)
    return { ok: false, reason: message('billing.records.refusal.recipient-missing') }
  return { ok: true, recipients: next }
}

/**
 * Who receives one issued invoice (rule 3). The billing contact is always first
 * and always present; only confirmed extras ride along.
 */
export function recipientsForInvoice(input: {
  billingContact: string
  extras: readonly ExtraRecipient[]
}): { to: string; cc: string[]; unconfirmedSkipped: string[] } {
  const confirmed = input.extras.filter((r) => r.confirmed).map((r) => normalizeAddress(r.address))
  const unconfirmed = input.extras
    .filter((r) => !r.confirmed)
    .map((r) => normalizeAddress(r.address))
  return {
    to: normalizeAddress(input.billingContact),
    cc: confirmed,
    unconfirmedSkipped: unconfirmed,
  }
}
