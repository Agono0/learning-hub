/**
 * Wi-Fi Direct bridge contract (spec 26, DISC-016 to DISC-019): the permission
 * set, availability with the thing to ask for, broadcast-driven discovery state
 * where an initiation is never a peer list, and a connect flow where only the
 * connection info listener means connected.
 */
import { describe, expect, it } from 'vitest'
import {
  applyWifiP2pEvent,
  idleConnectFlow,
  initialWifiP2pState,
  isConnected,
  onConnectFailed,
  onConnectInitiated,
  onConnectionInfo,
  receiverLifecycle,
  redactGroupInfo,
  sessionRole,
  startConnect,
  wifiDirectAvailability,
  wifiDirectPermissions,
  type WifiP2pState,
} from '../src'

describe('permission set (DISC-016)', () => {
  it('caps location at API 32 and flags neverForLocation when location is not derived', () => {
    const requests = wifiDirectPermissions({ apiLevel: 32, derivesLocationFromWifi: false })
    expect(requests).toContainEqual({
      name: 'ACCESS_FINE_LOCATION',
      maxSdkVersion: 32,
      neverForLocation: true,
    })
    expect(requests.map((r) => r.name)).toEqual([
      'ACCESS_FINE_LOCATION',
      'CHANGE_WIFI_STATE',
      'ACCESS_WIFI_STATE',
      'INTERNET',
    ])
  })

  it('adds NEARBY_WIFI_DEVICES from API 33', () => {
    const requests = wifiDirectPermissions({ apiLevel: 33, derivesLocationFromWifi: false })
    expect(requests).toContainEqual({ name: 'NEARBY_WIFI_DEVICES', neverForLocation: true })
    expect(wifiDirectPermissions({ apiLevel: 33, derivesLocationFromWifi: true })).toContainEqual({
      name: 'NEARBY_WIFI_DEVICES',
    })
    expect(
      wifiDirectPermissions({ apiLevel: 32, derivesLocationFromWifi: true }).some(
        (r) => r.name === 'NEARBY_WIFI_DEVICES',
      ),
    ).toBe(false)
  })

  it('never caps or flags location when the app does derive location from Wi-Fi', () => {
    const location = wifiDirectPermissions({ apiLevel: 33, derivesLocationFromWifi: true })[0]!
    expect(location).toEqual({ name: 'ACCESS_FINE_LOCATION' })
  })
})

describe('availability (DISC-016 rules 3 and 5, DISC-020 rule 1)', () => {
  const required = wifiDirectPermissions({ apiLevel: 33, derivesLocationFromWifi: false }).map(
    (r) => r.name,
  )
  const granted = [...required]

  it('is available when everything is in place', () => {
    expect(
      wifiDirectAvailability({
        supported: true,
        required,
        granted,
        locationModeOn: true,
        wifiP2pEnabled: true,
      }),
    ).toEqual({ available: true, reason: null, ask: null, otherTransportsUnaffected: true })
  })

  it('asks for the permission, the location mode or the radio, never for both', () => {
    const base = { supported: true, required, granted, locationModeOn: true, wifiP2pEnabled: true }
    expect(wifiDirectAvailability({ ...base, granted: ['ACCESS_WIFI_STATE'] })).toMatchObject({
      reason: 'permission-denied',
      ask: 'grant-permission',
    })
    expect(wifiDirectAvailability({ ...base, locationModeOn: false })).toMatchObject({
      reason: 'location-mode-off',
      ask: 'enable-location-mode',
    })
    expect(wifiDirectAvailability({ ...base, wifiP2pEnabled: false })).toMatchObject({
      reason: 'radio-off',
      ask: 'turn-on-wifi',
    })
  })

  it('hides the transport on unsupported devices instead of showing an error (DISC-020 rule 1)', () => {
    expect(
      wifiDirectAvailability({
        supported: false,
        required,
        granted,
        locationModeOn: true,
        wifiP2pEnabled: true,
      }),
    ).toMatchObject({ available: false, reason: 'unsupported', ask: null })
  })

  it('never claims LAN or BLE were affected', () => {
    expect(
      wifiDirectAvailability({
        supported: true,
        required,
        granted: [],
        locationModeOn: false,
        wifiP2pEnabled: false,
      }).otherTransportsUnaffected,
    ).toBe(true)
  })
})

