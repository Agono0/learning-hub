/**
 * Apple local network privilege (spec 26, DISC-026 to DISC-030): the three
 * states, the operation matrix that decides what waits, the declarations, the
 * Multipeer banner and the platform edge cases.
 */
import { describe, expect, it } from 'vitest'
import {
  MULTIPEER_BANNER_THRESHOLD,
  OPERATIONS_REQUIRING_PRIVILEGE,
  SYNC_BONJOUR_SERVICE,
  SYNC_BONJOUR_TYPE,
  appleDeclarations,
  bonjourServiceEntry,
  declaredServiceMatches,
  discoveryStartRefusal,
  localNetworkDecision,
  multipeerBannerDue,
  operationAllowedBeforeGrant,
  operationNeedsPrivilege,
  privilegeIsPerUser,
  simulatorSupportsLocalNetworkPrivacy,
  type AppleDiscoveryContext,
  type LocalNetworkOperation,
} from '../src'

const context = (over: Partial<AppleDiscoveryContext> = {}): AppleDiscoveryContext => ({
  platform: 'ios',
  isAppClip: false,
  isExtension: false,
  isSimulator: false,
  sharedIpad: false,
  ...over,
})

describe('privilege decisions (DISC-026)', () => {
  it('allows everything once granted', () => {
    expect(
      localNetworkDecision({ privilege: 'allowed', foreground: true, operation: 'bonjour-browse' }),
    ).toEqual({
      allowed: true,
      reason: null,
      promptNow: false,
      settingsDeepLink: false,
      retryable: false,
    })
  })

  it('prompts on the first foreground operation, and a blocked call is retryable (rule 4)', () => {
    const decision = localNetworkDecision({
      privilege: 'undetermined',
      foreground: true,
      operation: 'bonjour-browse',
    })
    expect(decision).toMatchObject({
      allowed: false,
      reason: 'waiting-for-prompt',
      promptNow: true,
      retryable: true,
    })
  })

  it('never consumes the prompt from a background context (rule 7)', () => {
    const decision = localNetworkDecision({
      privilege: 'undetermined',
      foreground: false,
      operation: 'bonjour-register',
    })
    expect(decision).toMatchObject({
      allowed: false,
      reason: 'background-while-undetermined',
      promptNow: false,
      retryable: true,
    })
  })

  it('lands on a denied state with the Settings path (rule 3)', () => {
    const decision = localNetworkDecision({
      privilege: 'denied',
      foreground: true,
      operation: 'tcp-outgoing',
    })
    expect(decision).toMatchObject({ allowed: false, reason: 'denied', settingsDeepLink: true })
  })

  it('keeps inbound-only operations working before the grant (DISC-028 rule 6)', () => {
    for (const operation of ['tcp-listen', 'tcp-accept', 'udp-unicast-receive'] as const) {
      expect(
        localNetworkDecision({ privilege: 'undetermined', foreground: true, operation }),
      ).toMatchObject({ allowed: true, promptNow: false })
    }
  })
})

describe('operation matrix (DISC-028)', () => {
  it('requires the privilege for every outbound, resolve and Bonjour row', () => {
    for (const operation of OPERATIONS_REQUIRING_PRIVILEGE) {
      expect(operationNeedsPrivilege(operation)).toBe(true)
      expect(operationAllowedBeforeGrant(operation)).toBe(false)
    }
  })

  it('exempts listening, accepting, inbound unicast and public resolution', () => {
    const exempt: LocalNetworkOperation[] = [
      'tcp-listen',
      'tcp-accept',
      'udp-unicast-receive',
      'resolve-public-name',
    ]
    for (const operation of exempt) {
      expect(operationNeedsPrivilege(operation)).toBe(false)
      expect(operationAllowedBeforeGrant(operation)).toBe(true)
    }
  })
})

describe('declarations (DISC-027, DISC-029 rule 1)', () => {
  it('declares the usage description and only the app service type', () => {
    expect(appleDeclarations('ios')).toEqual({
      usageDescriptionKey: 'NSLocalNetworkUsageDescription',
      bonjourServices: [SYNC_BONJOUR_SERVICE],
      requiresMulticastEntitlement: true,
    })
    expect(appleDeclarations('macos').requiresMulticastEntitlement).toBe(false)
    expect(appleDeclarations('visionos').requiresMulticastEntitlement).toBe(true)
  })

  it('normalizes the initializer type into the plist entry', () => {
    expect(bonjourServiceEntry(SYNC_BONJOUR_TYPE)).toBe(SYNC_BONJOUR_SERVICE)
    expect(bonjourServiceEntry('_learninghub-sync')).toBe(SYNC_BONJOUR_SERVICE)
    expect(bonjourServiceEntry(' learninghub-sync._tcp ')).toBe(SYNC_BONJOUR_SERVICE)
  })

  it('matches byte for byte, so a near miss is a failure (acceptance 1)', () => {
    expect(declaredServiceMatches([SYNC_BONJOUR_SERVICE], SYNC_BONJOUR_TYPE)).toBe(true)
    expect(declaredServiceMatches(['_learninghub._tcp'], SYNC_BONJOUR_TYPE)).toBe(false)
    expect(declaredServiceMatches(['learninghub-sync'], SYNC_BONJOUR_TYPE)).toBe(false)
    expect(declaredServiceMatches([], SYNC_BONJOUR_TYPE)).toBe(false)
  })
})

describe('multipeer banner (DISC-029 rule 5)', () => {
  it('appears only with peers visible and three failures in a row', () => {
    expect(
      multipeerBannerDue({
        peersFound: true,
        consecutiveFailedSessions: MULTIPEER_BANNER_THRESHOLD,
      }),
    ).toBe(true)
    expect(
      multipeerBannerDue({
        peersFound: true,
        consecutiveFailedSessions: MULTIPEER_BANNER_THRESHOLD - 1,
      }),
    ).toBe(false)
    expect(multipeerBannerDue({ peersFound: false, consecutiveFailedSessions: 99 })).toBe(false)
  })
})

describe('platform edge cases (DISC-030)', () => {
  it('refuses discovery in an App Clip and in an extension', () => {
    expect(discoveryStartRefusal(context({ isAppClip: true }))).toBe('app-clip')
    expect(discoveryStartRefusal(context({ isExtension: true }))).toBe('extension')
    expect(discoveryStartRefusal(context())).toBeNull()
  })

  it('states that the simulator does not model the privilege', () => {
    expect(simulatorSupportsLocalNetworkPrivacy()).toBe(false)
  })

  it('treats the privilege as per user only on macOS', () => {
    expect(privilegeIsPerUser(context({ platform: 'macos' }))).toBe(true)
    expect(privilegeIsPerUser(context({ platform: 'ios' }))).toBe(false)
    expect(privilegeIsPerUser(context({ platform: 'macos', sharedIpad: true }))).toBe(false)
    expect(privilegeIsPerUser(context({ sharedIpad: true }))).toBe(false)
  })
})
