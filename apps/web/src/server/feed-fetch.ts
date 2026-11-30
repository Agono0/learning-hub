/**
 * Fetch one calendar feed safely (CAL-006). Every hop, including redirects, is
 * checked again by the core address rules (https only, no private hosts, no
 * credentials), the body is read in pieces and cut at the core size limit, and
 * the whole request has a deadline. Errors are short codes, never the address.
 *
 * Known limit: the check is on the host name, so a name that resolves to a
 * private address is not caught here. Put the server behind an egress filter
 * if that matters for a deployment.
 */
import { MAX_FEED_BYTES, checkFeedUrl } from '@learning-hub/core'

export const FEED_FETCH_TIMEOUT_MS = 15_000
export const FEED_MAX_REDIRECTS = 3

export type FeedFetchResult =
  { ok: true; text: string; bytes: number } | { ok: false; error: string }

export async function fetchFeedText(
  rawUrl: string,
  fetchImpl: typeof fetch = fetch,
): Promise<FeedFetchResult> {
  let target = rawUrl
  const signal = AbortSignal.timeout(FEED_FETCH_TIMEOUT_MS)
  try {
    for (let hop = 0; hop <= FEED_MAX_REDIRECTS; hop++) {
      const check = checkFeedUrl(target)
      if (!check.ok) return { ok: false, error: check.problem }
      const res = await fetchImpl(check.url, {
        redirect: 'manual',
        signal,
        headers: { accept: 'text/calendar, text/plain;q=0.8, */*;q=0.1' },
      })
      if (res.status >= 300 && res.status < 400) {
        const loc = res.headers.get('location')
        if (!loc) return { ok: false, error: 'bad-redirect' }
        target = new URL(loc, check.url).toString()
        continue
      }
      if (!res.ok) return { ok: false, error: `http-${res.status}` }
      return await readCapped(res)
    }
    return { ok: false, error: 'too-many-redirects' }
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error && e.name === 'TimeoutError' ? 'timeout' : 'network',
    }
  }
}

async function readCapped(res: Response): Promise<FeedFetchResult> {
  const reader = res.body?.getReader()
  if (!reader) {
    const text = await res.text()
    return { ok: true, text: text.slice(0, MAX_FEED_BYTES), bytes: text.length }
  }
  const chunks: Uint8Array[] = []
  let bytes = 0
  while (bytes <= MAX_FEED_BYTES) {
    const { done, value } = await reader.read()
    if (done) break
    chunks.push(value)
    bytes += value.byteLength
  }
  void reader.cancel().catch(() => undefined)
  const all = new Uint8Array(Math.min(bytes, MAX_FEED_BYTES))
  let at = 0
  for (const c of chunks) {
    const take = Math.min(c.byteLength, all.byteLength - at)
    if (take <= 0) break
    all.set(c.subarray(0, take), at)
    at += take
  }
  return { ok: true, text: new TextDecoder().decode(all), bytes }
}
