/**
 * Webhook delivery policy: what a failed or redirected POST may say (spec PLAT-1774).
 *
 * The implementation of record is `apps/server/src/webhooks.ts`. Its delivery
 * rules are mostly about not leaking: a webhook URL is a secret, because
 * anyone holding it can post into the subscriber's endpoint, so neither an
 * error message nor a log line may echo it back. Redirects are not followed,
 * because following one would post the payload to a host the operator never
 * configured.
 *
 * What is here is the redaction and the redirect classification, over plain
 * values, so both can be tested without a network.
 */

/** Delivery timeout the implementation applies to every POST. */
export const DELIVERY_TIMEOUT_MS = 3000

/** What a redacted fragment is replaced with. */
export const REDACTED = '[redacted]'

/** Status codes that make a delivery a redirect rather than a delivery. */
export function isRedirectStatus(status: number): boolean {
  return status >= 300 && status < 400
}

/**
 * Every part of a webhook URL that could be a secret: the whole URL, the
 * userinfo, the path, its segments, the query, its parameters and the fragment.
 * Fragments shorter than three characters are dropped, because replacing a
 * two-character string would mangle unrelated words.
 */
export function secretFragments(url: string): string[] {
  const out = [url]
  try {
    const u = new URL(url)
    out.push(u.href, u.username, u.password, u.search, u.hash)
    for (const seg of u.pathname.split('/')) out.push(seg)
    for (const [k, v] of u.searchParams) out.push(k, v)
    try {
      out.push(decodeURIComponent(u.pathname))
    } catch {
      // a path that cannot be decoded keeps only its raw form
    }
  } catch {
    // an unparseable URL keeps the raw string only
  }
  return out.filter((part) => part.length >= 3)
}

/**
 * An error message with every secret fragment removed.
 *
 * The name and the cleaned message are kept; the cause chain and the stack are
 * not, because they tend to repeat the URL. A non-Error throw is described as
 * such rather than stringified, since `String(anything)` can carry the payload.
 */
export function describeFailure(err: unknown, url: string): string {
  const raw = err instanceof Error ? `${err.name}: ${err.message}` : 'non-error thrown'
  let out = raw
  const fragments = secretFragments(url).sort((a, b) => b.length - a.length)
  for (const part of fragments) out = out.split(part).join(REDACTED)
  return out
}

/**
 * The host a redirect points at, for the log line: never the full URL, its
 * path, its query or its userinfo. `none` when there is no Location header,
 * `unparseable` when it cannot be resolved against the request URL.
 */
export function redirectHost(location: string | null | undefined, from: string): string {
  if (!location) return 'none'
  try {
    return new URL(location, from).host || 'unknown'
  } catch {
    return 'unparseable'
  }
}
