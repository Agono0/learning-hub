/**
 * Invoice corrections (spec 15.20, CRN-001 to CRN-003).
 *
 * A correction is a new document that names the invoice it corrects. The original is never edited, renumbered
 * or withdrawn: the pair is what tells the story, and a reader must be able to see both the position that was
 * billed and the position that stands. Pure: the caller stores the document and sends the mail.
 */
import { message, type Message } from '../i18n/message'

/** The closed reason list a correction must carry (CRN-001 rule 1). */
export const CORRECTION_REASONS = [
  'wrong-seat-count',
  'wrong-period',
  'wrong-plan',
  'duplicate-charge',
  'goodwill-adjustment',
] as const

export type CorrectionReason = (typeof CORRECTION_REASONS)[number]

export const CORRECTION_REASON_WORDS: Record<CorrectionReason, string> = {
  'wrong-seat-count': 'the seat count was wrong',
  'wrong-period': 'the billing period was wrong',
  'wrong-plan': 'the plan was wrong',
  'duplicate-charge': 'the charge was taken twice',
  'goodwill-adjustment': 'a goodwill adjustment',
}

export interface IssuedInvoice {
  number: string
  status: 'draft' | 'issued' | 'void'
  issuedAtMs: number
  amountMinor: number
  currency: string
  taxDetailsRef: string
}

export interface CorrectionDocument {
  number: string
  issuedAtMs: number
  correctsInvoiceNumber: string
  /** Set only when this correction corrects an earlier correction (CRN-001 rule 5). */
  correctsCorrectionNumber: string | null
  reason: CorrectionReason
  /** A reduction produces a credit, an increase a new charge, stated as such (rule 4). */
  netEffect: 'credit' | 'charge'
  amountMinor: number
  currency: string
  /** The corrected position in words, so no reader has to subtract two documents (rule 3). */
  correctedPosition: string
  taxRecalculated: true
  taxDetailsRef: string
}

export type IssueResult =
  | { ok: true; document: CorrectionDocument; original: IssuedInvoice }
  | { ok: false; reason: string; message: Message }

/**
 * Issue a correction against an issued invoice. A draft is corrected before issue and produces no document
 * (rule 7); a second correction must name the first (rule 5).
 */
export function issueCorrection(input: {
  invoice: IssuedInvoice
  outstandingCorrectionNumber: string | null
  correctionNumber: string
  nowMs: number
  reason: string
  correctedAmountMinor: number
  correctedPosition: string
  taxDetailsRef: string
}): IssueResult {
  if (input.invoice.status !== 'issued') {
    return {
      ok: false,
      reason: 'not-issued',
      message:
        'A correction is issued against an issued invoice. A draft is corrected before it is issued.',
    }
  }
  if (!CORRECTION_REASONS.includes(input.reason as CorrectionReason)) {
    return {
      ok: false,
      reason: 'bad-reason',
      message: message('billing.records.refusal.correction-reason', {
        reasons: CORRECTION_REASONS.join(', '),
      }),
    }
  }
  if (input.outstandingCorrectionNumber === null && input.correctedPosition.trim() === '') {
    return {
      ok: false,
      reason: 'no-position',
      message: message('billing.records.refusal.correction-position'),
    }
  }
  const delta = input.correctedAmountMinor - input.invoice.amountMinor
  const netEffect: 'credit' | 'charge' = delta <= 0 ? 'credit' : 'charge'
  return {
    ok: true,
    original: input.invoice,
    document: {
      number: input.correctionNumber,
      issuedAtMs: input.nowMs,
      correctsInvoiceNumber: input.invoice.number,
      correctsCorrectionNumber: input.outstandingCorrectionNumber,
      reason: input.reason as CorrectionReason,
      netEffect,
      amountMinor: Math.abs(delta),
      currency: input.invoice.currency,
      correctedPosition: input.correctedPosition.trim(),
      taxRecalculated: true,
      taxDetailsRef: input.taxDetailsRef,
    },
  }
}

/** The net position for a period: the invoice plus every correction against it (CRN-002 rule 1). */
export function netPosition(input: {
  invoice: IssuedInvoice
  corrections: readonly CorrectionDocument[]
}): { currency: string; amountMinor: number; label: string } {
  const signed = input.corrections.reduce(
    (sum, c) => sum + (c.netEffect === 'credit' ? -c.amountMinor : c.amountMinor),
    input.invoice.amountMinor,
  )
  return {
    currency: input.invoice.currency,
    amountMinor: signed,
    label:
      input.corrections.length === 0 ? 'as invoiced' : `corrected (${input.corrections.length})`,
  }
}

/** A download returns its own document, never a merged one (CRN-002 rule 5). */
export function downloadKind(
  document: IssuedInvoice | CorrectionDocument,
): 'original' | 'correction' {
  return 'correctsInvoiceNumber' in document ? 'correction' : 'original'
}

/**
 * Who receives the correction: the same people an invoice reaches (CRN-003 rule 1). A member who can see
 * billing sees that a correction exists but is not mailed it and cannot download it (rule 5).
 */
export function correctionDelivery(input: {
  ownerEmail: string
  billingContactEmail: string | null
  viewerRole: 'owner' | 'billing-contact' | 'member'
}): { recipients: string[]; canDownload: boolean; canSeeItExists: boolean } {
  const recipients = [input.ownerEmail]
  if (input.billingContactEmail && input.billingContactEmail !== input.ownerEmail) {
    recipients.push(input.billingContactEmail)
  }
  if (input.viewerRole === 'member') {
    return { recipients: [], canDownload: false, canSeeItExists: true }
  }
  return { recipients, canDownload: true, canSeeItExists: true }
}

/** The mail names the original, the reason in words and the net effect; it carries no workspace content. */
export function correctionMailBody(document: CorrectionDocument, invoiceNumber: string): string {
  const effect =
    document.netEffect === 'credit'
      ? `a credit of ${document.amountMinor} ${document.currency}`
      : `a further charge of ${document.amountMinor} ${document.currency}`
  return `Correction ${document.number} corrects invoice ${invoiceNumber}: ${CORRECTION_REASON_WORDS[document.reason]}. This is ${effect}. ${document.correctedPosition}`
}

/** A delivery failure is retried and then flagged on the billing screen (CRN-003 rule 3). */
export function deliveryOutcome(attempts: number): 'delivered' | 'retrying' | 'flagged' {
  if (attempts <= 0) return 'retrying'
  if (attempts === 1) return 'delivered'
  return attempts < 3 ? 'retrying' : 'flagged'
}
