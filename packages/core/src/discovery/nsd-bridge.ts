/**
 * The Android NSD bridge contract (spec 26, DISC-011 to DISC-014).
 *
 * Android's network service discovery is asynchronous and reports through
 * callbacks whose meaning is easy to get wrong. This module is the contract the
 * Kotlin plugin implements and the state machine the webview sees.
 *
 * The traps it exists to remove:
 *
 * 1. The name Android grants may differ from the name we asked for, because it
 *    resolves a conflict by renaming (`LearningHub` becomes `LearningHub (1)`).
 *    The granted name is what gets stored and shown (DISC-011 rule 2).
 * 2. A found service has no address. Resolve is a separate, per-peer step, and a
 *    found-but-unresolved peer cannot be connected to (DISC-013 rule 1).
 * 3. Our own advertisement comes back through the same discovery callbacks and
 *    has to be filtered out by the granted name (DISC-012 rule 3).
 * 4. Discovery stops when the activity pauses and no `found` event may arrive
 *    afterwards (DISC-012 rule 5).
 *
 * Battery and radio budgets are not here: the duty cycle and the battery-saver
 * override live with the settings and the network state.
 */

// ─── Registration (DISC-011) ────────────────────────────────────────────────

export type RegistrationFailureClass = 'already-active' | 'max-limit' | 'internal' | 'unknown'

export type RegistrationState =
  | { status: 'idle' }
  | { status: 'registering'; requestedName: string }
  | { status: 'registered'; requestedName: string; grantedName: string }
  | { status: 'failed'; requestedName: string; code: string }
  | { status: 'unregistered'; grantedName: string }

export function beginRegistration(requestedName: string): RegistrationState {
  return { status: 'registering', requestedName }
}

/**
 * `onServiceRegistered`: the granted name is authoritative. Work that depends on
 * the advertised name runs from here, never from the request (rule 1).
 */
export function onServiceRegistered(
  state: RegistrationState,
  grantedName: string,
): RegistrationState {
  if (state.status !== 'registering') return state
  return { status: 'registered', requestedName: state.requestedName, grantedName }
}

/** `onRegistrationFailed`: an error state with a class, never a silent retry loop (rule 4). */
export function onRegistrationFailed(state: RegistrationState, code: string): RegistrationState {
  if (state.status !== 'registering') return state
  return { status: 'failed', requestedName: state.requestedName, code }
}

export function registrationFailureClass(code: string): RegistrationFailureClass {
  const value = code.toUpperCase()
  if (value.includes('ALREADY_ACTIVE')) return 'already-active'
  if (value.includes('MAX_LIMIT')) return 'max-limit'
  if (value.includes('INTERNAL_ERROR')) return 'internal'
  return 'unknown'
}

/** The name other devices see: the granted one, or null before registration. */
export function advertisedName(state: RegistrationState): string | null {
  return state.status === 'registered' ? state.grantedName : null
}

/** True when Android renamed us, which feeds the rename persistence (rule 3). */
export function wasRenamed(state: RegistrationState): boolean {
  return state.status === 'registered' && state.grantedName !== state.requestedName
}

/** Unregistering is only meaningful for a registered service. */
export function beginUnregister(state: RegistrationState): RegistrationState {
  if (state.status !== 'registered') return state
  return { status: 'registering', requestedName: state.grantedName }
}

/** `onServiceUnregistered` only ever follows our own unregister call (rule 5). */
export function onServiceUnregistered(state: RegistrationState): RegistrationState {
  if (state.status !== 'registering') return state
  return { status: 'unregistered', grantedName: state.requestedName }
}

export interface UnregisterFailure {
  state: RegistrationState
  /** One retry only: a service left registered would accept connections to a dead listener. */
  retry: boolean
}

export function onUnregistrationFailed(
  state: RegistrationState,
  opts: { alreadyRetried: boolean },
): UnregisterFailure {
  return { state, retry: !opts.alreadyRetried }
}

// ─── Discovery lifecycle (DISC-012) ─────────────────────────────────────────

export type PeerServiceState = 'found' | 'resolving' | 'resolved' | 'unresolvable' | 'lost'

export interface DiscoveredService {
  /** The instance name as advertised. */
  name: string
  type: string
  state: PeerServiceState
  host: string | null
  port: number | null
  lastSeenAt: number | null
}

export interface NsdState {
  running: boolean
  peers: DiscoveredService[]
}

export const idleNsdState = (): NsdState => ({ running: false, peers: [] })

/** `discoverServices` returns immediately; the callbacks carry every later state. */
export function startDiscovery(state: NsdState): NsdState {
  return { ...state, running: true }
}

/** Discovery stops on pause, and nothing may arrive after it (rule 5). */
export function stopDiscovery(state: NsdState): NsdState {
  return { ...state, running: false }
}

