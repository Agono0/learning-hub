/**
 * Lock sync orchestration for the service worker, with every side effect injected so the real
 * decision flow is testable without chrome globals.
 *
 * Both network paths are authenticated the same way (LOK-904): a fresh nonce goes out with the
 * request and only a reply whose HMAC proof verifies under the pairing token is read at all.
 * A reply without a usable proof — an app from before reply signing, or a process squatting on
 * the port — never touches the rules or the cache: it is treated exactly like a failed fetch,
 * so the cached-lock decision runs. A bridge that answers without proving itself is an explicit
 * state the popup can surface (`loopback-unverified`), never a silent unlock.
 *
 * Order: native loopback bridge, then the web fallback, then the cached lock.
 */
import { MAX_LOCK_HORIZON_MS, isValidNonce, verifyLockProof } from '@learning-hub/core/focus-lock'
import { DEFAULT_APP_ORIGIN, appOriginOf, type ExtensionState, type StoredLock } from './state'

/** The fallback endpoint at the default app origin. */
export const FALLBACK_URL = `${DEFAULT_APP_ORIGIN}/api/focus/max`

/** The fallback endpoint at the app origin the user configured (or the default). */
export function fallbackUrl(state: ExtensionState): string {
  return `${appOriginOf(state)}/api/focus/max`
}
export const MAX_RESPONSE_BYTES = 64 * 1024
export const FETCH_TIMEOUT_MS = 5_000

export interface SyncDeps {
  getState: () => Promise<ExtensionState>
  saveLock: (lock: StoredLock) => Promise<void>
  applyRules: (domains: string[]) => Promise<void>
  clearRules: () => Promise<void>
  fetchImpl: typeof fetch
  now: () => number
  randomBytes: (n: number) => Uint8Array
  /** The extension's own id, sent with the loopback heartbeat as before. */
  extensionId: string
}

/** What the network-facing helpers need; a superset (SyncDeps) satisfies it. */
export type NetDeps = Pick<SyncDeps, 'fetchImpl' | 'now' | 'randomBytes' | 'extensionId'>

function b64url(bytes: Uint8Array): string {
  let s = ''
  for (const b of bytes) s += String.fromCharCode(b)
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

/** Read at most `max` bytes of a response body, then parse JSON. Null when oversize or invalid. */
export async function readBoundedJson(
  res: Response,
  max = MAX_RESPONSE_BYTES,
  signal?: AbortSignal,
): Promise<unknown> {
  const declared = Number(res.headers.get('content-length'))
  if (Number.isFinite(declared) && declared > max) return null
  if (!res.body) return null
  const reader = res.body.getReader()
  const chunks: Uint8Array[] = []
  let total = 0
  // A stalled body must not outlive the request timeout: abort cancels the reader.
  const onAbort = () => void reader.cancel().catch(() => {})
  signal?.addEventListener('abort', onAbort, { once: true })
  for (;;) {
    let chunk: ReadableStreamReadResult<Uint8Array>
    try {
      chunk = await reader.read()
    } catch {
      return null
    } finally {
      if (signal?.aborted) return null
    }
    const { done, value } = chunk
    if (done) break
    total += value.byteLength
    if (total > max) {
      await reader.cancel().catch(() => {})
      return null
    }
    chunks.push(value)
  }
  signal?.removeEventListener('abort', onAbort)
  const all = new Uint8Array(total)
  let off = 0
  for (const c of chunks) {
    all.set(c, off)
    off += c.byteLength
  }
  try {
    return JSON.parse(new TextDecoder().decode(all))
  } catch {
    return null
  }
}

/** Fetch and bounded-parse under one timeout that covers headers and body. */
async function fetchJson(
  deps: NetDeps,
  url: string,
  init: RequestInit,
): Promise<{ ok: boolean; json: unknown } | null> {
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS)
  try {
    const res = await deps.fetchImpl(url, { ...init, signal: ctrl.signal })
    if (!res.ok) return { ok: false, json: null }
    return { ok: true, json: await readBoundedJson(res, MAX_RESPONSE_BYTES, ctrl.signal) }
  } catch {
    return null
  } finally {
    clearTimeout(t)
  }
}

/**
 * What the native loopback bridge told us, before anything is applied.
 * - `verified`: a reply whose `proof` verified against a fresh nonce under the pairing token.
 * - `unverified`: the bridge answered but could not prove it is Learning HUB — an app from
 *   before reply signing, or another process on the port. Its reply is ignored for state, but
 *   the state is explicit so the user can hear about it.
 * - `unreachable`: no answer, a refusal (a wrong token gets a 401), or an unreadable body.
 */
export type LoopbackRead =
  { kind: 'verified'; lock: StoredLock } | { kind: 'unverified' } | { kind: 'unreachable' }

/**
 * Native loopback bridge. The request carries a fresh nonce; only a reply whose HMAC proof
 * verifies under the pairing token is read at all (LOK-904). The heartbeat is sent only to a
 * bridge that proved itself.
 */
