/**
 * A buyer's own reference on invoices (PON-001 to PON-003, spec 15.53).
 *
 * The short reference text a workspace's buyer needs printed on every invoice so
 * their own bookkeeping can match it: a purchase-order number, a cost-centre
 * code, a project tag.
 *
 * The rules this module holds:
 *
 * - One short free-text field with a stated length bound, entered by the billing
 *   contact or an owner (rule 1). Bookkeeping references are the buyer's private
 *   vocabulary; a structured picker would only pretend to know it.
 * - It prints in a stated, stable position, and the setting screen previews that
 *   position (rule 2).
 * - It is validated for length and characters only, never for content (rule 3):
 *   the buyer's code is not ours, and a rejected hyphen is a support ticket.
 * - Setting and changing it writes the audit view with actor and time (rule 4).
 * - It rides the mail and the download identically (rule 5).
 */
import { message, type Message } from '../i18n/message'

/** Stated length bound (rule 1). */
export const BUYER_REFERENCE_MAX = 60

/** The stated, stable place on the document (rule 2). */
export const BUYER_REFERENCE_POSITION = 'below the invoice number, above the line items'

/** Printable characters: letters, digits, spaces and ordinary punctuation (rule 3). */
const ALLOWED = /^[\p{L}\p{N} .,:/#&()_+-]+$/u

export type ReferenceDecision =
  { ok: true; value: string; printsAt: string } | { ok: false; reason: Message }

/** Trim and validate a reference. Empty clears it (a workspace may have none). */
export function normalizeReference(input: { raw: string }): ReferenceDecision {
  const value = input.raw.trim().replace(/\s+/g, ' ')
  if (value === '') return { ok: true, value: '', printsAt: BUYER_REFERENCE_POSITION }
  if (value.length > BUYER_REFERENCE_MAX) {
    return {
      ok: false,
      reason: message('billing.records.refusal.reference-too-long', { max: BUYER_REFERENCE_MAX }),
    }
  }
  if (!ALLOWED.test(value)) {
    return {
      ok: false,
      reason: message('billing.records.refusal.reference-characters'),
    }
  }
  return { ok: true, value, printsAt: BUYER_REFERENCE_POSITION }
}

export type ReferenceChangeDecision =
  | {
      ok: true
      value: string
      audit: {
        action: 'billing.buyer_reference.changed'
        from: string | null
        to: string
        actorId: string
      }
      /** Rule: invoices already issued keep what they were issued with. */
      appliesToFutureInvoicesOnly: true
      previewShown: true
    }
  | { ok: false; reason: Message }

/** Set or change the reference. Billing contact or owner (rule 1), audited (rule 4). */
export function decideReferenceChange(input: {
  actorRole: 'owner' | 'billing-contact' | 'admin' | 'member'
  actorId: string
  current: string | null
  raw: string
}): ReferenceChangeDecision {
  if (input.actorRole !== 'owner' && input.actorRole !== 'billing-contact') {
    return { ok: false, reason: message('billing.records.refusal.reference-who') }
  }
  const normalized = normalizeReference({ raw: input.raw })
  if (!normalized.ok) return { ok: false, reason: normalized.reason }
  if ((input.current ?? '') === normalized.value) {
    return { ok: false, reason: message('billing.records.refusal.reference-set') }
  }
  return {
    ok: true,
    value: normalized.value,
    audit: {
      action: 'billing.buyer_reference.changed',
      from: input.current,
      to: normalized.value,
      actorId: input.actorId,
    },
    appliesToFutureInvoicesOnly: true,
    previewShown: true,
  }
}

/**
 * The reference as it appears on one copy of the document (rule 5). The mail and
 * the download read the same stored value, so a test can compare the two.
 */
export function referenceOnDocument(input: { stored: string | null; copy: 'mail' | 'download' }): {
  present: boolean
  value: string
  position: string
} {
  const value = input.stored?.trim() ?? ''
  return { present: value !== '', value, position: BUYER_REFERENCE_POSITION }
}

/**
 * The mailed invoice and the downloaded copy carry the same reference (PON-001 rule 5). Both copies
 * read one stored value, so this is the check that the rendering did not drift: a reference printed
 * on one copy and missing from the other is worse than none, because the buyer matches their books
 * against a document the other copy does not show.
 */
export function sameOnBothCopies(input: { mail: string | null; download: string | null }): {
  identical: boolean
  line: string
} {
  const identical = input.mail === input.download
  return {
    identical,
    line: identical
      ? 'The mailed invoice and the downloaded copy carry the same reference.'
      : 'The two copies disagree on the reference. A reference that exists on one copy exists nowhere.',
  }
}
