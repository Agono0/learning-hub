/**
 * Network environments (spec 26, DISC-045 to DISC-049): portals, VPNs, client
 * isolation, hotspots, metered connections and a device that keeps moving
 * between networks. Every case here is a best-effort signal: none of them may
 * decide whether syncing is allowed, only what the app says.
 */
import { describe, expect, it } from 'vitest'
import {
  DISCOVERY_DUTY,
  METERED_DISCOVERY_DUTY,
  NETWORK_FLAP_PAUSE_MS,
  discoveryDutyCycle,
  flapState,
  isLinkLocalBindAddress,
  readNetworkState,
  recentNetworkChanges,
  sessionFailureAdvice,
  shouldShowLimitedNetworkNote,
  type NetworkSignals,
} from '../src'

const signals = (over: Partial<NetworkSignals> = {}): NetworkSignals => ({
  internetReachable: true,
  captivePortal: false,
  vpnActive: false,
  metered: false,
  hotspot: false,
  clientIsolationSuspected: false,
  ...over,
})

describe('network state (DISC-045, DISC-047, DISC-048)', () => {
  it('marks a portal network as limited and says so, without blocking sync', () => {
    const state = readNetworkState(signals({ captivePortal: true, internetReachable: false }))
    expect(state.kind).toBe('captive-portal')
    expect(state.limited).toBe(true)
    expect(state.notes).toContain('limited-network')
  })

  it('treats a failed internet check as limited even without a portal', () => {
    const state = readNetworkState(signals({ internetReachable: false }))
    expect(state.limited).toBe(true)
    expect(state.kind).toBe('plain')
  })

  it('does not claim anything before the check has run', () => {
    const state = readNetworkState(signals({ internetReachable: null, captivePortal: null }))
    expect(state.limited).toBe(false)
    expect(state.notes).toEqual([])
  })

  it('reports isolation, a hotspot and a plain LAN apart', () => {
    expect(readNetworkState(signals({ clientIsolationSuspected: true }))).toMatchObject({
      kind: 'isolated',
      notes: ['client-isolation'],
    })
    expect(readNetworkState(signals({ hotspot: true })).kind).toBe('hotspot')
    expect(readNetworkState(signals()).kind).toBe('plain')
  })

  it('shows no hotspot warning: a hotspot is a valid sync network (DISC-048 rule 4)', () => {
    const state = readNetworkState(signals({ hotspot: true }))
    expect(state.notes).toEqual([])
    expect(state.limited).toBe(false)
  })
})

describe('limited-network note (DISC-045 rule 4)', () => {
  const now = 1_800_000_000_000

  it('shows on a limited network that was never dismissed', () => {
    expect(
      shouldShowLimitedNetworkNote({ limited: true, networkId: 'net-a', dismissals: {}, now }),
    ).toBe(true)
  })

  it('stays quiet for a day after a dismissal, then returns', () => {
    const dismissals = { 'net-a': now - 1000 }
    expect(
      shouldShowLimitedNetworkNote({ limited: true, networkId: 'net-a', dismissals, now }),
    ).toBe(false)
    expect(
      shouldShowLimitedNetworkNote({
        limited: true,
        networkId: 'net-a',
        dismissals,
        now: now + 25 * 60 * 60 * 1000,
      }),
    ).toBe(true)
  })

  it('is per network, and never shows when the network is not limited', () => {
    const dismissals = { 'net-a': now - 1000 }
    expect(
      shouldShowLimitedNetworkNote({ limited: true, networkId: 'net-b', dismissals, now }),
    ).toBe(true)
    expect(
      shouldShowLimitedNetworkNote({ limited: false, networkId: 'net-a', dismissals, now }),
    ).toBe(false)
  })
})

