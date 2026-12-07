/**
 * Fetch one calendar feed safely (CAL-006).
 *
 * This is a thin wrapper over `boundedFetchText`, so a feed gets the same
 * outbound rules as calendar import and article ingest:
 * - On a Node server the request goes through the connect-time pinned fetch
 *   (registered in `instrumentation.ts`): the host name is resolved by our own
 *   lookup, EVERY answer must be public, and the socket is opened to that exact
 *   validated address. A public name that resolves (or later rebinds) to a
 *   private address is refused, mixed public and private answers are refused,
 *   and there is no fallback to the global fetch. If the pin was never
 *   registered the request fails closed.
 * - Every redirect hop is re-checked by hand (max 3) and goes through the same
 *   pinned lookup.
 * - The body is capped by bytes while streaming and the whole request has a
 *   deadline.
 * - Where only the native HTTP bridge exists (Tauri worker) the bridge cannot check the address
 *   a socket connects to, so refresh fails with `unavailable` instead of running with name
 *   checks alone. Feeds can still be added, listed and removed there; refreshing them is not.
 * Errors are short codes, never the address.
 */
import { MAX_FEED_BYTES, checkFeedUrl } from '@learning-hub/core/time-prefs/feeds'
import { BoundedFetchError, boundedFetchText } from '@/server/bounded-fetch'

export const FEED_FETCH_TIMEOUT_MS = 15_000
export const FEED_MAX_REDIRECTS = 3

export type FeedFetchResult =
  { ok: true; text: string; bytes: number } | { ok: false; error: string }

const CODE: Record<BoundedFetchError['code'], string> = {
  blocked: 'private-host',
  'too-large': 'too-large',
  'too-many-redirects': 'too-many-redirects',
  timeout: 'timeout',
  network: 'network',
  unavailable: 'unavailable',
}

/** `fetchFn` is for tests; production leaves it unset so the pinned transport is used. */
export async function fetchFeedText(
  rawUrl: string,
  fetchFn?: (url: string, init?: RequestInit) => Promise<Response>,
): Promise<FeedFetchResult> {
  const check = checkFeedUrl(rawUrl)
  if (!check.ok) return { ok: false, error: check.problem }
  try {
    const res = await boundedFetchText(check.url, {
      maxBytes: MAX_FEED_BYTES,
      timeoutMs: FEED_FETCH_TIMEOUT_MS,
      maxRedirects: FEED_MAX_REDIRECTS,
      // Arbitrary hosts: never through a transport that cannot check the connected address.
      requirePinned: true,
      headers: { accept: 'text/calendar, text/plain;q=0.8, */*;q=0.1' },
      ...(fetchFn ? { fetchFn } : {}),
    })
    if (!res.ok) return { ok: false, error: `http-${res.status}` }
    return { ok: true, text: res.text, bytes: res.bytes }
  } catch (e) {
    if (e instanceof BoundedFetchError) return { ok: false, error: CODE[e.code] }
    return { ok: false, error: 'network' }
  }
}