/** A failed start or stop resets the listener before any retry (rule 6). */
export function onDiscoveryFailed(state: NsdState): NsdState {
  return { ...state, running: false }
}

/**
 * `onServiceFound` carries a name and a type, not an address (rule 2), and our
 * own advertisement is filtered out by the granted name (rule 3). An event that
 * arrives after a stop is dropped.
 */
export function onServiceFound(
  state: NsdState,
  service: { name: string; type: string },
  opts: { ownName: string | null },
): NsdState {
  if (!state.running) return state
  if (opts.ownName && service.name === opts.ownName) return state
  if (state.peers.some((peer) => peer.name === service.name)) return state
  return {
    ...state,
    peers: [
      ...state.peers,
      {
        name: service.name,
        type: service.type,
        state: 'found',
        host: null,
        port: null,
        lastSeenAt: null,
      },
    ],
  }
}

/** `onServiceLost` moves the row to lost and starts the cache-expiry path (rule 4). */
export function onServiceLost(state: NsdState, name: string): NsdState {
  return {
    ...state,
    peers: state.peers.map((peer) =>
      peer.name === name ? { ...peer, state: 'lost', host: null, port: null } : peer,
    ),
  }
}

// ─── Resolve (DISC-013) ─────────────────────────────────────────────────────

/** Simultaneous resolves are capped to avoid the resolve-failure storm (rule 5). */
export const RESOLVE_IN_FLIGHT_CAP = 3
/** A resolved address is re-validated after this long (rule 4, DISC-005). */
export const HOST_TTL_MS = 120_000

export function resolvesInFlight(state: NsdState): number {
  return state.peers.filter((peer) => peer.state === 'resolving').length
}

export function canStartResolve(state: NsdState): boolean {
  return resolvesInFlight(state) < RESOLVE_IN_FLIGHT_CAP
}

/** Marking a peer as resolving; refused at the cap and for a peer that is not found. */
export function beginResolve(state: NsdState, name: string): NsdState {
  if (!canStartResolve(state)) return state
  return {
    ...state,
    peers: state.peers.map((peer) =>
      peer.name === name && peer.state === 'found' ? { ...peer, state: 'resolving' } : peer,
    ),
  }
}

/** `onServiceResolved` is the first moment a socket can open (rule 1). */
export function onServiceResolved(
  state: NsdState,
  resolved: { name: string; host: string; port: number; at: number },
): NsdState {
  return {
    ...state,
    peers: state.peers.map((peer) =>
      peer.name === resolved.name
        ? {
            ...peer,
            state: 'resolved',
            host: resolved.host,
            port: resolved.port,
            lastSeenAt: resolved.at,
          }
        : peer,
    ),
  }
}

/** A failed resolve keeps the row with a retry action (rule 2). */
export function onResolveFailed(state: NsdState, name: string): NsdState {
  return {
    ...state,
    peers: state.peers.map((peer) =>
      peer.name === name ? { ...peer, state: 'unresolvable', host: null, port: null } : peer,
    ),
  }
}

/** A resolved address older than the host-record TTL is checked again before connecting. */
export function needsRevalidate(peer: DiscoveredService, now: number): boolean {
  if (peer.state !== 'resolved' || peer.lastSeenAt === null) return false
  return now - peer.lastSeenAt >= HOST_TTL_MS
}

/** A found-but-unresolved peer cannot be connected to (acceptance 1). */
export function canConnect(peer: DiscoveredService, now: number): boolean {
  if (peer.state !== 'resolved' || !peer.host || peer.port === null) return false
  return !needsRevalidate(peer, now)
}

// ─── Permission posture (DISC-014) ──────────────────────────────────────────

/**
 * Whether Android 13+ needs `NEARBY_WIFI_DEVICES` for mDNS-based NSD is not
 * settled in the research, so the code carries the uncertainty instead of
 * guessing: the manifest declares no location permission for the NSD-only path.
 */
export const NSD_RUNTIME_PERMISSION_UNVERIFIED = true

export type NsdManifestPermission = 'INTERNET' | 'ACCESS_WIFI_STATE' | 'CHANGE_WIFI_STATE'

/**
 * The manifest entries this transport needs. The Wi-Fi state pair belongs to the
 * Wi-Fi Direct flavor only (rule 3); `INTERNET` is declared because the sync
 * transport uses ordinary sockets even with no internet route (rule 2).
 */
export function nsdManifestPermissions(opts: {
  shipsWifiDirect: boolean
}): NsdManifestPermission[] {
  return opts.shipsWifiDirect
    ? ['INTERNET', 'ACCESS_WIFI_STATE', 'CHANGE_WIFI_STATE']
    : ['INTERNET']
}
