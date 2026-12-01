import { describe, expect, it } from 'vitest'
import {
  ANDROID_OTA_REVALIDATION,
  ANDROID_SPECIAL_ACCESS,
  IOS_UPGRADE_REVALIDATION,
  IOS_UPGRADE_RESETS_VERIFIED,
  LINUX_UPGRADE_REPROBE,
  educationShowsOnce,
  installFormatSurvivalDocumented,
  keychainSurvivesUpgrade,
  lapsedLocalNetworkOutcome,
  limitedFeaturesListed,
  limitedGrantPlan,
  managedDeferralGuidanceDocumented,
  matrixDiscrepancyBlocksRelease,
  matrixReviewInReleaseChecklist,
  missingSecretServiceOutcome,
  otaDiscoverySmoke,
  permissionEducation,
  permissionMatrixRow,
  permissionMatrixRowComplete,
  permissionsSyncAcrossDevices,
  specialAccessPlan,
  syncPauseScope,
  upgradeCommunication,
  upgradePromptAllowed,
  upgradeSurvivalRecord,
  windowsUpdateIssue,
  workProfileRevalidates,
} from '../src/platform-upgrade-permissions'

describe('iOS upgrade revalidation (PLAT-498)', () => {
  it('revalidates the permissions an upgrade can reset (rule 1)', () => {
    expect(IOS_UPGRADE_REVALIDATION).toEqual(['local-network', 'notifications'])
    expect(IOS_UPGRADE_RESETS_VERIFIED).toBe(false)
  })

  it('pauses discovery with a banner when local network lapsed (rule 2)', () => {
    expect(lapsedLocalNetworkOutcome()).toBe('paused-with-banner')
  })

  it('keeps keychain items across the upgrade (rule 3)', () => {
    expect(keychainSurvivesUpgrade()).toBe(true)
  })
})

describe('Android OTA revalidation (PLAT-499)', () => {
  it('re-reads battery exemption and notifications (rule 1)', () => {
    expect(ANDROID_OTA_REVALIDATION).toEqual(['battery-exemption', 'notifications'])
  })

  it('reruns the discovery smoke test silently and logs it (rule 2)', () => {
    expect(otaDiscoverySmoke()).toEqual({ rerun: true, logged: true })
  })

  it('revalidates work profile and dual-app states (rule 3)', () => {
    expect(workProfileRevalidates()).toBe(true)
  })
})

describe('Linux distro upgrade survival (PLAT-500)', () => {
  it('re-probes portals, theme engines and the secret service (rule 1)', () => {
    expect(LINUX_UPGRADE_REPROBE).toEqual(['portals', 'theme-engines', 'secret-service'])
  })

  it('falls back and tells the user once when the secret service is gone (rule 2)', () => {
    expect(missingSecretServiceOutcome()).toEqual({ fallback: 'documented', notify: 'once' })
  })

  it('documents install-format survival differences (rule 3)', () => {
    expect(installFormatSurvivalDocumented()).toBe(true)
  })
})

describe('Partial and limited grants (PLAT-731)', () => {
  it('adapts copy and caps nagging at one per version (rules 1 and 2)', () => {
    expect(limitedGrantPlan('limited')).toEqual({ scope: 'limited', adaptCopy: true, nagBudget: 1 })
    expect(limitedGrantPlan('full')).toEqual({ scope: 'full', adaptCopy: false, nagBudget: 0 })
  })

  it('prompts for the full grant only at the moment of need (rule 4)', () => {
    expect(upgradePromptAllowed('limited', true)).toBe(true)
    expect(upgradePromptAllowed('limited', false)).toBe(false)
    expect(upgradePromptAllowed('full', true)).toBe(false)
  })
})

describe('Special access permissions (PLAT-734)', () => {
  it('explains through a settings deep link and works reduced when denied (rules 1 and 2)', () => {
    expect(ANDROID_SPECIAL_ACCESS).toEqual(['exact-alarms', 'battery-exemption', 'overlay'])
    expect(specialAccessPlan(true)).toEqual({ deepLinkExplanation: true, capability: 'full' })
    expect(specialAccessPlan(false)).toEqual({ deepLinkExplanation: true, capability: 'reduced' })
  })
})

describe('Permission education (PLAT-735)', () => {
  it('names the feature and the exact data, and is skippable (rules 1 and 4)', () => {
    expect(permissionEducation('local sync', ['local network'])).toEqual({
      feature: 'local sync',
      dataUsed: ['local network'],
      skippable: true,
    })
  })

  it('shows once unless the user asks again (rule 2)', () => {
    expect(educationShowsOnce(false, false)).toBe(true)
    expect(educationShowsOnce(true, false)).toBe(false)
    expect(educationShowsOnce(true, true)).toBe(true)
  })
})

describe('Cross-device permission consistency (PLAT-736)', () => {
  it('never syncs permission state between devices (rule 1)', () => {
    expect(permissionsSyncAcrossDevices()).toBe(false)
    expect(limitedFeaturesListed()).toBe(true)
  })

  it('pauses only the gated data class (rule 4)', () => {
    expect(syncPauseScope('denied')).toBe('gated-class-only')
    expect(syncPauseScope('full')).toBe('none')
  })
})

describe('Permission matrix documentation (PLAT-737)', () => {
  const row = permissionMatrixRow({
    permission: 'notifications',
    purpose: 'reminders',
    prompts: ['first reminder'],
    denialImpact: 'in-app badges only',
    revocation: 'badges stop on next launch',
  })

  it('documents every field (rule 1)', () => {
    expect(permissionMatrixRowComplete(row)).toBe(true)
    expect(permissionMatrixRowComplete({ ...row, revocation: ' ' })).toBe(false)
  })

  it('reviews the matrix each release and blocks on a discrepancy (rules 3 and 4)', () => {
    expect(matrixReviewInReleaseChecklist()).toBe(true)
    expect(matrixDiscrepancyBlocksRelease(true)).toBe(true)
  })
})

describe('Upgrade communication and metrics (PLAT-854, PLAT-856, PLAT-857)', () => {
  it('publishes known issues with tested versions and one notice budget (rules 1 to 3)', () => {
    expect(upgradeCommunication(['tray flicker'], ['iOS 18.1'])).toEqual({
      knownIssues: ['tray flicker'],
      testedVersions: ['iOS 18.1'],
      fatigueBudget: 1,
    })
  })

  it('records a known issue against the Windows update id (PLAT-856 rule 2)', () => {
    expect(windowsUpdateIssue('KB5034441', 'tray icon missing')).toEqual({
      updateId: 'KB5034441',
      issue: 'tray icon missing',
    })
    expect(managedDeferralGuidanceDocumented()).toBe(true)
  })

  it('records survival per area (PLAT-857)', () => {
    expect(upgradeSurvivalRecord('local sync', false)).toEqual({
      area: 'local sync',
      survived: false,
    })
  })
})
