/**
 * The delivery sender for webhook endpoints and automation rules (lane L7).
 *
 * Two guards, and neither replaces the other: the delivery layer re-checks the endpoint URL with
 * the host policy before every send, which is a cheap string refusal, and the send itself goes
 * through the address-pinned POST transport, so a socket opens only to an address that was
 * resolved and checked. A hostname that answers with a private address is refused here, which the
 * string check cannot see.
 *
 * No fallback: a refusal fails the send. There is no path from this sender to the global fetch.
 */
import { AddressRefusedError, createPinnedNodePost } from '@learning-hub/core/node/pinned-fetch'
import type { PinnedFetchOptions } from '@learning-hub/core/node/pinned-fetch'
import type { Sender } from '@learning-hub/db/webhook-delivery'

/** Build a sender over the pinned POST transport. Options exist for tests (injected resolver). */
export function createFetchSender(opts: PinnedFetchOptions = {}): Sender {
  const post = createPinnedNodePost(opts)
  return async ({ url, headers, body, timeoutMs }) => {
    const started = Date.now()
    try {
      const res = await post(url, {
        method: 'POST',
        headers,
        body,
        redirect: 'manual',
        signal: AbortSignal.timeout(timeoutMs),
      })
      return { status: res.status, durationMs: Date.now() - started }
    } catch (err) {
      if (err instanceof AddressRefusedError) {
        return { error: 'blocked', durationMs: Date.now() - started }
      }
      const timedOut = err instanceof Error && err.name === 'TimeoutError'
      return { error: timedOut ? 'timeout' : 'network error', durationMs: Date.now() - started }
    }
  }
}

/** Real network sender: POST the body, never follow a redirect, abort after the timeout. */
export const fetchSender: Sender = createFetchSender()
