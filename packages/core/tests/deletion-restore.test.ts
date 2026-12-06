/**
 * A backup that still holds deleted data (spec 22.17, REL-1906): the statement is generated from the
 * configured window, a restore re-applies the registry, and a restore that cannot is refused with
 * the accounts named.
 */
import { describe, expect, it } from 'vitest'

import {
  DEFAULT_BACKUP_WINDOW_DAYS,
  backupStatement,
  currentBackupGeneration,
  noLegalHoldStatement,
  restorePlan,
} from '../src/deletion/restore'

describe('REL-1906 a backup that still holds deleted data', () => {
  it('states the window it is given, so the sentence cannot drift from the setting', () => {
    expect(backupStatement(14)).toContain('14 days')
    expect(backupStatement(90)).toContain('90 days')
    expect(backupStatement(14)).not.toContain('30 days')
    expect(DEFAULT_BACKUP_WINDOW_DAYS).toBe(30)
    expect(() => backupStatement(0)).toThrow()
  })

  it('re-applies the registry for every restored account whose deletion completed', () => {
    const plan = restorePlan({
      backupGeneration: '2026-12-01',
      completed: [
        { accountRef: 'anon-a', completedAt: '2026-12-02T00:00:00.000Z', backupGeneration: 'none' },
      ],
      restoredAccounts: ['anon-a', 'anon-b'],
      supportedRegistryVersion: 'v1',
      registryVersion: 'v1',
    })
    expect(plan.reapply).toEqual(['anon-a'])
    expect(plan.refused).toEqual([])
  })

  it('refuses the whole restore when it cannot re-apply, and names the accounts', () => {
    const plan = restorePlan({
      backupGeneration: '2026-12-01',
      completed: [
        { accountRef: 'anon-a', completedAt: '2026-12-02T00:00:00.000Z', backupGeneration: 'none' },
        { accountRef: 'anon-c', completedAt: '2026-12-02T00:00:00.000Z', backupGeneration: 'none' },
      ],
      restoredAccounts: ['anon-a', 'anon-b', 'anon-c'],
      supportedRegistryVersion: 'v1',
      registryVersion: 'v2',
    })
    expect(plan.reapply).toEqual([])
    expect(plan.refused).toEqual(['anon-a', 'anon-c'])
    expect(plan.refusal).toContain('refused')
    expect(plan.refusal).toContain('2')
  })

  it('does nothing when no restored account had a deletion', () => {
    const plan = restorePlan({
      backupGeneration: '2026-12-01',
      completed: [],
      restoredAccounts: ['anon-b'],
      supportedRegistryVersion: 'v1',
      registryVersion: 'v2',
    })
    expect(plan).toEqual({ reapply: [], refused: [] })
  })

  it('records the generation that was current, so a later restore can be checked against it', () => {
    expect(
      currentBackupGeneration(['2026-12-01', '2026-12-03', '2026-12-09'], '2026-12-05T00:00:00Z'),
    ).toBe('2026-12-03')
    expect(currentBackupGeneration([], '2026-12-05T00:00:00Z')).toBe('none')
  })

  it('states that this release has no legal-hold exception', () => {
    expect(noLegalHoldStatement(30)).toContain('no legal-hold exception')
    expect(noLegalHoldStatement(30)).toContain('30')
  })
})