export async function readLoopback(deps: NetDeps, state: ExtensionState): Promise<LoopbackRead> {
  if (!state.pairingToken) return { kind: 'unreachable' }
  const nonce = b64url(deps.randomBytes(16))
  if (!isValidNonce(nonce)) return { kind: 'unreachable' }
  const base = `http://127.0.0.1:${state.loopbackPort}`
  const r = await fetchJson(deps, `${base}/v1/lock?nonce=${nonce}`, {
    headers: { Authorization: `Bearer ${state.pairingToken}` },
  })
  const json = r?.ok ? (r.json as Record<string, unknown> | null) : null
  if (!json || typeof json !== 'object') return { kind: 'unreachable' }
  // Only the signed proof is read. Any unsigned field of the response is ignored.
  const verified = await verifyLockProof(state.pairingToken, nonce, json.proof, deps.now())
  if (!verified.ok) return { kind: 'unverified' }
  // Periodic heartbeat, fire and forget.
  void fetchJson(deps, `${base}/v1/heartbeat`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${state.pairingToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ extensionId: deps.extensionId }),
  })
  return { kind: 'verified', lock: { ...verified.lock, source: 'loopback-verified' } }
}

/** Web fallback. Accepted only when a fresh-nonce HMAC proof verifies; otherwise null. */
export async function fromVerifiedFallback(
  deps: NetDeps,
  state: ExtensionState,
): Promise<StoredLock | null> {
  // No pairing token stored: nothing to verify against, so the fallback is unavailable.
  if (!state.pairingToken) return null
  const nonce = b64url(deps.randomBytes(16))
  if (!isValidNonce(nonce)) return null
  const r = await fetchJson(deps, `${fallbackUrl(state)}?nonce=${nonce}`, {
    headers: { Accept: 'application/json' },
  })
  const json = r?.ok ? (r.json as Record<string, unknown> | null) : null
  if (!json || typeof json !== 'object') return null
  // Only the signed proof is read. Any unsigned field of the response is ignored.
  const verified = await verifyLockProof(state.pairingToken, nonce, json.proof, deps.now())
  if (!verified.ok) return null
  return { ...verified.lock, source: 'fallback-verified' }
}

/** When a cached lock stops being honored (ms), or null if it never was active. */
export function cachedLockUntil(lock: StoredLock, nowMs: number): number | null {
  if (!lock.active || !lock.endsAt) return null
  const end = Date.parse(lock.endsAt)
  if (!Number.isFinite(end)) return null
  if (lock.source === 'legacy') {
    // Written before provenance existed, so possibly from an unsigned response. Honored no longer
    // than its own end and no longer than one product lock ceiling from first sight by this
    // version. Never refreshed: it can shorten, never extend.
    // A first-seen time in the future (clock moved back, hand-edited storage) is clamped to now,
    // so the window can never reach further than now + 4h.
    const parsed = lock.migratedAt ? Date.parse(lock.migratedAt) : NaN
    const from = Number.isFinite(parsed) ? Math.min(parsed, nowMs) : nowMs
    return Math.min(end, from + MAX_LOCK_HORIZON_MS)
  }
  return end
}

/** One sync pass. Returns what it did, for tests and logging. */
export async function runSync(
  deps: SyncDeps,
  isLatest: () => boolean = () => true,
): Promise<'loopback-verified' | 'fallback-verified' | 'cache' | 'none'> {
  const state = await deps.getState()
  const now = deps.now()

  // An unverified or unreachable bridge is the same to the lock: fall through, never apply it.
  const bridge = await readLoopback(deps, state)
  let fetched: StoredLock | null = bridge.kind === 'verified' ? bridge.lock : null
  if (!fetched) fetched = await fromVerifiedFallback(deps, state)
  // A newer pass started while this one awaited the network: drop this result, never apply it.
  if (!isLatest()) return 'none'

  if (fetched) {
    await deps.saveLock(fetched)
    const until = fetched.active && fetched.endsAt ? Date.parse(fetched.endsAt) : NaN
    if (fetched.active && Number.isFinite(until) && until > now)
      await deps.applyRules(fetched.domains)
    else await deps.clearRules()
    return fetched.source === 'loopback-verified' ? 'loopback-verified' : 'fallback-verified'
  }

  const cached = state.lastKnownLock
  if (cached) {
    let lock = cached
    if (
      lock.source === 'legacy' &&
      lock.active &&
      !(lock.migratedAt && Date.parse(lock.migratedAt) <= now)
    ) {
      // First sight of a legacy entry (or a first-seen time in the future): start its window now and persist, so it never slides.
      lock = { ...lock, migratedAt: new Date(now).toISOString() }
      await deps.saveLock(lock)
    }
    const until = cachedLockUntil(lock, now)
    if (until !== null && until > now) await deps.applyRules(lock.domains)
    else await deps.clearRules()
    return 'cache'
  }
  await deps.clearRules()
  return 'none'
}

/**
 * A real connection test for the popup: does the native bridge prove itself with this token,
 * or does the web app answer with a proof that verifies? `loopback-unverified` means the bridge
 * answered but could not prove it is Learning HUB — an app from before reply signing, or
 * something else on the port; it is surfaced even when the web fallback connects, because the
 * user should know the bridge cannot be trusted until then. Null means neither answered. This
 * reads the lock but never applies or stores it.
 */
export async function checkConnection(
  deps: NetDeps,
  state: ExtensionState,
): Promise<'loopback-verified' | 'fallback-verified' | 'loopback-unverified' | null> {
  if (!state.pairingToken) return null
  const bridge = await readLoopback(deps, state)
  if (bridge.kind === 'verified') return 'loopback-verified'
  const web = await fromVerifiedFallback(deps, state)
  if (bridge.kind === 'unverified') return 'loopback-unverified'
  return web ? 'fallback-verified' : null
}
