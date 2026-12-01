/** @file packages/core/tests/restore.test.ts — putting settings back to their defaults (BIN-007). */
import { describe, expect, it } from 'vitest'
import {
  exportBefore,
  planRestore,
  restoreConfirmation,
  restoreSummary,
  undoRestore,
} from '../src/state/restore'

const defaults: Record<string, string> = { theme: 'system', density: 'cosy', language: 'en' }

describe('planRestore', () => {
  it('changes only the settings that differ, and says how many', () => {
    const current = { theme: 'dark', density: 'cosy', language: 'ar' }
    const plan = planRestore(current, defaults)
    expect(plan.changed.sort()).toEqual(['language', 'theme'])
    expect(plan.writes).toEqual({ theme: 'system', language: 'en' })
    expect(restoreSummary(plan)).toEqual({ key: 'a16.state.restoreDone', params: { changed: 2 } })
  })

  it('reports nothing changed on a second restore, and writes nothing', () => {
    const plan = planRestore({ ...defaults }, defaults)
    expect(plan.changed).toEqual([])
    expect(plan.writes).toEqual({})
    expect(restoreConfirmation(plan).params.changed).toBe(0)
  })

  it('counts three changed settings out of forty', () => {
    const current: Record<string, string> = {}
    for (let i = 0; i < 40; i++) current[`k${i}`] = 'default'
    const manyDefaults: Record<string, string> = {}
    for (let i = 0; i < 40; i++) manyDefaults[`k${i}`] = 'default'
    current.k1 = 'changed'
    current.k7 = 'changed'
    current.k39 = 'changed'
    expect(planRestore(current, manyDefaults).changed).toHaveLength(3)
  })
})

describe('undo and export', () => {
  it('undoes the restore from the snapshot', () => {
    const current = { theme: 'dark', density: 'cosy', language: 'ar' }
    const plan = planRestore(current, defaults)
    expect(undoRestore(plan)).toEqual(current)
  })

  it('exports the current values before the restore', () => {
    const current = { theme: 'dark', density: 'cosy', language: 'ar' }
    const exported = JSON.parse(exportBefore(planRestore(current, defaults)))
    expect(exported.theme).toBe('dark')
  })

  it('does not mutate the values it was given', () => {
    const current = { theme: 'dark' }
    planRestore(current, defaults)
    expect(current.theme).toBe('dark')
  })
})