describe('scanning duty (DISC-015, DISC-048 rule 3)', () => {
  const base = {
    sheetOpen: false,
    metered: false,
    batterySaver: false,
    screenOff: false,
    backgroundScan: true,
  }

  it('runs the 15/105 background cycle, and continuous with the sheet open', () => {
    expect(discoveryDutyCycle(base)).toEqual({
      continuous: false,
      onMs: DISCOVERY_DUTY.onMs,
      offMs: DISCOVERY_DUTY.offMs,
    })
    expect(discoveryDutyCycle({ ...base, sheetOpen: true })).toEqual({
      continuous: true,
      onMs: 0,
      offMs: 0,
    })
  })

  it('reduces the duty on a metered connection', () => {
    expect(discoveryDutyCycle({ ...base, metered: true })).toEqual({
      continuous: false,
      onMs: METERED_DISCOVERY_DUTY.onMs,
      offMs: METERED_DISCOVERY_DUTY.offMs,
    })
    expect(METERED_DISCOVERY_DUTY.offMs).toBeGreaterThan(DISCOVERY_DUTY.offMs)
  })

  it('stops scanning under battery saver or a screen-off device without background scanning', () => {
    expect(discoveryDutyCycle({ ...base, batterySaver: true })).toBeNull()
    expect(discoveryDutyCycle({ ...base, screenOff: true, backgroundScan: false })).toBeNull()
    expect(discoveryDutyCycle({ ...base, screenOff: true })).not.toBeNull()
    // The sheet is an explicit action, so it scans even under battery saver.
    expect(discoveryDutyCycle({ ...base, sheetOpen: true, batterySaver: true })).toMatchObject({
      continuous: true,
    })
  })
})

describe('session failure advice (DISC-046 rule 2, DISC-047 rules 1 to 3)', () => {
  it('names client isolation when the peer resolves but no frame flows', () => {
    const advice = sessionFailureAdvice({
      peerResolved: true,
      sessionStarted: false,
      vpnActive: false,
      limited: false,
    })
    expect(advice.reason).toBe('client-isolation')
    expect(advice.offerDirectRadio).toBe(true)
    expect(advice.routerChangeIsFootnote).toBe(true)
  })

  it('names a VPN as a likely cause when one is up', () => {
    const advice = sessionFailureAdvice({
      peerResolved: false,
      sessionStarted: false,
      vpnActive: true,
      limited: false,
    })
    expect(advice.reason).toBe('vpn-likely')
    expect(advice.offerDirectRadio).toBe(true)
  })

  it('falls back to the limited network, then to a generic message', () => {
    expect(
      sessionFailureAdvice({
        peerResolved: false,
        sessionStarted: false,
        vpnActive: false,
        limited: true,
      }).reason,
    ).toBe('limited-network')
    expect(
      sessionFailureAdvice({
        peerResolved: false,
        sessionStarted: false,
        vpnActive: false,
        limited: false,
      }).reason,
    ).toBe('generic')
  })

  it('never makes a router change the primary path', () => {
    for (const reason of [true, false]) {
      const advice = sessionFailureAdvice({
        peerResolved: reason,
        sessionStarted: false,
        vpnActive: reason,
        limited: reason,
      })
      expect(advice.routerChangeIsFootnote).toBe(true)
    }
  })
})

describe('network change and flapping (DISC-049)', () => {
  const now = 1_800_000_000_000

  it('does not pause for a few ordinary changes', () => {
    const state = flapState([now - 40_000, now - 20_000, now - 1_000], now)
    expect(state.paused).toBe(false)
    expect(state.resumeAt).toBeNull()
    expect(state.changesInWindow).toBe(3)
  })

  it('pauses scanning for two minutes when the network flaps', () => {
    const times = [now - 50_000, now - 30_000, now - 10_000, now - 1_000]
    const state = flapState(times, now)
    expect(state.paused).toBe(true)
    expect(state.resumeAt).toBe(now - 1_000 + NETWORK_FLAP_PAUSE_MS)
    // The pause ends on its own.
    expect(flapState(times, now + NETWORK_FLAP_PAUSE_MS).paused).toBe(false)
  })

  it('ignores changes older than the window', () => {
    const times = [now - 120_000, now - 90_000, now - 70_000, now - 65_000, now - 1_000]
    expect(recentNetworkChanges(times, now)).toHaveLength(1)
    expect(flapState(times, now).paused).toBe(false)
  })
})

describe('bind addresses (DISC-046 rule 3)', () => {
  it('accepts the private LAN, link-local and IPv6 local ranges', () => {
    for (const address of [
      '10.1.2.3',
      '172.16.4.5',
      '172.31.255.1',
      '192.168.1.20',
      '169.254.3.9',
    ]) {
      expect(isLinkLocalBindAddress(address)).toBe(true)
    }
    for (const address of ['fe80::1', 'fd12:3456::1', 'fc00::9', '::1']) {
      expect(isLinkLocalBindAddress(address)).toBe(true)
    }
  })

  it('refuses public and tunnel ranges, so local traffic never rides a VPN', () => {
    for (const address of ['8.8.8.8', '172.32.0.1', '100.64.0.7', '2001:db8::1', '', 'nope']) {
      expect(isLinkLocalBindAddress(address)).toBe(false)
    }
  })
})
