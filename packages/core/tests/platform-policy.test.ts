import { describe, expect, it } from 'vitest'
import {
  POLICY_CONTROLLED_FEATURES,
  POLICY_SCHEMA,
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
  policyEventFields,
  readManagedUpdatePolicy,
  resolveBooleanConflict,
  unenrollSetting,
  updateCheckAllowed,
} from '../src/platform-policy'

describe('controlled features', () => {
  it('switches the v1 feature set independently (PLAT-272 rule 1)', () => {
    expect(POLICY_CONTROLLED_FEATURES).toEqual(['local-sync', 'export', 'diagnostics-export'])
    expect(featureCodePathAllowed('export', ['local-sync'])).toBe(true)
    expect(featureCodePathAllowed('export', ['export'])).toBe(false)
  })

  it('keeps existing data readable when a feature is disabled (PLAT-272 rule 3)', () => {
    expect(existingDataReadable()).toBe(true)
  })
})

describe('policy parsing', () => {
  it('accepts well-typed known keys and ignores unknown ones silently (PLAT-618 rule 3)', () => {
    const result = parsePolicyPayload({ 'export.disabled': true, 'unknown.key': 42 })
    expect(result.values).toEqual({ 'export.disabled': true })
    expect(result.rejected).toEqual([])
  })

  it('rejects malformed values, type mismatches included (PLAT-618 rules 1 and 2)', () => {
    const result = parsePolicyPayload({
      'export.disabled': 'yes',
      'update.paused': 1,
      'update.channel': 'beta',
    })
    expect(result.values).toEqual({ 'update.channel': 'beta' })
    expect(result.rejected.sort()).toEqual(['export.disabled', 'update.paused'])
  })

  it('declares a schema with defaults for every key', () => {
    for (const key of [
      'local-sync.disabled',
      'export.disabled',
      'diagnostics-export.disabled',
      'update.channel',
      'update.paused',
      'sync.managed-networks-only',
      'sync.off-on-metered',
    ]) {
      expect(POLICY_SCHEMA[key]).toBeDefined()
    }
  })
})

describe('conflicts and timing', () => {
  it('resolves ambiguous conflicts to the more restrictive value (PLAT-619 rule 2)', () => {
    expect(resolveBooleanConflict(true, false)).toEqual({ value: true, conflict: true })
    expect(resolveBooleanConflict(false, false)).toEqual({ value: false, conflict: false })
    expect(resolveBooleanConflict(undefined, true)).toEqual({ value: true, conflict: false })
    expect(resolveBooleanConflict(undefined, undefined)).toEqual({
      value: undefined,
      conflict: false,
    })
  })

  it('applies sync policy after a drain, disruptive policy at a safe boundary (PLAT-620)', () => {
    expect(policyApplyTiming('local-sync.disabled')).toBe('after-sync-drain')
    expect(policyApplyTiming('sync.off-on-metered')).toBe('after-sync-drain')
    expect(policyApplyTiming('sign-out.enforced')).toBe('next-safe-boundary')
    expect(policyApplyTiming('export.disabled')).toBe('live')
  })

  it('logs policy events with keys only (PLAT-620 rule 4)', () => {
    expect(policyEventFields()).toEqual(['key', 'action', 'at'])
  })
})

describe('sync policy', () => {
  const managedWifi = { managed: true, metered: false }

  it('disables sync and discovery together (PLAT-624 rules 1 and 2)', () => {
    expect(decideSyncPolicy({ 'local-sync.disabled': true }, managedWifi)).toEqual({
      syncAllowed: false,
      discoveryAllowed: false,
      reason: 'disabled',
    })
  })

  it('restricts to managed networks and metered links (PLAT-624 rule 1)', () => {
    expect(
      decideSyncPolicy({ 'sync.managed-networks-only': true }, { managed: false, metered: false }),
    ).toEqual({
      syncAllowed: false,
      discoveryAllowed: false,
      reason: 'unmanaged-network',
    })
    expect(decideSyncPolicy({ 'sync.managed-networks-only': true }, managedWifi).syncAllowed).toBe(
      true,
    )
    expect(
      decideSyncPolicy({ 'sync.off-on-metered': true }, { managed: true, metered: true }),
    ).toEqual({
      syncAllowed: false,
      discoveryAllowed: true,
      reason: 'metered-link',
    })
    expect(decideSyncPolicy({}, managedWifi)).toEqual({
      syncAllowed: true,
      discoveryAllowed: true,
      reason: null,
    })
  })
})

describe('update policy', () => {
  it('pins the channel to stable and refuses beta even when the user opts in (PLAT-271 rule 3)', () => {
    const pinned = { channelPinned: true, paused: false }
    expect(effectiveUpdateChannel('beta', pinned)).toBe('stable')
    expect(effectiveUpdateChannel('beta', { channelPinned: false, paused: false })).toBe('beta')
    expect(buildInstallAllowed({ channel: 'beta' }, pinned)).toBe(false)
    expect(buildInstallAllowed({ channel: 'stable' }, pinned)).toBe(true)
  })

  it('pauses checks and installs under a managed pause (PLAT-271 rule 1)', () => {
    const paused = { channelPinned: false, paused: true }
    expect(updateCheckAllowed(paused)).toBe(false)
    expect(buildInstallAllowed({ channel: 'stable' }, paused)).toBe(false)
  })

  it('reads policy from parsed values and applies without restart (PLAT-271 rule 2)', () => {
    expect(readManagedUpdatePolicy({ 'update.channel': 'stable', 'update.paused': true })).toEqual({
      channelPinned: true,
      paused: true,
    })
    expect(readManagedUpdatePolicy({})).toEqual({ channelPinned: false, paused: false })
    expect(policyEffectPoint()).toBe('next-update-check')
  })
})

describe('unenrollment and audit', () => {
  it('lifts locks without touching user choices (PLAT-623 rules 1 and 2)', () => {
    expect(unenrollSetting({ userChose: true, policyForced: true })).toBe('keep-user-value')
    expect(unenrollSetting({ userChose: false, policyForced: true })).toBe('revert-to-default')
    expect(unenrollSetting({ userChose: false, policyForced: false })).toBe('keep')
  })

  it('shows the managed line and never calls an organization endpoint (PLAT-270, PLAT-273)', () => {
    expect(managedSettingsLine(true)).toBe('managed-line')
    expect(managedSettingsLine(false)).toBeNull()
    expect(organizationEndpointAllowed()).toBe(false)
  })
})
