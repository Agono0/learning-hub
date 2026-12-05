/**
 * Android NSD bridge contract (spec 26, DISC-011 to DISC-014): the granted name,
 * the discovery lifecycle that drops late events, resolve as a separate capped
 * step, and the manifest posture.
 */
import { describe, expect, it } from 'vitest'
import {
  HOST_TTL_MS,
  NSD_RUNTIME_PERMISSION_UNVERIFIED,
  RESOLVE_IN_FLIGHT_CAP,
  advertisedName,
  beginRegistration,
  beginResolve,
  beginUnregister,
  canConnect,
  canStartResolve,
  idleNsdState,
  needsRevalidate,
  nsdManifestPermissions,
  onDiscoveryFailed,
  onRegistrationFailed,
  onResolveFailed,
  onServiceFound,
  onServiceLost,
  onServiceRegistered,
  onServiceResolved,
  onServiceUnregistered,
  onUnregistrationFailed,
  registrationFailureClass,
  startDiscovery,
  stopDiscovery,
  wasRenamed,
  type DiscoveredService,
} from '../src'

describe('registration (DISC-011)', () => {
  it('saves the granted name, not the requested one (rule 2)', () => {
    const registered = onServiceRegistered(beginRegistration('LearningHub'), 'LearningHub (1)')
    expect(advertisedName(registered)).toBe('LearningHub (1)')
    expect(wasRenamed(registered)).toBe(true)
    expect(advertisedName(beginRegistration('LearningHub'))).toBeNull()
  })

  it('reports no rename when Android kept the name', () => {
    const registered = onServiceRegistered(beginRegistration('LearningHub'), 'LearningHub')
    expect(wasRenamed(registered)).toBe(false)
  })

  it('classifies a registration failure instead of retrying silently (rule 4)', () => {
    const failed = onRegistrationFailed(beginRegistration('LearningHub'), 'ERROR_CODE_MAX_LIMIT')
    expect(failed).toMatchObject({ status: 'failed' })
    expect(registrationFailureClass('ERROR_CODE_MAX_LIMIT')).toBe('max-limit')
    expect(registrationFailureClass('ERROR_CODE_ALREADY_ACTIVE')).toBe('already-active')
    expect(registrationFailureClass('ERROR_CODE_INTERNAL_ERROR')).toBe('internal')
    expect(registrationFailureClass('SOMETHING_ELSE')).toBe('unknown')
  })

  it('unregisters only a registered service and confirms the clean shutdown (rule 5)', () => {
    const registered = onServiceRegistered(beginRegistration('LearningHub'), 'LearningHub')
    const unregistered = onServiceUnregistered(beginUnregister(registered))
    expect(unregistered).toMatchObject({ status: 'unregistered', grantedName: 'LearningHub' })
    expect(beginUnregister(beginRegistration('LearningHub')).status).toBe('registering')
  })

  it('retries a failed unregistration once (rule 6)', () => {
    const registered = onServiceRegistered(beginRegistration('LearningHub'), 'LearningHub')
    expect(onUnregistrationFailed(registered, { alreadyRetried: false }).retry).toBe(true)
    expect(onUnregistrationFailed(registered, { alreadyRetried: true }).retry).toBe(false)
  })
})

