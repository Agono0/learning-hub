/**
 * Loopback bridge rules (spec 16.03 DSK-011).
 *
 * The bridge listens on 127.0.0.1 only, on an ephemeral port, and refuses a
 * peer that is not loopback. Every request carries a per-session token that
 * rotates when the app starts. The allowed routes are a fixed list and an
 * unknown route answers 404 with no detail about what exists. The bridge
 * stops when the app quits and after 30 minutes idle. A callback URL is
 * accepted once and never reused. The bridge is off by default and is enabled
 * by the feature that needs it.
 *
 * Pure: the caller owns the socket and the clock.
 */

export const IDLE_STOP_MS = 30 * 60 * 1000

/** The fixed route list. Nothing outside it is served. */
export const BRIDGE_ROUTES = [
  { method: 'GET', path: '/health' },
  { method: 'POST', path: '/capture' },
  { method: 'POST', path: '/clip' },
  { method: 'GET', path: '/page' },
  { method: 'POST', path: '/auth/callback' },
] as const

export type BridgeRoute = (typeof BRIDGE_ROUTES)[number]

export interface BridgeState {
  enabled: boolean
  port: number | null
  token: string | null
  startedAt: number | null
  lastRequestAt: number | null
  usedCallbacks: readonly string[]
}

export const OFF: BridgeState = {
  enabled: false,
  port: null,
  token: null,
  startedAt: null,
  lastRequestAt: null,
  usedCallbacks: [],
}

/** Loopback only, in every shape a peer address takes. */
export function isLoopbackPeer(remote: string): boolean {
  const a = remote.trim().toLowerCase()
  return a === '127.0.0.1' || a === '::1' || a === '::ffff:127.0.0.1'
}

/** Enabling picks an ephemeral port and mints a token for this session. */
export function enable(input: { nowMs: number; token: string; port: number }): BridgeState {
  return {
    enabled: true,
    port: input.port,
    token: input.token,
    startedAt: input.nowMs,
    lastRequestAt: null,
    usedCallbacks: [],
  }
}

/** Disabling drops the token and the port, so nothing can be replayed. */
export function disable(): BridgeState {
  return OFF
}

/** A new app start rotates the token and forgets the used callbacks. */
export function rotateToken(state: BridgeState, token: string, nowMs: number): BridgeState {
  return { ...state, token, startedAt: nowMs, lastRequestAt: null, usedCallbacks: [] }
}

/** The bridge stops on quit and after 30 minutes with no request. */
export function shouldStop(state: BridgeState, nowMs: number, quitting: boolean): boolean {
  if (!state.enabled) return false
  if (quitting) return true
  const since = state.lastRequestAt ?? state.startedAt
  return since !== null && nowMs - since >= IDLE_STOP_MS
}

export type RouteAnswer =
  | { status: 200; route: BridgeRoute }
  | { status: 401; reason: 'bad-token' | 'not-loopback' }
  | { status: 404; reason: 'unknown-route' }
  | { status: 409; reason: 'callback-used' }

/** A request is answered only for a loopback peer with this session's token on a listed route. */
export function answer(input: {
  state: BridgeState
  method: string
  path: string
  peer: string
  token: string
  callbackId?: string
}): RouteAnswer {
  if (!input.state.enabled) return { status: 404, reason: 'unknown-route' }
  if (!isLoopbackPeer(input.peer)) return { status: 401, reason: 'not-loopback' }
  if (input.state.token === null || input.token !== input.state.token)
    return { status: 401, reason: 'bad-token' }
  const route = BRIDGE_ROUTES.find(
    (r) => r.method === input.method.toUpperCase() && r.path === input.path,
  )
  if (!route) return { status: 404, reason: 'unknown-route' }
  if (route.path === '/auth/callback') {
    const id = input.callbackId ?? ''
    if (id === '' || input.state.usedCallbacks.includes(id))
      return { status: 409, reason: 'callback-used' }
  }
  return { status: 200, route }
}

/** Records the request time and marks a callback id as used, so a second use is refused. */
export function record(
  state: BridgeState,
  input: { nowMs: number; callbackId?: string },
): BridgeState {
  const used = input.callbackId ? [...state.usedCallbacks, input.callbackId] : state.usedCallbacks
  return { ...state, lastRequestAt: input.nowMs, usedCallbacks: used }
}
