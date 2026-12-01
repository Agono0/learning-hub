import { describe, expect, it } from 'vitest'
import {
  BETA_TRIAGE_CADENCE,
  SWEEP_AREAS,
  SWEEP_BUDGET_MS,
  expectedResetPreAnnounces,
  incompatibleRollbackGuidance,
  osDowngradePolicy,
  osUpgradeChangesVaultFormat,
  osUpgradeTouchesVault,
  permissionResetAction,
  protocolHandlerRecovery,
  rollbackOpenAllowed,
  sweepBlocksFirstPaint,
  sweepNotice,
  sweepResultContainsPersonalData,
  updaterAutoDowngrades,
  writeCompatible,
} from '../src/platform-os-upgrades'

describe('revalidation sweep', () => {
  it('covers every area within budget without blocking paint (PLAT-502, PLAT-850)', () => {
    expect(SWEEP_AREAS).toContain('permissions')
    expect(SWEEP_AREAS).toContain('data-integrity')
    expect(SWEEP_AREAS).toHaveLength(6)
    expect(SWEEP_BUDGET_MS).toBe(2000)
    expect(sweepBlocksFirstPaint()).toBe(false)
  })

  it('consolidates failures into one notice with no personal data (PLAT-502 rules 2-3)', () => {
    expect(sweepNotice(0)).toBe('none')
    expect(sweepNotice(3)).toBe('one-consolidated')
    expect(sweepResultContainsPersonalData()).toBe(false)
  })

  it('re-registers removed protocol handlers silently and never touches the vault (PLAT-496)', () => {
    expect(protocolHandlerRecovery()).toBe('silent-reregister')
    expect(osUpgradeTouchesVault()).toBe(false)
    expect(permissionResetAction()).toBe('re-prompt-with-education')
  })
})

describe('format and rollback', () => {
  it('keeps vault formats stable across OS upgrades (PLAT-503, PLAT-851)', () => {
    expect(osUpgradeChangesVaultFormat()).toBe(false)
    expect(writeCompatible(3, 3)).toBe(true)
    expect(writeCompatible(4, 3)).toBe(false)
  })

  it('treats OS downgrades as unsupported and never auto-downgrades (PLAT-504)', () => {
    expect(osDowngradePolicy()).toBe('unsupported-neutral')
    expect(updaterAutoDowngrades()).toBe(false)
    expect(rollbackOpenAllowed(2, 3)).toBe(true)
    expect(rollbackOpenAllowed(4, 3)).toBe(false)
    expect(incompatibleRollbackGuidance()).toBe('export-first')
  })
})

describe('beta watch and resets', () => {
  it('triages beta findings weekly and pre-announces known resets (PLAT-853, PLAT-855)', () => {
    expect(BETA_TRIAGE_CADENCE).toBe('weekly')
    expect(expectedResetPreAnnounces()).toBe(true)
  })
})
