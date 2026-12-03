/**
 * A buyer's own reference on invoices (PON-001 to PON-003, spec 15.53).
 *
 * The short text a workspace's buyer needs printed on every invoice so their own bookkeeping
 * can match it: a purchase-order number, a cost-centre code, a project tag.
 *
 * The rules this module holds:
 *
 * - One short free-text field, validated only for length and characters, never content, and
 *   printed in a stated position with a preview on the setting screen (PON-001 rules 1 to 3).
 * - Setting and changing it is audited, and the mail and the download carry the same value
 *   (rules 4 and 5).
 * - A change touches future invoices only; issued invoices keep what they printed, and the
 *   past moves through the correction path, never a quiet edit (PON-002).
 * - Each invoice carries the value that was set when it was issued, so the boundary is the
 *   issue, not the click (rule 4).
 */

export const BUYER_REFERENCE_MAX_LENGTH = 40

/** PON-001 rule 2: the stated, stable position, shown as a preview before saving. */
export const REFERENCE_PRINT_POSITION = 'under the invoice number, above the line items'

export type ReferenceCheck = { ok: true; value: string } | { ok: false; reason: string }

/** PON-001 rules 1 and 3: length and characters only. */
export function validateReference(input: { value: string }): ReferenceCheck {
  const value = input.value.trim()
  if (value.length > BUYER_REFERENCE_MAX_LENGTH) {
    return {
      ok: false,
      reason: `A reference is at most ${BUYER_REFERENCE_MAX_LENGTH} characters. This one is ${value.length}.`,
    }
  }
  if (/[\u0000-\u001f]/.test(value)) {
    return { ok: false, reason: 'A reference cannot contain control characters or line breaks.' }
  }
  return { ok: true, value }
}

/** PON-001 rule 2 and 4: the preview and the audit entry for a set or a change. */
export function saveReference(input: {
  actorRole: string
  actorId: string
  previous: string | null
  next: string
  at: string
}): { ok: true; audit: Record<string, unknown>; preview: string } | { ok: false; reason: string } {
  if (input.actorRole !== 'owner' && input.actorRole !== 'billing') {
    return { ok: false, reason: 'The billing contact or an owner sets the buyer reference.' }
  }
  const checked = validateReference({ value: input.next })
  if (!checked.ok) return checked
  return {
    ok: true,
    audit: {
      actor: input.actorId,
      action: 'billing.buyer_reference.changed',
      from: input.previous,
      to: checked.value === '' ? null : checked.value,
      at: input.at,
    },
    preview: `Your invoices will print "${checked.value}" ${REFERENCE_PRINT_POSITION}.`,
  }
}

/** PON-002 rules 1 and 4: the value an invoice carries is the one set when it was issued. */
export function referenceOnInvoice(input: {
  issuedAt: string
  changes: readonly { value: string | null; setAt: string }[]
}): string | null {
  const applied = input.changes
    .filter((change) => Date.parse(change.setAt) <= Date.parse(input.issuedAt))
    .sort((a, b) => Date.parse(a.setAt) - Date.parse(b.setAt))
  return applied.length === 0 ? null : applied[applied.length - 1].value
}

/** PON-002 rules 1 and 2: the future-only note and the correction path for the past. */
export function changeNotes(): { futureOnly: string; pastPath: string } {
  return {
    futureOnly:
      'Invoices already issued keep the reference they printed. This change applies to invoices issued from now on.',
    pastPath:
      'If a past invoice needs a different reference, use the correction path. It issues a correction document; it never edits the invoice.',
  }
}

/** PON-002 rule 3: clearing is a change like any other, and it is recorded. */
export function clearReference(input: { actorId: string; at: string }): {
  audit: Record<string, unknown>
  line: string
} {
  return {
    audit: {
      actor: input.actorId,
      action: 'billing.buyer_reference.changed',
      to: null,
      at: input.at,
    },
    line: 'The reference was cleared. Future invoices print without it, and the change is on the record.',
  }
}

/** PON-001 rule 5: the mail and the download carry the same value, or it exists nowhere. */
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

/** Stated length bound (rule 1). */
export const BUYER_REFERENCE_MAX = 60

/** The stated, stable place on the document (rule 2). */
export const BUYER_REFERENCE_POSITION = 'below the invoice number, above the line items'

/** Printable characters: letters, digits, spaces and ordinary punctuation (rule 3). */
const ALLOWED = /^[\p{L}\p{N} .,:/#&()_+-]+$/u

export type ReferenceDecision =
  { ok: true; value: string; printsAt: string } | { ok: false; reason: string }

/** Trim and validate a reference. Empty clears it (a workspace may have none). */
export function normalizeReference(input: { raw: string }): ReferenceDecision {
  const value = input.raw.trim().replace(/\s+/g, ' ')
  if (value === '') return { ok: true, value: '', printsAt: BUYER_REFERENCE_POSITION }
  if (value.length > BUYER_REFERENCE_MAX) {
    return { ok: false, reason: `a reference is at most ${BUYER_REFERENCE_MAX} characters` }
  }
  if (!ALLOWED.test(value)) {
    return {
      ok: false,
      reason: 'a reference may use letters, digits, spaces and ordinary punctuation only',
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
  | { ok: false; reason: string }

/** Set or change the reference. Billing contact or owner (rule 1), audited (rule 4). */
export function decideReferenceChange(input: {
  actorRole: 'owner' | 'billing-contact' | 'admin' | 'member'
  actorId: string
  current: string | null
  raw: string
}): ReferenceChangeDecision {
  if (input.actorRole !== 'owner' && input.actorRole !== 'billing-contact') {
    return { ok: false, reason: 'the billing contact or an owner sets the reference' }
  }
  const normalized = normalizeReference({ raw: input.raw })
  if (!normalized.ok) return { ok: false, reason: normalized.reason }
  if ((input.current ?? '') === normalized.value) {
    return { ok: false, reason: 'that reference is already set' }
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
