/**
 * Invoice delivery and resend (INR-001 to INR-003, spec 15.50).
 *
 * The invoice's journey after it is issued: where it was sent, whether it landed,
 * and how the owner gets another copy. The document and its recipient rules
 * belong to others; this module owns the send's state and the resend.
 *
 * The rules this module holds:
 *
 * - Each invoice row shows the mail's state and the address it went to, from the
 *   mail path's own events (rule 1).
 * - A bounced invoice mail is a stated billing problem, with the bounce kind in
 *   plain words (rule 2): an invoice that never arrives becomes a missed payment
 *   with an innocent face.
 * - A complained mail says so plainly and no resend goes to that address until
 *   the contact changes (rule 3).
 * - The state is per send: a resend starts a fresh state line and the row shows
 *   the latest with the send count (rule 4).
 * - A contact change offers to resend the current period's unpaid invoice to the
 *   new address (rule 5).
 * - The download always works, which is why a resend is a convenience and never
 *   a crisis (INR-003).
 */
import { message, type Message } from '../i18n/message'

/** The closed state set shared with every workspace mail. */
export const INVOICE_MAIL_STATES = [
  'sending',
  'sent',
  'delivered',
  'bounced',
  'complained',
] as const
export type InvoiceMailState = (typeof INVOICE_MAIL_STATES)[number]

export interface InvoiceSend {
  state: InvoiceMailState
  at: string
  to: string
  bounceKind?: 'mailbox-full' | 'address-not-found' | 'blocked' | 'unknown'
}

export interface DeliveryRow {
  invoiceNumber: string
  latest: InvoiceSend | null
  sendCount: number
  /** Rule 2: a bounced mail is a stated problem, in plain words the catalog owns. */
  problem: Message | null
  /** Which bounce word the sentence needs, when the mail bounced. */
  bounceKind?: 'mailbox-full' | 'address-not-found' | 'blocked' | 'unknown'
  /** Rule 3. */
  resendAllowed: boolean
  /** INR-003: the document is always downloadable whatever the mail did. */
  downloadAlwaysWorks: true
}

/** Build the row the invoice list shows (rules 1 to 4). */
export function deliveryRow(input: {
  invoiceNumber: string
  sends: readonly InvoiceSend[]
}): DeliveryRow {
  const sends = input.sends
  const latest = sends[sends.length - 1]
  if (latest === undefined) {
    return {
      invoiceNumber: input.invoiceNumber,
      latest: null,
      sendCount: 0,
      problem: message('billing.records.delivery.not-sent'),
      resendAllowed: true,
      downloadAlwaysWorks: true,
    }
  }
  if (latest.state === 'bounced') {
    const kind = latest.bounceKind ?? 'unknown'
    return {
      invoiceNumber: input.invoiceNumber,
      latest,
      sendCount: sends.length,
      problem: message('billing.records.delivery.bounced'),
      bounceKind: kind,
      resendAllowed: true,
      downloadAlwaysWorks: true,
    }
  }
  if (latest.state === 'complained') {
    return {
      invoiceNumber: input.invoiceNumber,
      latest,
      sendCount: sends.length,
      problem: message('billing.records.delivery.complained'),
      resendAllowed: false,
      downloadAlwaysWorks: true,
    }
  }
  return {
    invoiceNumber: input.invoiceNumber,
    latest,
    sendCount: sends.length,
    problem: null,
    resendAllowed: true,
    downloadAlwaysWorks: true,
  }
}

export type ResendDecision =
  | {
      ok: true
      /** Rule 4: a fresh state line, not an overwrite. */
      startsNewStateLine: true
      sendCount: number
      state: 'sending'
      to: string
    }
  | { ok: false; reason: Message }

/** Resend an invoice. Refused after a complaint to that same address (rule 3). */
export function decideResend(input: {
  invoiceNumber: string
  sends: readonly InvoiceSend[]
  to: string
  billingContact: string
}): ResendDecision {
  const last = input.sends[input.sends.length - 1]
  if (last?.state === 'complained' && last.to === input.to) {
    return {
      ok: false,
      reason: message('billing.records.delivery.complained-resend'),
    }
  }
  if (input.to !== input.billingContact) {
    return { ok: false, reason: message('billing.records.delivery.only-billing-contact') }
  }
  return {
    ok: true,
    startsNewStateLine: true,
    sendCount: input.sends.length + 1,
    state: 'sending',
    to: input.to,
  }
}

/** Rule 5: the offer a contact change carries. */
export function contactChangeOffer(input: {
  newAddress: string
  unpaidInvoiceNumber: string | null
}): { offerResend: boolean; invoiceNumber: string | null; note: string } {
  if (input.unpaidInvoiceNumber === null) {
    return { offerResend: false, invoiceNumber: null, note: 'No unpaid invoice to resend.' }
  }
  return {
    offerResend: true,
    invoiceNumber: input.unpaidInvoiceNumber,
    note: `Send ${input.unpaidInvoiceNumber} to ${input.newAddress} as well?`,
  }
}

/** INR-003: the download that always works, whatever the mail did. */
export function downloadAvailability(): {
  alwaysAvailable: true
  requiresMailState: false
  requiresDelivery: false
} {
  return { alwaysAvailable: true, requiresMailState: false, requiresDelivery: false }
}

/**
 * Whether this build has any way to send mail. It does not: there is no mail transport in
 * `packages` or `apps`, so no send is ever observed. The screen reads this so that it never writes a
 * delivery state the app cannot see (a "sent" or "delivered" with no message behind it).
 */
export const MAIL_TRANSPORT_CONNECTED = false

/**
 * The line a record's delivery row shows, and whether a resend is offered. With no transport the
 * honest line is that the owner downloads the document and sends it themselves, and no resend is
 * offered because there is nothing to resend with (INR-003: the download is the path that works).
 * With a transport, the line is the mail path's own latest state, as before.
 */
export function deliveryWording(input: { row: DeliveryRow; transportConnected: boolean }): {
  line: Message
  resendOffered: boolean
} {
  if (!input.transportConnected) {
    return { line: message('billing.documents.delivery.by-hand'), resendOffered: false }
  }
  return {
    line: message(`billing.records.delivery.state.${input.row.latest?.state ?? 'not-sent'}`),
    resendOffered: input.row.resendAllowed,
  }
}
