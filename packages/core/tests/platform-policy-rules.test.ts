/**
 * Managed-device policy, exercised as decisions (unit C6, spec 25: PLAT-270 to PLAT-273,
 * PLAT-618 to PLAT-625).
 *
 * Two modules carried every managed-device rule with no behaviour test behind them:
 * `platform-policy/policy.ts` and `platform-policy/updates.ts`. Each case here pins a decision the
 * spec asks for and that nothing else in the tree checks: a disabled feature's code path refuses
 * rather than only hiding its UI, a malformed value is rejected so the last good one stays, an
 * ambiguous conflict resolves to the restrictive value, sync policy waits for a drain instead of
 * tearing down a session, and a pinned update channel refuses beta even when the user opted in.
 */
import { describe, expect, it } from 'vitest'
import {
  POLICY_CONTROLLED_FEATURES,
  POLICY_SCHEMA,
  decideSyncPolicy,
  existingDataReadable,
  featureCodePathAllowed,
  managedSettingsLine,
  organizationEndpointAllowed,
  parsePolicyPayload,
  policyApplyTiming,
  policyEventFields,
  resolveBooleanConflict,
  signOutEnforced,
  unenrollSetting,
} from '../src/platform-policy/policy'
import {
  buildInstallAllowed,
  effectiveUpdateChannel,
  policyEffectPoint,
  readManagedUpdatePolicy,
  updateCheckAllowed,
} from '../src/platform-policy/updates'

describe('a feature an organization switched off', () => {
  it('refuses the code path, not only the control that reaches it', () => {
    expect(featureCodePathAllowed('export', ['export'])).toBe(false)
  })

  it('leaves the other features running', () => {
    expect(featureCodePathAllowed('local-sync', ['export', 'diagnostics-export'])).toBe(true)
  })

  it('runs when nothing is disabled', () => {
    expect(featureCodePathAllowed('diagnostics-export', [])).toBe(true)
  })

  it('keeps data created while the feature was on readable in every state', () => {
    expect(existingDataReadable()).toBe(true)
  })

  it('has a switch for every feature the schema claims to control', () => {
    for (const feature of POLICY_CONTROLLED_FEATURES) {
      expect(POLICY_SCHEMA[`${feature}.disabled`]).toEqual({ type: 'boolean', default: false })
    }
  })
})

describe('a pushed policy payload', () => {
  it('keeps the well-formed values it recognises', () => {
    const { values, rejected } = parsePolicyPayload({
      'local-sync.disabled': true,
      'update.channel': 'stable',
    })

    expect(values).toEqual({ 'local-sync.disabled': true, 'update.channel': 'stable' })
    expect(rejected).toEqual([])
  })

  it('drops a key the schema does not know, without rejecting it', () => {
    const { values, rejected } = parsePolicyPayload({ 'not-a-policy': true })

    expect(values).toEqual({})
    expect(rejected).toEqual([])
  })

  it('rejects a value of the wrong type, so the last good value stays', () => {
    const { values, rejected } = parsePolicyPayload({ 'export.disabled': 'yes' })

    expect(values).toEqual({})
    expect(rejected).toEqual(['export.disabled'])
  })

  it('rejects a string where a boolean belongs and a boolean where a string belongs', () => {
    const { rejected } = parsePolicyPayload({
      'export.disabled': 1,
      'update.channel': true,
    })

    expect(rejected.sort()).toEqual(['export.disabled', 'update.channel'])
  })

  it('names every rejected key, so diagnostics can log the payload rather than its values', () => {
    const { rejected } = parsePolicyPayload({
      'export.disabled': 'on',
      'update.paused': 'on',
      'sync.off-on-metered': false,
    })

    expect(rejected).toEqual(['export.disabled', 'update.paused'])
  })

  it('reports a payload of nothing as nothing, not as a failure', () => {
    expect(parsePolicyPayload({})).toEqual({ values: {}, rejected: [], dropped: [] })
  })
})

