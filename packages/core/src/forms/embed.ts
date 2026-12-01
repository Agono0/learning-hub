/**
 * Who may frame a published form (EMB-001, spec 14.10).
 *
 * Framing is opt-in per form, and the app itself keeps refusing it: the global
 * headers stay `frame-ancestors 'none'` and only the embed route relaxes them,
 * to exactly the origins the owner named plus the platform's own origin. The
 * decisions live here, away from the route, so the route only sets headers.
 *
 * Two rules shape everything below:
 *
 * - The allow-list is never `*`. "Anyone may embed" is said as `https:` —
 *   every secure origin — because a wildcard would also let a plain-HTTP page
 *   frame the form, and a stranger's answers deserve the floor of transport
 *   security we can guarantee.
 * - A form that collects a file upload cannot be embedded at all, because the
 *   permission prompt inside a cross-origin frame is unreliable across
 *   browsers, and a silently broken upload is an answer the form refuses to
 *   receive (rule 7).
 */

/** The owner's choice: only these origins, or anyone (over HTTPS). */
export type EmbedMode = 'restricted' | 'anyone'

/** Why a form cannot be embedded, as a code; the words belong to the UI. */
export type EmbedRefusal = 'file_upload' | 'empty_list'

export interface EmbedDecision {
  embeddable: boolean
  refusal: EmbedRefusal | null
}

/**
 * One origin the owner typed, normalized. An origin is a scheme and a host and
 * nothing else: no path, no query, no wildcard. HTTPS is required, except for
 * localhost so an owner can test from their own machine.
 */
export function parseEmbedOrigin(raw: string): string | null {
  const value = String(raw ?? '').trim()
  if (value === '' || value === '*') return null
  let url: URL
  try {
    url = new URL(value)
  } catch {
    return null
  }
  if (url.pathname !== '/' || url.search !== '' || url.hash !== '') return null
  const isHttps = url.protocol === 'https:'
  const isLocalHttp =
    url.protocol === 'http:' && (url.hostname === 'localhost' || url.hostname === '127.0.0.1')
  if (!isHttps && !isLocalHttp) return null
  return url.origin
}

/**
 * The owner's list, cleaned: every entry normalized, the invalid ones named so
 * the settings screen can say which lines it refused instead of dropping them
 * silently. Duplicates fold.
 */
export function parseEmbedOrigins(input: readonly string[]): {
  origins: string[]
  invalid: string[]
} {
  const seen = new Set<string>()
  const invalid: string[] = []
  for (const raw of input) {
    const origin = parseEmbedOrigin(raw)
    if (origin === null) {
      if (String(raw ?? '').trim() !== '') invalid.push(String(raw).trim())
    } else seen.add(origin)
  }
  return { origins: [...seen], invalid }
}

/**
 * Whether the form may be framed at all. A file upload refuses first, before
 * the list is even read, because no list fixes an unreliable permission
 * prompt. An empty list in the restricted mode means nobody may embed, and the
 * snippet is not offered (rule 5).
 */
export function embedDecision(input: {
  mode: EmbedMode
  origins: readonly string[]
  hasFileUpload: boolean
}): EmbedDecision {
  if (input.hasFileUpload) return { embeddable: false, refusal: 'file_upload' }
  if (input.mode === 'restricted' && input.origins.length === 0)
    return { embeddable: false, refusal: 'empty_list' }
  return { embeddable: true, refusal: null }
}

/**
 * The `frame-ancestors` value for the embed route: the platform's own origin
 * plus what the owner allowed, never `*` (rule 2). "Anyone" is `https:`, every
 * secure origin. `X-Frame-Options` is not sent on the route at all, because it
 * cannot express a list and would override this policy in older browsers
 * (rule 3).
 */
export function frameAncestors(input: { mode: EmbedMode; origins: readonly string[] }): string {
  if (input.mode === 'anyone') return "'self' https:"
  return ["'self'", ...input.origins].join(' ')
}
