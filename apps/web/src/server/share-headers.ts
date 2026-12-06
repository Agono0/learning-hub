/**
 * The headers every public share read carries, in one place.
 *
 * A share link is a credential in a URL, so the three rules that follow from that belong together:
 * `no-store` so a browser or an intermediary cannot keep serving the plan after the owner withdrew
 * the link, `noindex, nofollow` so a crawled share URL cannot put someone else's plan in a search
 * result, and `no-referrer` so following a link out of a shared page does not hand the token to the
 * next site. The page share route (`share/[token]`) set all three; the plan share route
 * (`share/plan/view`) set none, which meant a revoked plan link could still come back out of a cache.
 */
export const SHARE_HEADERS: Record<string, string> = {
  'x-robots-tag': 'noindex, nofollow',
  'referrer-policy': 'no-referrer',
  'cache-control': 'no-store',
}

/** The one refusal a share read answers with, whatever is wrong with the token. */
export function shareNotFound(message = 'This link is not available'): Response {
  return Response.json(
    { error: message, code: 'not_found' },
    { status: 404, headers: SHARE_HEADERS },
  )
}