describe('two policy sources that disagree', () => {
  it('takes the only value when the other source is silent', () => {
    expect(resolveBooleanConflict(undefined, true)).toEqual({ value: true, conflict: false })
    expect(resolveBooleanConflict(false, undefined)).toEqual({ value: false, conflict: false })
  })

  it('does not call agreement a conflict', () => {
    expect(resolveBooleanConflict(true, true)).toEqual({ value: true, conflict: false })
    expect(resolveBooleanConflict(false, false)).toEqual({ value: false, conflict: false })
  })

  it('resolves an ambiguous conflict to the restrictive value and says so', () => {
    expect(resolveBooleanConflict(false, true)).toEqual({ value: true, conflict: true })
    expect(resolveBooleanConflict(true, false)).toEqual({ value: true, conflict: true })
  })

  it('stays unresolved when neither source says anything', () => {
    expect(resolveBooleanConflict(undefined, undefined)).toEqual({
      value: undefined,
      conflict: false,
    })
  })
})

describe('when a mid-session policy change takes effect', () => {
  it('waits for a sync drain before it changes a sync rule', () => {
    expect(policyApplyTiming('local-sync.disabled')).toBe('after-sync-drain')
    expect(policyApplyTiming('sync.managed-networks-only')).toBe('after-sync-drain')
    expect(policyApplyTiming('sync.off-on-metered')).toBe('after-sync-drain')
  })

  it('waits for the next safe boundary before it signs someone out', () => {
    expect(policyApplyTiming('sign-out.enforced')).toBe('next-safe-boundary')
  })

  it('applies anything else live', () => {
    expect(policyApplyTiming('export.disabled')).toBe('live')
    expect(policyApplyTiming('update.channel')).toBe('live')
  })

  it('logs policy keys and never the values that carried content', () => {
    expect(policyEventFields()).toEqual(['key', 'action', 'at'])
  })
})

describe('sync policy on a managed device', () => {
  it('stops sync and discovery when local sync is disabled', () => {
    expect(
      decideSyncPolicy({ 'local-sync.disabled': true }, { managed: true, metered: false }),
    ).toEqual({ syncAllowed: false, discoveryAllowed: false, reason: 'disabled' })
  })

  it('stops sync and discovery on a network the organization does not manage', () => {
    expect(
      decideSyncPolicy({ 'sync.managed-networks-only': true }, { managed: false, metered: false }),
    ).toEqual({ syncAllowed: false, discoveryAllowed: false, reason: 'unmanaged-network' })
  })

  it('stops sync on a metered link but still lets discovery run', () => {
    expect(
      decideSyncPolicy({ 'sync.off-on-metered': true }, { managed: true, metered: true }),
    ).toEqual({
      syncAllowed: false,
      discoveryAllowed: true,
      reason: 'metered-link',
    })
  })

  it('allows sync on an unmetered managed network', () => {
    expect(
      decideSyncPolicy({ 'sync.off-on-metered': true }, { managed: true, metered: false }),
    ).toEqual({ syncAllowed: true, discoveryAllowed: true, reason: null })
  })

  it('lets a disabled switch outrank a metered link when both apply', () => {
    const decision = decideSyncPolicy(
      { 'local-sync.disabled': true, 'sync.off-on-metered': true },
      { managed: true, metered: true },
    )

    expect(decision.reason).toBe('disabled')
  })

  it('allows everything when no sync rule is set', () => {
    expect(decideSyncPolicy({}, { managed: false, metered: true })).toEqual({
      syncAllowed: true,
      discoveryAllowed: true,
      reason: null,
    })
  })

  it('does not read a disabled switch as enabled when the payload said the string "true"', () => {
    const { values } = parsePolicyPayload({ 'local-sync.disabled': 'true' })

    expect(decideSyncPolicy(values, { managed: true, metered: false }).syncAllowed).toBe(true)
  })
})

describe('a device that leaves the organization', () => {
  it('keeps a value the person chose themselves', () => {
    expect(unenrollSetting({ userChose: true, policyForced: true })).toBe('keep-user-value')
  })

  it('reverts a value policy forced that the person never chose', () => {
    expect(unenrollSetting({ userChose: false, policyForced: true })).toBe('revert-to-default')
  })

  it('leaves alone a setting policy never touched', () => {
    expect(unenrollSetting({ userChose: false, policyForced: false })).toBe('keep')
  })

  it('shows the managed line only on a managed device', () => {
    expect(managedSettingsLine(true)).toBe('managed-line')
    expect(managedSettingsLine(false)).toBeNull()
  })

  it('allows no organization-bound network call in v1', () => {
    expect(organizationEndpointAllowed()).toBe(false)
  })
})

