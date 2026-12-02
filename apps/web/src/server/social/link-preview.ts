/**
 * The server's preview fetcher for a link in a group message (spec 21 SOC-1707).
 *
 * The request the rules build is followed exactly: the headers are the rules' own (no cookies, no
 * referrer, no account), redirects are not followed by fetch but reported back so the rules can check
 * each hop's host, and the body is capped before it is parsed. A fetch that takes longer than a few
 * seconds is abandoned rather than left holding the request open.
 */
import type { PreviewFetcher } from '@learning-hub/core/groups'

/** Enough for a page's head; a preview never needs the rest and the rules only read meta tags. */
const MAX_BODY_BYTES = 200_000
const TIMEOUT_MS = 4000

export const serverPreviewFetcher: PreviewFetcher = async (request) => {
  try {
    const response = await fetch(request.url, {
      method: 'GET',
      headers: request.headers,
      redirect: request.redirect,
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    const location = response.headers.get('location')
    if (response.status < 200 || response.status >= 300) {
      return { status: response.status, location }
    }
    const text = await response.text()
    return { status: response.status, location, body: text.slice(0, MAX_BODY_BYTES) }
  } catch {
    // A host that does not answer is a link with no preview, not a failed message.
    return { status: 0 }
  }
}
