/**
 * @file connectivity.ts
 * @description One connection state for the web shell, derived honestly (spec 16.15 ODN-001 and
 * ODN-002).
 *
 * The shell had no single owner for "are we connected". `OfflineBanner` read `navigator.onLine`
 * directly, so a device on a working network whose API was down showed nothing, and a device that
 * had just lost its link could flash a banner on every blip. The rules that fix this already exist in
 * core: `connectivityFrom` in `@learning-hub/core/platform-network/network` decides the state from
 * three signals, and `applyConnectivity` holds the visible state while the link flaps. This module is
 * the web layer that holds those two together and answers the one question a banner asks: what, if
 * anything, should the reader see right now.
 *
 * It is pure: it takes the signals and the clock, and returns the next state. The effect that reads
 * `navigator.onLine` and probes the API belongs to the component that calls it.
 */
import {
  applyConnectivity,
  connectivityFrom,
  type ConnectivityState,
  type FlapState,
} from '@learning-hub/core/platform-network/network'

export type { ConnectivityState, FlapState }

/** The banner a state calls for, or none. */
export type ConnectionBanner = 'none' | 'offline' | 'server'

export interface ConnectionSignals {
  /** `navigator.onLine !== false`, which is true on a network that cannot reach anything. */
  platformOnline: boolean
  /** Whether a lightweight request to a third party (the probe) answered. */
  probeReachable: boolean
  /** Whether our own API answered. */
  apiReachable: boolean
}

export interface ConnectionInput extends ConnectionSignals {
  /** The state carried from the previous observation. */
  previous: FlapState
  /** Monotonic milliseconds, so a caller can test without a real clock. */
  nowMs: number
}

export interface ConnectionResult {
  /** The state to carry into the next observation. */
  next: FlapState
  /** What the shell should say the connection is right now. */
  visible: ConnectivityState
  /** True when the visible state moved, which is the only time anything should be announced. */
  changed: boolean
  banner: ConnectionBanner
}

/** The state a fresh shell starts in: online, with no transitions recorded. */
export const INITIAL_CONNECTION: FlapState = { stable: 'online', transitions: [] }

/**
 * Reads the signals, holds the state through a flap, and says what the reader should see.
 *
 * Offline needs the platform signal and the probe to agree, because a device that says it is online
 * while nothing answers is a server problem, not a reader who unplugged. The banner follows the
 * visible state, so a flapping link cannot make it blink.
 */
export function observeConnection(input: ConnectionInput): ConnectionResult {
  const observed = connectivityFrom({
    platformOnline: input.platformOnline,
    probeReachable: input.probeReachable,
    apiReachable: input.apiReachable,
  })
  const { state, changed } = applyConnectivity(input.previous, observed, input.nowMs)
  return { next: state, visible: state.stable, changed, banner: bannerFor(state.stable) }
}

/** The banner for a state: offline and server-down read differently, and online shows nothing. */
export function bannerFor(state: ConnectivityState): ConnectionBanner {
  if (state === 'offline') return 'offline'
  if (state === 'server_down') return 'server'
  return 'none'
}

/**
 * True when a queued write should be kept rather than marked failed. A connection that is not
 * online is a reason to wait, not a reason to lose the write (ODN-004).
 */
export function keepsQueuedWrites(state: ConnectivityState): boolean {
  return state !== 'online'
}
