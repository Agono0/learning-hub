/**
 * Wi-Fi Direct, the bridge contract (spec 26, DISC-016 to DISC-019).
 *
 * Wi-Fi Direct is the high-bandwidth transport between two Android devices with
 * no network between them. The platform API is broadcast-driven and full of
 * traps this module exists to keep out of the UI:
 *
 * 1. An initiation callback means the process started, never that peers exist
 *    or that a device is connected (DISC-017 rule 1, DISC-018 rule 2). Every
 *    function here separates "asked" from "happened".
 * 2. Some state is not sticky from Android 10 on, so the bridge reads it fresh
 *    at initialization instead of trusting a cached broadcast (DISC-017 rule 4).
 * 3. Wi-Fi Direct is optional. Losing its permission, its location mode or its
 *    radio never takes LAN or BLE away (DISC-016 rule 5, DISC-020 rule 1).
 * 4. The group passphrase is a platform secret. It is shown on screen when a
 *    device without Wi-Fi Direct has to join, and it is never logged or stored
 *    (DISC-018 rule 4).
 *
 * The Kotlin plugin in apps/native implements this contract; the transport
 * picker that decides between LAN, Wi-Fi Direct and BLE lives with the session.
 */

// ─── Permissions (DISC-016) ─────────────────────────────────────────────────

export type WifiDirectPermission =
  | 'ACCESS_FINE_LOCATION'
  | 'NEARBY_WIFI_DEVICES'
  | 'CHANGE_WIFI_STATE'
  | 'ACCESS_WIFI_STATE'
  | 'INTERNET'

export interface PermissionRequest {
  name: WifiDirectPermission
  /** Set when the permission is only needed up to that API level. */
  maxSdkVersion?: number
  /** `usesPermissionFlags="neverForLocation"`, only when location is never derived. */
  neverForLocation?: boolean
}

/**
 * The manifest set for a target API level (DISC-016 rules 1 and 2). Location is
 * capped at API 32 when the app does not derive location from Wi-Fi, and
 * `NEARBY_WIFI_DEVICES` appears from API 33 with the same caveat.
 */
export function wifiDirectPermissions(opts: {
  apiLevel: number
  derivesLocationFromWifi: boolean
}): PermissionRequest[] {
  const requests: PermissionRequest[] = [
    opts.derivesLocationFromWifi
      ? { name: 'ACCESS_FINE_LOCATION' }
      : { name: 'ACCESS_FINE_LOCATION', maxSdkVersion: 32, neverForLocation: true },
    { name: 'CHANGE_WIFI_STATE' },
    { name: 'ACCESS_WIFI_STATE' },
    { name: 'INTERNET' },
  ]
  if (opts.apiLevel >= 33) {
    requests.push(
      opts.derivesLocationFromWifi
        ? { name: 'NEARBY_WIFI_DEVICES' }
        : { name: 'NEARBY_WIFI_DEVICES', neverForLocation: true },
    )
  }
  return requests
}

export type WifiDirectUnavailable =
  'unsupported' | 'permission-denied' | 'location-mode-off' | 'radio-off'

export interface WifiDirectAvailability {
  available: boolean
  reason: WifiDirectUnavailable | null
  /** What to offer instead of a failed scan (DISC-016 rule 3). */
  ask: 'grant-permission' | 'enable-location-mode' | 'turn-on-wifi' | null
  /** LAN and BLE are never disabled by any of this (rule 5). */
  otherTransportsUnaffected: true
}

/**
 * Whether the Wi-Fi Direct transport can run. Each refusal carries the thing to
 * ask the user for, so the sheet never shows a bare error code.
 */
export function wifiDirectAvailability(opts: {
  supported: boolean
  required: readonly WifiDirectPermission[]
  granted: readonly string[]
  locationModeOn: boolean
  wifiP2pEnabled: boolean
}): WifiDirectAvailability {
  const refused = (reason: WifiDirectUnavailable, ask: WifiDirectAvailability['ask']) => ({
    available: false,
    reason,
    ask,
    otherTransportsUnaffected: true as const,
  })
  if (!opts.supported) return refused('unsupported', null)
  const granted = new Set(opts.granted)
  if (opts.required.some((permission) => !granted.has(permission))) {
    return refused('permission-denied', 'grant-permission')
  }
  if (!opts.locationModeOn) return refused('location-mode-off', 'enable-location-mode')
  if (!opts.wifiP2pEnabled) return refused('radio-off', 'turn-on-wifi')
  return { available: true, reason: null, ask: null, otherTransportsUnaffected: true }
}

// ─── Discovery state (DISC-017) ─────────────────────────────────────────────

export interface WifiP2pPeer {
  deviceAddress: string
  name: string
  status: 'available' | 'invited' | 'connected' | 'failed' | 'unavailable'
}

