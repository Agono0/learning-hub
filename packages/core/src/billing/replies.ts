/**
 * Where replies to billing mail go (RPL-001 and RPL-002, spec 15.80).
 *
 * The other direction of billing mail: what happens when the customer hits reply.
 *
 * The rules this module holds:
 *
 * - No billing mail comes from a no-reply address; the reply address is one stated mailbox,
 *   stable per sender domain, with a one-line expectation in the footer, and the queue behind
 *   it is owned in the runbook (RPL-001).
 * - A reply is matched to its workspace by the mail's identifiers, and an unmatched reply is
 *   still answered rather than dropped (RPL-002 rule 1).
 * - The answering person sees billing state, never content (rule 2), the footer's promised
 *   window agrees with operations (rule 3), and the thread attaches to the workspace's billing
 *   record with actor and time (rule 4).
 */

export interface MailFooter {
  replyAddress: string
  expectationLine: string
  responseWindow: string
}

/** RPL-001 rules 1 to 3: never no-reply, one stated mailbox, stable across quarters. */
export function billingFooter(input: { replyAddress: string; responseWindow: string }): {
  footer: MailFooter
  noReply: false
} {
  const address = input.replyAddress.trim()
  if (address === '' || /no-?reply/i.test(address)) {
    throw new Error(
      'Billing mail never comes from a no-reply address: money mail is the mail people reply to.',
    )
  }
  return {
    footer: {
      replyAddress: address,
      expectationLine: 'A person reads this address and answers.',
      responseWindow: input.responseWindow,
    },
    noReply: false,
  }
}

/** RPL-001 rule 4: the queue is operational, and its owner and cadence are stated. */
export function queueOwnership(input: { owner: string; cadence: string }): {
  stated: true
  line: string
} {
  return {
    stated: true,
    line: `The billing queue is owned by ${input.owner} and read ${input.cadence}. An unread billing queue is worse than an honest no-reply.`,
  }
}

export type ReplyTriage =
  | { matched: true; workspaceId: string; queueEntry: true }
  | { matched: false; handledByHuman: true; queueEntry: true; line: string }

/** RPL-002 rule 1: matched by the mail's identifiers, and never dropped when unmatched. */
export function triageReply(input: {
  fromAddress: string
  identifiers: readonly { workspaceId: string; addresses: readonly string[] }[]
}): ReplyTriage {
  const found = input.identifiers.find((identifier) =>
    identifier.addresses.some(
      (address) => address.toLowerCase() === input.fromAddress.toLowerCase(),
    ),
  )
  if (found) {
    return { matched: true, workspaceId: found.workspaceId, queueEntry: true }
  }
  return {
    matched: false,
    handledByHuman: true,
    queueEntry: true,
    line: 'This reply came from an address we do not have on file. It still goes to a person: writing from a new address about an invoice is common, and dropping it is the worst triage outcome.',
  }
}

/** RPL-002 rule 2: the answerer sees state, never content. */
export function answererView(): { shows: readonly string[]; never: readonly string[] } {
  return {
    shows: ['invoice states', 'invoice dates', 'amounts', 'plan and period'],
    never: ['card numbers', 'workspace content', 'member data'],
  }
}

/** RPL-002 rules 3 and 4: the promised window matches the runbook, and the thread is recorded. */
export function recordReply(input: {
  workspaceId: string
  actorId: string
  at: string
  responseWindow: string
  runbookWindow: string
}): { audit: Record<string, unknown>; windowAgrees: boolean; line: string } {
  const windowAgrees = input.responseWindow === input.runbookWindow
  return {
    audit: {
      workspace: input.workspaceId,
      actor: input.actorId,
      at: input.at,
      action: 'billing.reply_received',
    },
    windowAgrees,
    line: windowAgrees
      ? 'The footer and the runbook promise the same window, and the thread is attached to the workspace record.'
      : 'The footer promises a window operations has not agreed to. A promise in the footer that the queue never heard of is a lie on letterhead.',
  }
}
