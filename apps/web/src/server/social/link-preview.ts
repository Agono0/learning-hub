/**
 * The server's preview fetcher for a link in a group message (spec 21 SOC-1707).
 *
 * This is the one place on the branch that opens a socket to an address a user typed, so the guard is
 * here and it is on addresses rather than on strings:
 *
 * - `resolveHostAddresses` resolves the name before the request, and the rules refuse the host when any
 *   answer is loopback, private, link-local, unspecified, multicast or the cloud metadata address. A
 *   string check alone cannot see that `something.example` points at 127.0.0.1 or 169.254.169.254.
 * - the resolution happens per hop, inside the rules, because a redirect to a name that answers privately
 *   is the same attack one step later.
 * - the request itself carries no cookies, no referrer, no credentials, and does not follow redirects:
 *   fetch reports the Location and the rules decide whether the next hop is allowed.
 * - the timeout covers the whole exchange, and the body is capped by bytes actually read, not by
 *   content-length, because a chunked response has no length to trust.
 *
 * One limit is stated rather than fixed: the name is resolved, then fetch resolves it again to connect,
 * so a host that changes its answer between the two calls could still reach a private address. Closing
 * that needs a connect-time check on the socket, which this runtime does not expose; the window is
 * narrow, the answer is refused on the next hop, and it is recorded here rather than left implicit.
 */
import { lookup } from 'node:dns/promises'
import type { PreviewFetcher, PreviewHostResolver } from '@learning-hub/core/groups'

/** Enough for a page's head; a preview never needs the rest and the rules only read meta tags. */
const MAX_BODY_BYTES = 200_000
const TIMEOUT_MS = 4000

/** Resolves a host to every address it answers with, so the rules can refuse a non-public answer. */
export const resolveHostAddresses: PreviewHostResolver = async (hostname) => {
  const answers = await lookup(hostname, { all: true, verbatim: true })
  return answers.map((answer) => answer.address)
}

async function readCapped(response: Response): Promise<string> {
  const body = response.body
  if (!body) return ''
  const reader = body.getReader()
  const decoder = new TextDecoder()
  let text = ''
  let bytes = 0
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      if (!value) continue
      bytes += value.byteLength
      if (bytes > MAX_BODY_BYTES) {
        const room = MAX_BODY_BYTES - (bytes - value.byteLength)
        text += decoder.decode(value.subarray(0, Math.max(0, room)), { stream: true })
        await reader.cancel()
        break
      }
      text += decoder.decode(value, { stream: true })
    }
    text += decoder.decode()
  } finally {
    reader.releaseLock()
  }
  return text
}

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
    return { status: response.status, location, body: await readCapped(response) }
  } catch {
    // A host that does not answer is a link with no preview, not a failed message.
    return { status: 0 }
  }
}

/** The options the rules need: the fetcher above, and the resolver that makes the guard real. */
export const previewOptions = { resolveHost: resolveHostAddresses }
