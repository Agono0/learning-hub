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
 * The signals this shell can actually measure. `navigator.onLine` is the only one anything produces
 * today: nothing probes a third party and nothing records whether our API answered, so those two
 * arrive as null. A null means "not measured", never "false" — the shell does not invent evidence.
 */
export interface ShellSignals {
  platformOnline: boolean
  probeReachable: boolean | null
  apiReachable: boolean | null
}

/** The signals the shell has today: the platform's own answer, and nothing else yet. */
export function shellSignals(platformOnline: boolean): ShellSignals {
  return { platformOnline, probeReachable: null, apiReachable: null }
}

/**
 * The signals the engine reads, with each unmeasured one standing in as the platform's own answer.
 *
 * With no probe, `navigator.onLine` is the only evidence there is, so it stands for both: a device
 * that says it is offline is offline, and a device that says it is online is online. That is exactly
 * what the banner showed when it read `navigator.onLine` itself, which is why wiring it to this
 * module changes nothing a reader sees until something produces a probe or an API answer.
 */
export function connectionSignalsOf(signals: ShellSignals): ConnectionSignals {
  return {
    platformOnline: signals.platformOnline,
    probeReachable: signals.probeReachable ?? signals.platformOnline,
    apiReachable: signals.apiReachable ?? signals.platformOnline,
  }
}

/** How much of the state rests on measurement rather than on the platform's own claim. */
export type ConnectionBasis = 'platform-only' | 'partial' | 'all-signals'

/** Which signals were measured, so a reader can tell a state from evidence from a state from a default. */
export function connectionBasisOf(signals: ShellSignals): ConnectionBasis {
  const measured =
    (signals.probeReachable === null ? 0 : 1) + (signals.apiReachable === null ? 0 : 1)
  if (measured === 2) return 'all-signals'
  if (measured === 1) return 'partial'
  return 'platform-only'
}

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

/** How much the shell should load: everything, or the reduced set a slow link can carry (ODN-006). */
export type LoadingMode = 'full' | 'reduced'

export interface NetworkQuality {
  /** The browser's Save-Data hint, when it gives one. */
  saveData?: boolean
  /** `navigator.connection.effectiveType`, such as `slow-2g`, `2g`, `3g` or `4g`. */
  effectiveType?: string
  /** Round-trip time in milliseconds, when the platform reports one. */
  rttMs?: number
  /** The connection state from `observeConnection`. */
  state: ConnectivityState
}

/** Round-trip time above which the shell stops pretending the link is fast. */
export const SLOW_RTT_MS = 2_000

/** The effective types that count as slow, because they are the ones that carry a page badly. */
const SLOW_EFFECTIVE_TYPES = ['slow-2g', '2g', '3g']

/**
 * Whether the shell loads everything or the reduced set (rule 1 to 4).
 *
 * Three things make a link slow enough to matter: the reader asked to save data, the browser says the
 * link is one of the slow types, or a round trip takes longer than two seconds. A connection that is
 * not online is reduced too, because there is nothing to fetch anyway.
 */
export function loadingModeFor(quality: NetworkQuality): LoadingMode {
  if (quality.state !== 'online') return 'reduced'
  if (quality.saveData === true) return 'reduced'
  const type = (quality.effectiveType ?? '').trim().toLowerCase()
  if (SLOW_EFFECTIVE_TYPES.includes(type)) return 'reduced'
  if (typeof quality.rttMs === 'number' && quality.rttMs > SLOW_RTT_MS) return 'reduced'
  return 'full'
}

/**
 * The width a thumbnail or cover should be fetched at (rule 1). A reduced link asks for half the
 * width, which is a quarter of the pixels, and never for something smaller than a visible icon.
 */
export function thumbnailWidth(mode: LoadingMode, fullWidth: number): number {
  if (mode === 'full') return Math.max(1, Math.round(fullWidth))
  return Math.max(32, Math.round(fullWidth / 2))
}

/** True when background sync and prefetch pause (rule 4). */
export function pausesBackgroundWork(mode: LoadingMode): boolean {
  return mode === 'reduced'
}

/** True when an image in a document waits behind a placeholder until the reader taps it (rule 3). */
export function defersDocumentImages(mode: LoadingMode): boolean {
  return mode === 'reduced'
}

/** True when fonts use the local stack instead of waiting on a download (rule 2). */
export function usesLocalFonts(mode: LoadingMode): boolean {
  return mode === 'reduced'
}

/**
 * True when a long request shows a progress line with a cancel rather than an indefinite spinner
 * (rule 5). A reduced link is exactly where a request runs long enough for that to matter.
 */
export function offersCancelForLongRequests(mode: LoadingMode): boolean {
  return mode === 'reduced'
}
