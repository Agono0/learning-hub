/**
 * Registry for the Node-only address-pinned POST transport that deliveries use (webhook and
 * site-event sends). Handler code imports this module and never `node:*`: the transport itself is
 * registered at boot from `src/instrumentation.ts`, the same way the pinned fetch is.
 *
 * Held on globalThis for the same reason as the pinned fetch: Next compiles the instrumentation
 * hook and each route into separate bundles, so a module-level slot set by the hook would never be
 * seen by the handlers.
 *
 * This is the second of two registries on globalThis for that one reason. The first is the pinned
 * fetch, `setPinnedFetch` in `./bounded-fetch.ts`, used by bounded URL reads. Both are registered
 * together in `src/instrumentation.ts`, which is the one place that shows the whole set.
 *
 * It fails closed. With nothing registered, `getPinnedSender()` returns null and the caller
 * refuses the delivery; there is no fallback to the global fetch, because the host policy's string
 * check cannot see what a hostname resolves to.
 *
 * `pinnedWebhookSender` is the delivery `Sender` built on that registry, and it is the one copy: the
 * site events, the webhook management events, the access-changed event, the inbound webhook route,
 * its test button and the automation runtime all deliver through it. It fails closed the same way,
 * answering `blocked` when boot registered no transport.
 */
import type { Sender } from '@learning-hub/db/webhook-delivery'

export type PinnedSender = (url: string, init?: RequestInit) => Promise<Response>

const KEY = Symbol.for('learning-hub.pinned-sender')

/** Register the pinned POST transport, or clear it with null. */
export function setPinnedSender(fn: PinnedSender | null): void {
  const slot = globalThis as Record<symbol, unknown>
  if (fn) slot[KEY] = fn
  else delete slot[KEY]
}

/** The registered transport, or null when boot never registered one. */
export function getPinnedSender(): PinnedSender | null {
  return ((globalThis as Record<symbol, unknown>)[KEY] as PinnedSender | undefined) ?? null
}

/**
 * Deliver one stored webhook or automation payload through the registered pinned transport.
 *
 * The delivery layer re-checks the endpoint URL with the host policy before every send, which is a
 * cheap string refusal; this send is what makes the socket open only to an address that was
 * resolved and checked, which the string check cannot see. The delivery timeout is the abort.
 */
export const pinnedWebhookSender: Sender = async (req) => {
  const started = Date.now()
  const send = getPinnedSender()
  if (!send) return { error: 'blocked', durationMs: Date.now() - started }
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), req.timeoutMs)
  try {
    const res = await send(req.url, {
      method: 'POST',
      headers: req.headers,
      body: req.body,
      redirect: 'manual',
      signal: controller.signal,
    })
    return { status: res.status, durationMs: Date.now() - started }
  } catch (error) {
    const name = error instanceof Error ? error.name : 'network'
    return {
      error: name === 'AddressRefusedError' ? 'blocked' : name,
      durationMs: Date.now() - started,
    }
  } finally {
    clearTimeout(timer)
  }
}
