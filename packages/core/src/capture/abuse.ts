/**
 * Abuse limits and spam protection (spec 17.06, CAP-009).
 *
 * Mail from a blocked sender is rejected at the server with a bounce and never stored. A share path
 * from an unauthenticated extension gets a 401 with no detail. A burst over the capture limit returns
 * a retry time. Repeated abuse is reported in the account security view, and a block entry can be
 * removed by the person at any time.
 */

export type AbuseDecision =
  | { kind: 'accept' }
  | { kind: 'bounce'; stored: false }
  | { kind: 'unauthorized'; status: 401; detail: null }
  | { kind: 'retry'; retryAfterMs: number }

/** A blocked sender is bounced at the server and nothing is stored (rule 1). */
export function blockedSender(sender: string, block: string[]): AbuseDecision {
  return block.includes(sender) ? { kind: 'bounce', stored: false } : { kind: 'accept' }
}

/** An unauthenticated share path gets a 401 with no detail (rule 2). */
export function shareAuth(authenticated: boolean): AbuseDecision {
  return authenticated ? { kind: 'accept' } : { kind: 'unauthorized', status: 401, detail: null }
}

/** A burst over the limit returns a retry time rather than a failure (rule 3). */
export function burst(
  countInMinute: number,
  limitPerMinute: number,
  retryAfterMs = 60_000,
): AbuseDecision {
  return countInMinute >= limitPerMinute ? { kind: 'retry', retryAfterMs } : { kind: 'accept' }
}

/** Repeated abuse is reported in the account security view (rule 4). */
export function reportAbuse(
  events: { at: number; kind: 'blocked-sender' | 'unauthorized' | 'burst' }[],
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
