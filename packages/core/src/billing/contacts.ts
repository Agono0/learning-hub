/**
 * Billing contact and tax details (spec 15.16, BCT-001 to BCT-003).
 *
 * Who is billed to, and what appears on the invoice. A billing contact is a named person with a verified
 * address, and being a member or an admin never implies it. Tax details are recorded as given and validated
 * against the stated rule for their country, never invented.
 */
import { message, type Message } from '../i18n/message'

/** Tax identifier shapes we validate. A country not on this list is accepted as given and marked so. */
export const TAX_ID_PATTERNS: Record<string, { pattern: RegExp; shape: string }> = {
  EG: { pattern: /^\d{9}$/, shape: 'nine digits' },
  GB: { pattern: /^[A-Z]{2}\d{6}[A-Z]?$/, shape: 'two letters, six digits, an optional letter' },
  DE: { pattern: /^DE\d{9}$/, shape: 'DE followed by nine digits' },
  FR: { pattern: /^[A-Z]{2}\d{11}$/, shape: 'two letters followed by eleven digits' },
}

export interface BillingContact {
  memberId: string | null
  email: string
  /** An outside contact gets billing notices and nothing else (BCT-001 rule 2). */
  isMember: boolean
  addressVerified: boolean
}

export interface BillingContacts {
  primary: BillingContact
  second: BillingContact | null
}

export type ContactChange =
  | { ok: true; contacts: BillingContacts; audit: string }
  | { ok: false; reason: 'not-owner' | 'unverified-address' | 'duplicate'; message: Message }

/**
 * Only the owner changes the billing contact, and the change is recorded with who made it (rule 4). Both
 * contacts are named people with a verified address (rule 1).
 */
export function changeBillingContact(input: {
  actorRole: 'owner' | 'admin' | 'member'
  actorId: string
  current: BillingContacts
  next: BillingContacts
}): ContactChange {
  if (input.actorRole !== 'owner') {
    return {
      ok: false,
      reason: 'not-owner',
      message: message('billing.records.refusal.contact-owner'),
    }
  }
  for (const c of [input.next.primary, input.next.second]) {
    if (c && !c.addressVerified) {
      return {
        ok: false,
        reason: 'unverified-address',
        message: message('billing.records.refusal.contact-unverified', { email: c.email }),
      }
    }
  }
  if (input.next.second && input.next.second.email === input.next.primary.email) {
    return {
      ok: false,
      reason: 'duplicate',
      message: message('billing.records.refusal.contact-duplicate'),
    }
  }
  return {
    ok: true,
    contacts: input.next,
    audit: `${input.actorId} changed the billing contact to ${input.next.primary.email}${input.next.second ? ` and ${input.next.second.email}` : ''}.`,
  }
}

/**
 * The one line the billing screen states (rule 3), as a catalog key and its addresses: the words
 * belong to the catalog, so an Arabic screen says it in Arabic.
 */
export function whoIsBilledLine(contacts: BillingContacts): Message {
  return contacts.second
    ? message('billing.records.buyer.two', {
        primary: contacts.primary.email,
        second: contacts.second.email,
      })
    : message('billing.records.buyer.one', { primary: contacts.primary.email })
}

/**
 * The owner leaving does not move the billing contact; the workspace is flagged as having no owner instead
 * (rule 5), so nothing bills a removed person.
 */
export function afterOwnerLeaves(contacts: BillingContacts): {
  contacts: BillingContacts
  noOwnerFlag: true
} {
  return { contacts, noOwnerFlag: true }
}

/** An unverified contact pauses notices with the reason shown, rather than bouncing silently (rule 6). */
export function noticeDelivery(contact: BillingContact): {
  send: boolean
  reason: Message | null
} {
  if (!contact.addressVerified) {
    return {
      send: false,
      reason: message('billing.records.refusal.contact-paused', { email: contact.email }),
    }
  }
  return { send: true, reason: null }
}

export interface TaxDetails {
  country: string | null
  taxId: string | null
  legalName: string | null
  address: { line1: string; city: string; postcode: string; country: string } | null
}

export type TaxCheck =
  | { ok: true; validated: boolean; note: string | null }
  | { ok: false; reason: 'bad-format'; message: Message }

/**
 * Validate a tax identifier against the stated shape for its country. A country we do not validate is
 * accepted as given and marked unvalidated, never refused and never pretended to be checked (rule 6).
 */
export function checkTaxId(details: Pick<TaxDetails, 'country' | 'taxId'>): TaxCheck {
  if (!details.taxId) return { ok: true, validated: false, note: null }
  const rule = details.country ? TAX_ID_PATTERNS[details.country] : undefined
  if (!rule) {
    return {
      ok: true,
      validated: false,
      note: 'This country’s tax identifier format is not checked; the identifier is shown as given.',
    }
  }
  if (!rule.pattern.test(details.taxId)) {
    return {
      ok: false,
      reason: 'bad-format',
      message: message('billing.records.refusal.tax-id-shape', {
        country: details.country,
        shape: rule.shape,
      }),
    }
  }
  return { ok: true, validated: true, note: null }
}

/** Tax fields are visible to the owner and the billing contact, never to a plain member (rule 7). */
export function canSeeTaxDetails(role: 'owner' | 'billing-contact' | 'member'): boolean {
  return role !== 'member'
}

/** A change applies to invoices issued after it; an issued invoice is never rewritten (rule 3). */
export function taxChangeAppliesTo(input: {
  changeAtMs: number
  invoiceIssuedAtMs: number
}): 'applies' | 'unchanged' {
  return input.invoiceIssuedAtMs >= input.changeAtMs ? 'applies' : 'unchanged'
}

/** The legal name defaults to the workspace name and is editable (rule 5). */
export function legalName(details: TaxDetails, workspaceName: string): string {
  return details.legalName?.trim() || workspaceName
}

/** Invoice recipients: both contacts by default and nobody else (BCT-003 rule 1). */
export function invoiceRecipients(contacts: BillingContacts): string[] {
  return [contacts.primary.email, ...(contacts.second ? [contacts.second.email] : [])]
}

/** The owner can always download an issued invoice, whatever the workspace's billing state (rule 2). */
export function ownerCanDownload(): true {
  return true
}

/** A failed delivery is retried on a stated schedule and then flagged (rule 3). */
export function invoiceDeliveryState(attempts: number): 'delivered' | 'retrying' | 'flagged' {
  if (attempts <= 1) return attempts === 1 ? 'delivered' : 'retrying'
  return attempts < 3 ? 'retrying' : 'flagged'
}
