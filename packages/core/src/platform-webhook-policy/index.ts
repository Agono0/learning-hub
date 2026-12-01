/**
 * @file index.ts
 * @description Outbound webhook delivery policy rules (spec 25, PLAT-1028).
 *
 * Pure, no I/O. The env spec maps event names to URLs (rule 1); delivery is best-effort with a 3 s
 * timeout and never fatal (rule 2); a 3xx is logged as non-delivery with the Location host only, so
 * operators configure the final URL and no redirected credentials reach the log (rule 3); a malformed
 * entry is reported rather than silently dropped (rule 4); a failed POST emits no events (rule 5).
 */

/** Per-POST delivery timeout (rule 2). */
export const WEBHOOK_TIMEOUT_MS = 3000

/** The origin of a target URL, or a fixed placeholder when it does not parse (rule 3). */
export function originOf(url: string): string {
  try {
    const parsed = new URL(url)
    return parsed.host ? `${parsed.protocol}//${parsed.host}` : 'invalid-url'
  } catch {
    return 'invalid-url'
  }
}

/** A 3xx is a redirect, which is never followed and never counted as delivery (rule 3). */
export function isRedirect(status: number): boolean {
  return status >= 300 && status < 400
}

/** A URL that parses and is http(s) is deliverable; anything else is reported, not dropped silently. */
export function isDeliverableUrl(url: string): boolean {
  try {
    const parsed = new URL(url)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

/** A failed POST never feeds back into the event bus (rule 5). */
export function emitsOnFailure(): false {
  return false
}

/** The engine never waits on a webhook (rule 2). */
export function blocksCaller(): false {
  return false
}
