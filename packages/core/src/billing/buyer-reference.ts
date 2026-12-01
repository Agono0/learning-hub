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
}
