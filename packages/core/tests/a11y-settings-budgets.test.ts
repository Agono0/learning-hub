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
import {
  BUDGETS,
  FAIL_RATIO,
  WARN_RATIO,
  budgetReport,
  checkBudget,
  compare,
} from '../src/perf/budgets'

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

describe('performance budgets (PRF-011)', () => {
  it('gives every row a device class and an enforcing test', () => {
    for (const row of BUDGETS) {
      expect(row.device).toBeTruthy()
      expect(row.enforcingTest).not.toBe('')
      expect(checkBudget(row)).toEqual({ ok: true })
    }
  })

  it('refuses a row with no device, no test, or no owner when unenforced', () => {
    const base = BUDGETS[0]!
    expect(checkBudget({ ...base, device: '' as never })).toEqual({
      ok: false,
      refused: 'missing-device',
    })
    expect(checkBudget({ ...base, enforcingTest: ' ' })).toEqual({
      ok: false,
      refused: 'missing-test',
    })
    expect(checkBudget({ ...base, enforcement: 'unenforced' })).toEqual({
      ok: false,
      refused: 'missing-owner',
    })
    expect(checkBudget({ ...base, enforcement: 'unenforced', owner: 'team' })).toEqual({ ok: true })
  })

  it('fails over 10 percent, warns between 5 and 10, and passes below', () => {
    const row = { ...BUDGETS[0]!, target: 100 }
    expect(compare(row, 100).verdict).toBe('pass')
    expect(compare(row, 100 * (1 + WARN_RATIO)).verdict).toBe('pass')
    expect(compare(row, 106).verdict).toBe('warn')
    expect(compare(row, 100 * (1 + FAIL_RATIO)).verdict).toBe('warn')
    expect(compare(row, 111).verdict).toBe('fail')
    expect(compare(row, 80).over).toBeCloseTo(-0.2)
  })

  it('reports the last result per row and unknown when there is none', () => {
    const report = budgetReport(BUDGETS, { [BUDGETS[0]!.metric]: BUDGETS[0]!.target + 50 })
    expect(report[0]).toEqual({ metric: BUDGETS[0]!.metric, verdict: 'fail' })
    expect(report[1]!.verdict).toBe('unknown')
  })
})
