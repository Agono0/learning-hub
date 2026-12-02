/** Section reset plans (SET-005): only what differs, with from and to. */
import { describe, expect, it } from 'vitest'
import { defineRegistry, type SettingDef, type SettingValue } from '../src/settings/registry'
import { sameValue, sectionResetPlan } from '../src/settings/reset'

const def = (id: string, section: 'study' | 'appearance', value: SettingValue): SettingDef =>
  ({
    id,
    section,
    labelKey: `label.${id}`,
    descriptionKey: `desc.${id}`,
    type: Array.isArray(value)
      ? 'string-list'
      : typeof value === 'boolean'
        ? 'boolean'
        : typeof value === 'number'
          ? 'number'
          : 'string',
    default: value,
    scope: 'account',
    apply: 'live',
  }) as SettingDef

const registry = defineRegistry([
  def('study.cap', 'study', 100),
  def('study.new', 'study', 20),
  def('study.tags', 'study', ['a', 'b']),
  def('appearance.width', 'appearance', 'wide'),
])

describe('a section reset plan', () => {
  it('lists only the settings that differ from their default', () => {
    const stored: Record<string, SettingValue> = { 'study.cap': 250, 'study.new': 20 }
    const plan = sectionResetPlan(registry, 'study', (d) => stored[d.id] ?? d.default)
    expect(plan.entries.map((e) => e.id)).toEqual(['study.cap'])
    expect(plan.count).toBe(1)
    expect(plan.entries[0]).toMatchObject({ from: 250, to: 100 })
  })

  it('is empty when the section already matches its defaults, so no button is offered', () => {
    const plan = sectionResetPlan(registry, 'appearance', (d) => d.default)
    expect(plan).toEqual({ section: 'appearance', entries: [], count: 0 })
  })

  it('never includes another section', () => {
    const stored: Record<string, SettingValue> = { 'appearance.width': 'narrow' }
    const plan = sectionResetPlan(registry, 'study', (d) => stored[d.id] ?? d.default)
    expect(plan.entries).toEqual([])
  })

  it('treats a list setting as changed when its members differ', () => {
    const stored: Record<string, SettingValue> = { 'study.tags': ['a', 'c'] }
    const plan = sectionResetPlan(registry, 'study', (d) => stored[d.id] ?? d.default)
    expect(plan.entries.map((e) => e.id)).toEqual(['study.tags'])
    expect(plan.entries[0]!.to).toEqual(['a', 'b'])
  })

  it('sorts by id so the confirm reads in a stable order', () => {
    const stored: Record<string, SettingValue> = { 'study.new': 5, 'study.cap': 7 }
    const plan = sectionResetPlan(registry, 'study', (d) => stored[d.id] ?? d.default)
    expect(plan.entries.map((e) => e.id)).toEqual(['study.cap', 'study.new'])
  })
})

describe('value equality', () => {
  it('compares lists member by member', () => {
    expect(sameValue(['a', 'b'], ['a', 'b'])).toBe(true)
    expect(sameValue(['a', 'b'], ['b', 'a'])).toBe(false)
    expect(sameValue(['a'], ['a', 'b'])).toBe(false)
  })

  it('compares scalars by value', () => {
    expect(sameValue(1, 1)).toBe(true)
    expect(sameValue('wide', 'narrow')).toBe(false)
    expect(sameValue(true, false)).toBe(false)
  })
})
