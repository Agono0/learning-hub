import { forgetPairing } from '@learning-hub/core/capture/privacy-at-rest'
/**
 * Persisted extension state — one validated reader shared by the service
 * worker and the popup. `chrome.storage` hands back untyped data (it can be
 * stale from an older version or edited by hand), so nothing is trusted
 * without checking its shape.
 */

/** Native app loopback bridge default port. */
export const DEFAULT_PORT = 47615

/** Where the web app is assumed to run until the user sets an address in the popup. */
export const DEFAULT_APP_ORIGIN = 'http://localhost:3000'

/**
 * A web app origin from user/storage input, or null. https is accepted for any host; plain http
 * only for this machine (localhost, 127.0.0.1, [::1]), since the lock proof and pairing traffic
 * must not cross a network in clear text. Paths, queries and credentials are dropped.
 */
export function normalizeAppOrigin(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const raw = value.trim()
  if (!raw) return null
  let url: URL
  try {
    url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : `https://${raw}`)
  } catch {
    return null
  }
  if (url.username || url.password) return null
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
  if (url.protocol === 'https:' || (url.protocol === 'http:' && local)) return url.origin
  return null
}

/**
 * Where a cached lock came from. `loopback-verified` means a native bridge reply whose
 * nonce-bound HMAC proof verified; `fallback-verified` the same from the web app. `legacy`
 * marks an entry written before replies were verified — including ones older versions labeled
 * `loopback`, which came from an unauthenticated reply — so it is honored only under the
 * legacy window rules and is never relabeled as verified.
 */
export type LockSource = 'loopback-verified' | 'fallback-verified' | 'legacy'

export interface StoredLock {
  active: boolean
  endsAt: string | null
  domains: string[]
  /** Absent in entries written by older versions (read back as `legacy`). */
  source?: LockSource
  /** ISO time a legacy entry was first seen by this version; its honoring window starts here. */
  migratedAt?: string
}

export interface ExtensionState {
  pairingToken?: string
  loopbackPort: number
  /** Web app origin for the fallback and capture; absent means {@link DEFAULT_APP_ORIGIN}. */
  appOrigin?: string
  lastKnownLock: StoredLock | null
}

/** Storage keys this extension owns. */
export const STATE_KEYS = ['pairingToken', 'loopbackPort', 'appOrigin', 'lastKnownLock'] as const

/** A valid TCP port (1-65535) from user/storage input, else the default. */
export function normalizePort(value: unknown): number {
  const n = typeof value === 'string' ? Number(value.trim()) : value
  return typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 65535 ? n : DEFAULT_PORT
}

function parseLock(value: unknown): StoredLock | null {
  if (!value || typeof value !== 'object') return null
  const v = value as Record<string, unknown>
  if (typeof v.active !== 'boolean') return null
  // Entries written before reply signing may say `loopback`; they were not verified, so they
  // read back as `legacy` and are honored only under the legacy window rules.
  const source: LockSource =
    v.source === 'loopback-verified' || v.source === 'fallback-verified' ? v.source : 'legacy'
  return {
    active: v.active,
    endsAt: typeof v.endsAt === 'string' ? v.endsAt : null,
    domains: Array.isArray(v.domains)
      ? v.domains.filter((d): d is string => typeof d === 'string')
      : [],
    source,
    ...(source === 'legacy' &&
    typeof v.migratedAt === 'string' &&
    Number.isFinite(Date.parse(v.migratedAt))
      ? { migratedAt: v.migratedAt }
      : {}),
  }
}

/** Validates raw `chrome.storage.local.get(STATE_KEYS)` output. */
export function parseStoredState(raw: Record<string, unknown>): ExtensionState {
  const token = typeof raw.pairingToken === 'string' ? raw.pairingToken.trim() : ''
  const appOrigin = normalizeAppOrigin(raw.appOrigin)
  return {
    ...(token ? { pairingToken: token } : {}),
    loopbackPort: normalizePort(raw.loopbackPort),
    ...(appOrigin ? { appOrigin } : {}),
    lastKnownLock: parseLock(raw.lastKnownLock),
  }
}

/** True while a stored lock is active and has not yet ended at `now`. */
export function isLockActive(lock: StoredLock | null, now: number): boolean {
  return Boolean(lock?.active && lock.endsAt && new Date(lock.endsAt).getTime() > now)
}

/** The web app origin to talk to: the saved one, else the default. */
export function appOriginOf(state: Pick<ExtensionState, 'appOrigin'>): string {
  return state.appOrigin ?? DEFAULT_APP_ORIGIN
}

/**
 * What "Disconnect" removes: the pairing token and the cached lock it vouched for. The port and the
 * app address stay, they are not secrets and re-pairing needs them. A cleared token stops every sync
 * (`runSync` returns unreachable without one).
 */
export const DISCONNECT_KEYS: readonly string[] = [...forgetPairing().removed, 'lastKnownLock']
