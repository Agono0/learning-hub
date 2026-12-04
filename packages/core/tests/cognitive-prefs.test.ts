/**
 * Section 6 slice U (SET-3): the four cognitive-load settings are valid registry rows, and the rules
 * that read them behave. Product decision: calm screens are off by default, forgiving input and
 * recent values are on, the step hint is off (owner list, SET-3).
 */
import { describe, expect, it } from 'vitest'
import { defineRegistry } from '../src/settings/registry'
import {
  CALM_SCREENS_ID,
  COGNITIVE_PREFERENCE_DEFS,
  FORGIVING_INPUT_ID,
  REMEMBER_RECENT_ID,
  STEP_HINT_ID,
  stepHint,
  visibleToastIds,
} from '../src/cognitive/preferences-S6-U'
import { en } from '../src/i18n/catalogs/lanes/cognitive-prefs-S6-U'
import { ar } from '../src/i18n/catalogs/lanes/cognitive-prefs-S6-U.ar'

describe('the definitions', () => {
  it('are accepted by the registry, on this device, live', () => {
    const registry = defineRegistry(COGNITIVE_PREFERENCE_DEFS)
    expect(registry.size).toBe(4)
    for (const def of registry.values()) {
      expect(def.scope).toBe('device')
      expect(def.apply).toBe('live')
    }
  })

  it('carry the defaults', () => {
    const byId = new Map(COGNITIVE_PREFERENCE_DEFS.map((d) => [d.id, d.default]))
    expect(byId.get(CALM_SCREENS_ID)).toBe(false)
    expect(byId.get(FORGIVING_INPUT_ID)).toBe(true)
    expect(byId.get(REMEMBER_RECENT_ID)).toBe(true)
    expect(byId.get(STEP_HINT_ID)).toBe(false)
  })

  it('have words in both locales for every key', () => {
    for (const def of COGNITIVE_PREFERENCE_DEFS) {
      for (const key of [def.labelKey, def.descriptionKey]) {
        expect(en[key]).toBeTruthy()
        expect(ar[key]).toBeTruthy()
      }
    }
    expect(Object.keys(ar).sort()).toEqual(Object.keys(en).sort())
  })
})

describe('visibleToastIds (read by the toast host)', () => {
  const held = [
    { id: 1, tone: 'success' as const },
    { id: 2, tone: 'danger' as const },
    { id: 3, tone: 'neutral' as const },
  ]
  it('shows everything when calm screens are off', () => {
    expect(visibleToastIds(held, false)).toEqual([1, 2, 3])
  })
  it('shows one, and a failure goes first, when calm screens are on', () => {
    expect(visibleToastIds(held, true)).toEqual([2])
    expect(visibleToastIds(held.slice(0, 1), true)).toEqual([1])
    expect(visibleToastIds([], true)).toEqual([])
  })
})

describe('stepHint (read by the flow frame)', () => {
  it('says nothing when off, unnamed, unbudgeted or an exception', () => {
    expect(stepHint('capture.note', 2, false)).toBeNull()
    expect(stepHint(undefined, 2, true)).toBeNull()
    expect(stepHint('no.such.task', 2, true)).toBeNull()
    expect(stepHint('account.delete', 6, true)).toBeNull()
  })
  it('reports the budget and whether the flow meets it', () => {
    expect(stepHint('capture.note', 2, true)).toEqual({ budget: 2, met: true })
    expect(stepHint('capture.note', 3, true)).toEqual({ budget: 2, met: false })
  })
})
