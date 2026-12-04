/**
 * Abuse limits and spam protection (spec 17.06, CAP-009).
 *
 * Mail from a blocked sender is rejected at the server with a bounce and never stored. Repeated
 * abuse is reported in the account security view, and a block entry can be removed by the person at
 * any time.
 *
 * Rules 2 and 3 are not here. An unauthenticated share path is a 401 from `requirePrincipal`, and a
 * burst over the capture limit is `captureLimit` in `limits.ts` (QCP-010), enforced by the capture
 * route with a 429 and Retry-After. One rule, one implementation.
 */

export type AbuseDecision = { kind: 'accept' } | { kind: 'bounce'; stored: false }

/** A blocked sender is bounced at the server and nothing is stored (rule 1). */
export function blockedSender(sender: string, block: string[]): AbuseDecision {
  return block.includes(sender) ? { kind: 'bounce', stored: false } : { kind: 'accept' }
}

/** Repeated abuse is reported in the account security view (rule 4). */
export function reportAbuse(
  events: { at: number; kind: 'blocked-sender' | 'unauthorized' | 'burst' | 'policy-violated' }[],
  threshold = 3,
): { reported: boolean; count: number; template: string } {
  const count = events.length
  return { reported: count >= threshold, count, template: 'capture.abuse.reported' }
}

/** A block entry can be removed by the person at any time (rule 5). */
export function unblock(sender: string, block: string[]): { block: string[]; removed: boolean } {
  const next = block.filter((item) => item !== sender)
  return { block: next, removed: next.length !== block.length }
}