describe('discovery lifecycle (DISC-012)', () => {
  const own = { ownName: 'LearningHub (1)' }

  it('filters out our own advertisement (rule 3)', () => {
    const state = onServiceFound(
      startDiscovery(idleNsdState()),
      { name: own.ownName, type: '_lh._tcp' },
      own,
    )
    expect(state.peers).toEqual([])
  })

  it('adds a found peer with no address, and never twice (rule 2)', () => {
    const found = onServiceFound(
      startDiscovery(idleNsdState()),
      { name: 'Kitchen', type: '_lh._tcp' },
      own,
    )
    expect(found.peers[0]).toMatchObject({ state: 'found', host: null, port: null })
    const again = onServiceFound(found, { name: 'Kitchen', type: '_lh._tcp' }, own)
    expect(again.peers).toHaveLength(1)
  })

  it('drops a found event that arrives after a stop (rule 5)', () => {
    const stopped = stopDiscovery(startDiscovery(idleNsdState()))
    expect(onServiceFound(stopped, { name: 'Kitchen', type: '_lh._tcp' }, own).peers).toEqual([])
  })

  it('resets the listener on a failed start or stop (rule 6)', () => {
    expect(onDiscoveryFailed(startDiscovery(idleNsdState())).running).toBe(false)
  })

  it('moves a lost peer to lost and clears its address (rule 4)', () => {
    let state = onServiceFound(
      startDiscovery(idleNsdState()),
      { name: 'Kitchen', type: '_lh._tcp' },
      own,
    )
    state = onServiceResolved(state, { name: 'Kitchen', host: '10.0.0.5', port: 7331, at: 1000 })
    state = onServiceLost(state, 'Kitchen')
    expect(state.peers[0]).toMatchObject({ state: 'lost', host: null, port: null })
  })
})

describe('resolve (DISC-013)', () => {
  const foundState = () => {
    let state = startDiscovery(idleNsdState())
    for (const name of ['A', 'B', 'C', 'D']) {
      state = onServiceFound(state, { name, type: '_lh._tcp' }, { ownName: null })
    }
    return state
  }

  it('will not connect to a found-but-unresolved peer (acceptance 1)', () => {
    const peer = foundState().peers[0]!
    expect(canConnect(peer, 0)).toBe(false)
  })

  it('caps simultaneous resolves (rule 5)', () => {
    let state = foundState()
    state = beginResolve(state, 'A')
    state = beginResolve(state, 'B')
    state = beginResolve(state, 'C')
    expect(canStartResolve(state)).toBe(false)
    const capped = beginResolve(state, 'D')
    expect(capped.peers.find((p) => p.name === 'D')!.state).toBe('found')
    expect(RESOLVE_IN_FLIGHT_CAP).toBe(3)
  })

  it('connects only to a resolved peer inside the TTL (rule 4)', () => {
    const state = onServiceResolved(foundState(), {
      name: 'A',
      host: '10.0.0.5',
      port: 7331,
      at: 10_000,
    })
    const peer = state.peers.find((p) => p.name === 'A')!
    expect(canConnect(peer, 10_000)).toBe(true)
    expect(needsRevalidate(peer, 10_000 + HOST_TTL_MS)).toBe(true)
    expect(canConnect(peer, 10_000 + HOST_TTL_MS)).toBe(false)
  })

  it('keeps the row with a retry action after a failed resolve (rule 2)', () => {
    const state = onResolveFailed(foundState(), 'A')
    expect(state.peers.find((p) => p.name === 'A')!.state).toBe('unresolvable')
    expect(state.peers.find((p) => p.name === 'B')!.state).toBe('found')
  })
})

describe('manifest posture (DISC-014)', () => {
  it('declares INTERNET always and the Wi-Fi pair only with Wi-Fi Direct (rules 2 and 3)', () => {
    expect(nsdManifestPermissions({ shipsWifiDirect: false })).toEqual(['INTERNET'])
    expect(nsdManifestPermissions({ shipsWifiDirect: true })).toEqual([
      'INTERNET',
      'ACCESS_WIFI_STATE',
      'CHANGE_WIFI_STATE',
    ])
  })

  it('carries the unverified runtime-permission question instead of guessing (rule 1)', () => {
    expect(NSD_RUNTIME_PERMISSION_UNVERIFIED).toBe(true)
    const permissions: string[] = nsdManifestPermissions({ shipsWifiDirect: false })
    expect(permissions).not.toContain('ACCESS_FINE_LOCATION')
    expect(permissions).not.toContain('NEARBY_WIFI_DEVICES')
  })
})

describe('peer rows', () => {
  it('treats a resolved peer with no host as unconnectable', () => {
    const peer: DiscoveredService = {
      name: 'X',
      type: '_lh._tcp',
      state: 'resolved',
      host: null,
      port: null,
      lastSeenAt: 1,
    }
    expect(canConnect(peer, 2)).toBe(false)
  })
})