describe('managed update policy', () => {
  it('reads a pinned channel only from the stable value', () => {
    expect(readManagedUpdatePolicy({ 'update.channel': 'stable' })).toEqual({
      channelPinned: true,
      paused: false,
    })
    expect(readManagedUpdatePolicy({ 'update.channel': 'beta' }).channelPinned).toBe(false)
  })

  it('reads paused only from a boolean true, not from the string', () => {
    expect(readManagedUpdatePolicy({ 'update.paused': true }).paused).toBe(true)
    expect(readManagedUpdatePolicy({ 'update.paused': 'true' }).paused).toBe(false)
  })

  it('forces stable under a pin even when the person opted into beta', () => {
    const policy = readManagedUpdatePolicy({ 'update.channel': 'stable' })

    expect(effectiveUpdateChannel('beta', policy)).toBe('stable')
  })

  it("honours the person's choice when no channel is pinned", () => {
    const policy = readManagedUpdatePolicy({})

    expect(effectiveUpdateChannel('beta', policy)).toBe('beta')
  })

  it('runs no update check while updates are paused', () => {
    expect(updateCheckAllowed(readManagedUpdatePolicy({ 'update.paused': true }))).toBe(false)
    expect(updateCheckAllowed(readManagedUpdatePolicy({}))).toBe(true)
  })

  it('installs nothing at all while paused, whatever the build channel', () => {
    const policy = readManagedUpdatePolicy({ 'update.paused': true })

    expect(buildInstallAllowed({ channel: 'stable' }, policy)).toBe(false)
    expect(buildInstallAllowed({ channel: 'beta' }, policy)).toBe(false)
  })

  it('refuses a beta build under a pinned channel', () => {
    const policy = readManagedUpdatePolicy({ 'update.channel': 'stable' })

    expect(buildInstallAllowed({ channel: 'beta' }, policy)).toBe(false)
    expect(buildInstallAllowed({ channel: 'stable' }, policy)).toBe(true)
  })

  it('installs either channel when nothing is pinned or paused', () => {
    const policy = readManagedUpdatePolicy({})

    expect(buildInstallAllowed({ channel: 'beta' }, policy)).toBe(true)
  })

  it('applies a change at the next update check, never a restart', () => {
    expect(policyEffectPoint()).toBe('next-update-check')
  })
})

describe('a pushed sign-out.enforced', () => {
  it('is accepted as a boolean and kept among the values that apply', () => {
    const { values, rejected, dropped } = parsePolicyPayload({ 'sign-out.enforced': true })

    expect(values).toEqual({ 'sign-out.enforced': true })
    expect(rejected).toEqual([])
    expect(dropped).toEqual([])
  })

  it('is enforced, at the next safe boundary rather than mid-session', () => {
    const { values } = parsePolicyPayload({ 'sign-out.enforced': true })

    expect(signOutEnforced(values)).toBe(true)
    expect(policyApplyTiming('sign-out.enforced')).toBe('next-safe-boundary')
  })

  it('is not enforced when the payload turns it off or leaves it out', () => {
    expect(signOutEnforced(parsePolicyPayload({ 'sign-out.enforced': false }).values)).toBe(false)
    expect(signOutEnforced(parsePolicyPayload({}).values)).toBe(false)
  })

  it('is rejected when it is not a boolean, so the last good value keeps enforcing', () => {
    const lastGood = parsePolicyPayload({ 'sign-out.enforced': true }).values
    const { values, rejected } = parsePolicyPayload({ 'sign-out.enforced': 'yes' })

    expect(rejected).toEqual(['sign-out.enforced'])
    expect(signOutEnforced({ ...lastGood, ...values })).toBe(true)
  })
})

describe('a key this build does not carry', () => {
  it('applies nothing and is reported as dropped, not as rejected', () => {
    const { values, rejected, dropped } = parsePolicyPayload({ 'not-a-policy': true })

    expect(values).toEqual({})
    expect(rejected).toEqual([])
    expect(dropped).toEqual(['not-a-policy'])
  })

  it('leaves the keys it does carry applying beside the dropped ones', () => {
    const { values, dropped } = parsePolicyPayload({
      'export.disabled': true,
      'future.switch': 'on',
    })

    expect(values).toEqual({ 'export.disabled': true })
    expect(dropped).toEqual(['future.switch'])
  })
})
