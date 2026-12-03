import { describe, expect, it } from 'vitest'
import {
  TOGGLE_SPECS,
  TOGGLES,
  applySignalChange,
  planReset,
  portableSettings,
  resolveAll,
  resolveToggle,
} from '../src/a11y/settings'

describe('accessibility settings (A11-002)', () => {
  const spec = TOGGLE_SPECS.find((s) => s.id === 'motion')!

  it('resolves explicit, then the OS signal, then the default', () => {
    expect(resolveToggle({ spec, stored: true, signal: false, platform: 'web' })).toEqual({
      id: 'motion',
      value: true,
      source: 'explicit',
    })
    expect(resolveToggle({ spec, stored: null, signal: false, platform: 'web' })).toEqual({
      id: 'motion',
      value: false,
      source: 'signal',
    })
    expect(resolveToggle({ spec, stored: null, signal: null, platform: 'web' })).toEqual({
      id: 'motion',
      value: true,
      source: 'default',
    })
  })

  it('gives every toggle a spec with a default and a portability flag', () => {
    for (const id of TOGGLES) {
      const s = TOGGLE_SPECS.find((x) => x.id === id)
      expect(s).toBeDefined()
      expect(typeof s!.fallback).toBe('boolean')
      expect(typeof s!.portable).toBe('boolean')
    }
    expect(TOGGLE_SPECS.find((s) => s.id === 'srHints')!.portable).toBe(false)
  })

  it('keeps an explicit value when the OS signal changes', () => {
    const before = resolveAll({
      stored: { motion: true },
      signals: { motion: true },
      platform: 'web',
    })
    const after = applySignalChange(
      { stored: { motion: true }, signals: { motion: true }, platform: 'web' },
      'motion',
      false,
    )
    expect(before.find((t) => t.id === 'motion')).toMatchObject({ value: true, source: 'explicit' })
    expect(after.find((t) => t.id === 'motion')).toMatchObject({ value: true, source: 'explicit' })
  })

  it('follows a live signal when nothing is stored', () => {
    const after = applySignalChange(
      { stored: {}, signals: { motion: true }, platform: 'web' },
      'motion',
      false,
    )
    expect(after.find((t) => t.id === 'motion')).toMatchObject({ value: false, source: 'signal' })
  })

  it('sends only the portable toggles with the account', () => {
    expect(portableSettings({ motion: false, srHints: false, textScale: true })).toEqual({
      motion: false,
    })
  })

  it('renders a toggle disabled with its reason where the platform cannot do it', () => {
    const limited = { ...spec, unsupported: { android: 'no system motion setting' } }
    const r = resolveToggle({ spec: limited, stored: true, signal: null, platform: 'android' })
    expect(r).toMatchObject({ value: spec.fallback, disabled: 'no system motion setting' })
  })

  it('lists what a reset will change', () => {
    const plan = planReset({
      stored: { motion: false, contrast: true },
      signals: {},
      platform: 'web',
    })
    expect(plan.changes).toContainEqual({ id: 'motion', from: false, to: true })
    expect(plan.changes.some((c) => c.id === 'captions')).toBe(false)
  })
})
