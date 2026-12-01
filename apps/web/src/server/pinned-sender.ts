/**
 * Registry for the Node-only address-pinned POST transport that deliveries use (webhook and
 * site-event sends). Handler code imports this module and never `node:*`: the transport itself is
 * registered at boot from `src/instrumentation.ts`, the same way the pinned fetch is.
 *
 * Held on globalThis for the same reason as the pinned fetch: Next compiles the instrumentation
 * hook and each route into separate bundles, so a module-level slot set by the hook would never be
 * seen by the handlers.
 *
 * It fails closed. With nothing registered, `getPinnedSender()` returns null and the caller
 * refuses the delivery; there is no fallback to the global fetch, because the host policy's string
 * check cannot see what a hostname resolves to.
 */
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
