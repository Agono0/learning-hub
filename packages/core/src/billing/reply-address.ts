/**
 * Where replies to billing mail go (RPL-001 to RPL-003, spec 15.80).
 *
 * The other direction of billing mail: what happens when the customer hits
 * reply. Every billing mail we send invites a reply by existing; an invoice mail
 * from a no-reply address is a door slammed on a money question.
 *
 * The rules this module holds:
 *
 * - No billing mail ever comes from a no-reply address (rule 1).
 * - The reply address is one stated mailbox for billing, named in the footer
 *   with a one-line expectation ("a person reads this") (rule 2).
 * - The address is stable per sender domain, not generated per mail, so a
 *   customer who saved it still reaches us next quarter (rule 3).
 * - The queue's existence is operational and stated in the runbook, with its
 *   owner and cadence (rule 4).
 */

/** Every kind of billing mail the rule covers. */
export const BILLING_MAIL_KINDS = [
  'invoice',
  'invoice-resend',
  'renewal-reminder',
  'payment-failed',
  'plan-limit-warning',
  'void-notice',
  'refund-notice',
  'dispute-notice',
  'quote',
] as const

export type BillingMailKind = (typeof BILLING_MAIL_KINDS)[number]

/** The one stated mailbox, per sender domain (rules 2 and 3). */
export const BILLING_REPLY_MAILBOX = 'billing@learning-hub.example'

/** The expectation line that goes in the footer beside it (rule 2). */
export const BILLING_REPLY_EXPECTATION = 'A person reads this. Reply here and we will answer.'

const NO_REPLY = /^(no-?reply|do-?not-?reply|donotreply)@/i

export function isNoReplyAddress(address: string): boolean {
  return NO_REPLY.test(address.trim())
}

export type ReplyHeaderDecision =
  | {
      ok: true
      kind: BillingMailKind
      replyTo: string
      footerLine: string
      /** Rule 3: same address for every mail kind from this domain. */
      stablePerDomain: true
    }
  | { ok: false; reason: string }

/**
 * The reply header and footer line for one billing mail. A no-reply address is
 * refused outright (rule 1), and the mailbox must be the stated one (rule 2).
 */
export function replyHeaderFor(input: {
  kind: BillingMailKind
  replyTo: string
}): ReplyHeaderDecision {
  const address = input.replyTo.trim().toLowerCase()
  if (address === '') return { ok: false, reason: 'billing mail needs a reply address' }
  if (isNoReplyAddress(address)) {
    return { ok: false, reason: 'billing mail never comes from a no-reply address' }
  }
  if (address !== BILLING_REPLY_MAILBOX) {
    return {
      ok: false,
      reason: `billing mail replies go to ${BILLING_REPLY_MAILBOX}, not ${address}`,
    }
  }
  return {
    ok: true,
    kind: input.kind,
    replyTo: address,
    footerLine: `${BILLING_REPLY_EXPECTATION} ${BILLING_REPLY_MAILBOX}`,
    stablePerDomain: true,
  }
}

/** Rule 4: the queue is staffed, and the runbook says by whom and how often. */
export function replyQueueRunbook(): {
  mailbox: string
  owner: string
  cadence: string
  unreadQueueWorseThanNoReply: true
} {
  return {
    mailbox: BILLING_REPLY_MAILBOX,
    owner: 'billing operations',
    cadence: 'every business day',
    unreadQueueWorseThanNoReply: true,
  }
}
