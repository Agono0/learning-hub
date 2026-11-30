/**
 * @learning-hub/ai-adapters — the single network seam for every provider.
 *
 * All outbound AI traffic goes through {@link networkFetch}. On Node it is the
 * global fetch. Runtimes where the global fetch is unsuitable (the Tauri hub
 * worker: webview CORS would block provider APIs) install their own with
 * {@link setNetworkFetch} before the first AI call — providers pick it up
 * lazily, so registration order does not matter.
 */
let impl: typeof fetch | null = null
/**
 * Blocked-category guard (PRM-057 rule 3). The app installs it from the privacy settings, and
 * every provider call passes through it, so a blocked category stops at the network layer and
 * not only in the screen that offers it.
 */
let guard: ((url: string) => boolean) | null = null

/** Thrown when a call is refused because its category is off in settings. */
export class NetworkBlockedError extends Error {
  readonly code = 'blocked_by_settings'
  constructor(url: string) {
    super(`Network call blocked by settings: ${url}`)
    this.name = 'NetworkBlockedError'
  }
}

/** Install the guard (null removes it). Return true to refuse the URL. */
export function setNetworkGuard(fn: ((url: string) => boolean) | null): void {
  guard = fn
}

/** Whether the guard would refuse this URL right now. */
export function isNetworkBlocked(input: RequestInfo | URL): boolean {
  if (!guard) return false
  const url =
    typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
  return guard(url)
}

/** Replace the fetch used by every AI provider (null restores the global fetch). */
export function setNetworkFetch(fn: typeof fetch | null): void {
  impl = fn
}

/** fetch-compatible function that always delegates to the current implementation. */
export const networkFetch: typeof fetch = (input, init) => {
  if (isNetworkBlocked(input)) {
    const url =
      typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
    return Promise.reject(new NetworkBlockedError(url))
  }
  return (impl ?? globalThis.fetch)(input, init)
}