describe('discovery state (DISC-017)', () => {
  const fresh = (): WifiP2pState =>
    initialWifiP2pState({ enabled: true, deviceName: 'Hallway tablet' })

  it('starts from fresh getters, not from a cached broadcast (rule 4)', () => {
    const state = initialWifiP2pState({ enabled: false, deviceName: null, groupFormed: true })
    expect(state).toEqual({
      discovering: false,
      enabled: false,
      peers: [],
      groupFormed: true,
      deviceName: null,
    })
  })

  it('treats an initiation as a running discovery, never as peers found (rule 1)', () => {
    const state = applyWifiP2pEvent(fresh(), { type: 'discover-initiated' })
    expect(state.discovering).toBe(true)
    expect(state.peers).toEqual([])
  })

  it('takes the peer list only from the peers-available event (rule 2)', () => {
    const state = applyWifiP2pEvent(fresh(), {
      type: 'peers-available',
      peers: [{ deviceAddress: 'aa:bb', name: 'Kitchen', status: 'available' }],
    })
    expect(state.peers.map((p) => p.deviceAddress)).toEqual(['aa:bb'])
  })

  it('stops discovering when the radio goes off', () => {
    const running = applyWifiP2pEvent(fresh(), { type: 'discover-initiated' })
    expect(applyWifiP2pEvent(running, { type: 'state-changed', enabled: false })).toMatchObject({
      discovering: false,
      enabled: false,
    })
  })

  it('tracks the group and this device name', () => {
    const state = applyWifiP2pEvent(
      applyWifiP2pEvent(fresh(), { type: 'connection-changed', groupFormed: true }),
      { type: 'this-device-changed', name: 'Study laptop' },
    )
    expect(state).toMatchObject({ groupFormed: true, deviceName: 'Study laptop' })
  })

  it('registers and unregisters the receiver idempotently (rule 5)', () => {
    let state = { registered: false }
    state = receiverLifecycle(state, 'resume')
    state = receiverLifecycle(state, 'resume')
    expect(state.registered).toBe(true)
    state = receiverLifecycle(state, 'pause')
    state = receiverLifecycle(state, 'pause')
    expect(state.registered).toBe(false)
  })
})

describe('connect flow (DISC-018, DISC-019)', () => {
  it('does not call a connect connected on initiation (rule 2, acceptance 1)', () => {
    const initiated = onConnectInitiated(startConnect('peer-1'))
    expect(initiated.state).toBe('negotiating')
    expect(isConnected(initiated)).toBe(false)
    expect(initiated.groupOwnerAddress).toBeNull()
  })

  it('is connected only with a formed group and an owner address', () => {
    const negotiating = onConnectInitiated(startConnect('peer-1'))
    const noGroup = onConnectionInfo(negotiating, {
      groupFormed: false,
      isGroupOwner: false,
      groupOwnerAddress: null,
    })
    expect(noGroup.state).toBe('failed')
    const connected = onConnectionInfo(negotiating, {
      groupFormed: true,
      isGroupOwner: false,
      groupOwnerAddress: '192.168.49.1',
    })
    expect(connected).toMatchObject({ state: 'connected', groupOwnerAddress: '192.168.49.1' })
    expect(isConnected(connected)).toBe(true)
  })

  it('reports either role, whichever the platform negotiated (DISC-019 rule 1)', () => {
    const info = { groupFormed: true, groupOwnerAddress: '192.168.49.1' }
    expect(sessionRole(onConnectionInfo(startConnect('p'), { ...info, isGroupOwner: true }))).toBe(
      'owner',
    )
    expect(sessionRole(onConnectionInfo(startConnect('p'), { ...info, isGroupOwner: false }))).toBe(
      'client',
    )
    expect(sessionRole(idleConnectFlow)).toBeNull()
  })

  it('leaves the peer connectable again after a failure (rule 5)', () => {
    const failed = onConnectFailed(startConnect('peer-1'), 'cancelled')
    expect(failed).toMatchObject({ state: 'failed', failure: 'cancelled', peerId: 'peer-1' })
    expect(startConnect('peer-1').state).toBe('initiating')
  })

  it('strips the group passphrase before anything is logged (rule 4)', () => {
    const redacted = redactGroupInfo({
      groupFormed: true,
      passphrase: 'secret-passphrase',
      ssid: 'DIRECT-x',
    })
    expect(redacted).toEqual({ groupFormed: true, ssid: 'DIRECT-x' })
    expect(JSON.stringify(redacted)).not.toContain('secret')
  })
})
