/**
 * The managed-policy section: what the screen writes, what it refuses to write, and what it says the
 * switch does to the code path rather than to the control.
 */
import { describe, expect, it } from 'vitest'
import { decideSettingWrite } from '../src/workspace/settings'
import {
  POLICY_CONTROLLED_FEATURES,
  buildInstallAllowed,
  decideSyncPolicy,
  effectiveUpdateChannel,
  existingDataReadable,
  featureCodePathAllowed,
  managedSettingsLine,
  organizationEndpointAllowed,
  parsePolicyPayload,
  policyApplyTiming,
  policyEffectPoint,
  readManagedUpdatePolicy,
  unenrollSetting,
  updateCheckAllowed,
} from '../src/platform-policy'

const write = (value: unknown) =>
  decideSettingWrite({ key: 'managed.policy', value, currentValue: null, planId: 'pro' })

describe('the managed policy section', () => {
  it('accepts the map the screen sends and refuses one the device would reject', () => {
    expect(write({ 'local-sync.disabled': true, 'update.channel': 'stable' })).toEqual({
      allowed: true,
      reason: null,
      needsConfirmation: false,
    })
    // A boolean where the schema says string: the device rejects it at push time, so the write does.
    const wrongType = write({ 'update.channel': true })
    expect(wrongType.allowed).toBe(false)
    expect(wrongType.reason).toContain('wrong type')
    const unknown = write({ 'telemetry.off': true })
    expect(unknown.allowed).toBe(false)
    expect(unknown.reason).toContain('no key')
    const badChannel = write({ 'update.channel': 'nightly' })
    expect(badChannel.allowed).toBe(false)
  })

  it('says what a switch does to the code path, and when it applies', () => {
    for (const feature of POLICY_CONTROLLED_FEATURES) {
      expect(featureCodePathAllowed(feature, [])).toBe(true)
      expect(featureCodePathAllowed(feature, [feature])).toBe(false)
    }
    expect(policyApplyTiming('local-sync.disabled')).toBe('after-sync-drain')
    expect(policyApplyTiming('export.disabled')).toBe('live')
    expect(existingDataReadable()).toBe(true)
  })

  it('decides sync from the stored map and the network the person is on', () => {
    const values = parsePolicyPayload({ 'sync.managed-networks-only': true }).values
    expect(decideSyncPolicy(values, { managed: false, metered: false })).toEqual({
      syncAllowed: false,
      discoveryAllowed: false,
      reason: 'unmanaged-network',
    })
    expect(decideSyncPolicy(values, { managed: true, metered: true }).syncAllowed).toBe(true)
    const metered = parsePolicyPayload({ 'sync.off-on-metered': true }).values
    expect(decideSyncPolicy(metered, { managed: true, metered: true }).reason).toBe('metered-link')
    expect(decideSyncPolicy({}, { managed: false, metered: true }).syncAllowed).toBe(true)
  })

  it('pins the channel, refuses a beta install, and pauses every check', () => {
    const pinned = readManagedUpdatePolicy({ 'update.channel': 'stable' })
    expect(pinned).toEqual({ channelPinned: true, paused: false })
    expect(effectiveUpdateChannel('beta', pinned)).toBe('stable')
    expect(buildInstallAllowed({ channel: 'beta' }, pinned)).toBe(false)
    expect(buildInstallAllowed({ channel: 'stable' }, pinned)).toBe(true)
    const paused = readManagedUpdatePolicy({ 'update.paused': true })
    expect(updateCheckAllowed(paused)).toBe(false)
    expect(buildInstallAllowed({ channel: 'stable' }, paused)).toBe(false)
    expect(policyEffectPoint()).toBe('next-update-check')
  })

  it('lifts a lock without touching a choice the person made', () => {
    expect(unenrollSetting({ userChose: true, policyForced: true })).toBe('keep-user-value')
    expect(unenrollSetting({ userChose: false, policyForced: true })).toBe('revert-to-default')
    expect(unenrollSetting({ userChose: false, policyForced: false })).toBe('keep')
    expect(managedSettingsLine(true)).toBe('managed-line')
    expect(managedSettingsLine(false)).toBeNull()
    expect(organizationEndpointAllowed()).toBe(false)
  })
})