export interface WifiP2pState {
  /** A discovery run is in progress. Never means peers were found. */
  discovering: boolean
  enabled: boolean
  peers: WifiP2pPeer[]
  groupFormed: boolean
  /** Read fresh at init, never from a cached broadcast (rule 4). */
  deviceName: string | null
}

export type WifiP2pEvent =
  | { type: 'discover-initiated' }
  | { type: 'discovery-stopped' }
  | { type: 'peers-available'; peers: readonly WifiP2pPeer[] }
  | { type: 'state-changed'; enabled: boolean }
  | { type: 'connection-changed'; groupFormed: boolean }
  | { type: 'this-device-changed'; name: string }

/** Fresh state at bridge init, from the getters rather than a broadcast. */
export function initialWifiP2pState(opts: {
  enabled: boolean
  deviceName: string | null
  groupFormed?: boolean
}): WifiP2pState {
  return {
    discovering: false,
    enabled: opts.enabled,
    peers: [],
    groupFormed: opts.groupFormed ?? false,
    deviceName: opts.deviceName,
  }
}

/**
 * Folds a platform event into the state. `discover-initiated` starts the run and
 * adds no peers: an initiation success is not a peer list (rule 1, acceptance 1).
 */
export function applyWifiP2pEvent(state: WifiP2pState, event: WifiP2pEvent): WifiP2pState {
  switch (event.type) {
    case 'discover-initiated':
      return { ...state, discovering: true }
    case 'discovery-stopped':
      return { ...state, discovering: false }
    case 'peers-available':
      return { ...state, peers: [...event.peers] }
    case 'state-changed':
      return {
        ...state,
        enabled: event.enabled,
        discovering: event.enabled ? state.discovering : false,
      }
    case 'connection-changed':
      return { ...state, groupFormed: event.groupFormed }
    case 'this-device-changed':
      return { ...state, deviceName: event.name }
  }
}

export interface ReceiverState {
  registered: boolean
}

/**
 * The broadcast receiver registers on resume and unregisters on pause (rule 5).
 * Both actions are idempotent, so a double resume cannot leak a receiver and a
 * pause without a resume is harmless.
 */
export function receiverLifecycle(state: ReceiverState, action: 'resume' | 'pause'): ReceiverState {
  return { registered: action === 'resume' }
}

// ─── Connect flow (DISC-018, DISC-019) ──────────────────────────────────────

export type WifiDirectConnectState = 'idle' | 'initiating' | 'negotiating' | 'connected' | 'failed'

export interface ConnectFlow {
  state: WifiDirectConnectState
  peerId: string | null
  /** Set only once the platform reports a formed group. */
  groupOwnerAddress: string | null
  isGroupOwner: boolean
  failure: string | null
}

export const idleConnectFlow: ConnectFlow = {
  state: 'idle',
  peerId: null,
  groupOwnerAddress: null,
  isGroupOwner: false,
  failure: null,
}

export function startConnect(peerId: string): ConnectFlow {
  return { ...idleConnectFlow, state: 'initiating', peerId }
}

/**
 * The connect `ActionListener` fired. That is initiation only; the outcome
 * arrives through the connection info listener (rule 2).
 */
export function onConnectInitiated(flow: ConnectFlow): ConnectFlow {
  if (flow.state !== 'initiating') return flow
  return { ...flow, state: 'negotiating' }
}

export interface GroupInfo {
  groupFormed: boolean
  isGroupOwner: boolean
  groupOwnerAddress: string | null
}

/** The real outcome: a formed group with an owner address. */
export function onConnectionInfo(flow: ConnectFlow, info: GroupInfo): ConnectFlow {
  if (!info.groupFormed || !info.groupOwnerAddress) {
    return { ...flow, state: 'failed', failure: 'no-group', groupOwnerAddress: null }
  }
  return {
    ...flow,
    state: 'connected',
    groupOwnerAddress: info.groupOwnerAddress,
    isGroupOwner: info.isGroupOwner,
    failure: null,
  }
}

/** A failed or cancelled connect leaves the peer connectable with a reason (rule 5). */
export function onConnectFailed(flow: ConnectFlow, reason: string): ConnectFlow {
  return { ...flow, state: 'failed', failure: reason, groupOwnerAddress: null, isGroupOwner: false }
}

export function isConnected(flow: ConnectFlow): boolean {
  return flow.state === 'connected' && flow.groupOwnerAddress !== null
}

/** The role this device plays in the group, for the session detail (DISC-019 rule 1). */
export function sessionRole(flow: ConnectFlow): 'owner' | 'client' | null {
  if (!isConnected(flow)) return null
  return flow.isGroupOwner ? 'owner' : 'client'
}

/**
 * Strips the group passphrase before anything is logged or stored (rule 4). The
 * passphrase is shown on screen only, for a device that has to join by hand.
 */
export function redactGroupInfo<T extends Record<string, unknown>>(info: T): Omit<T, 'passphrase'> {
  const { passphrase: _passphrase, ...rest } = info
  return rest
}
