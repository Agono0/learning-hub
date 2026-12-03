import { describe, expect, it } from 'vitest'
import {
  decideEnable,
  downgradeOver,
  enabledCount,
  type AutomationRule,
} from '../src/plans/automation-limit'

const rules = (...on: boolean[]): AutomationRule[] =>
  on.map((enabled, i) => ({ id: `r${i}`, enabled }))

describe('enable at the cap (ACL-001)', () => {
  it('counts only enabled rules', () => {
    expect(enabledCount(rules(true, false, false, true))).toBe(2)
  })
  it('refuses the enable at the cap and names the count', () => {
    const d = decideEnable(rules(true, true, false), 'r2', 2)
    expect(d).toMatchObject({ allowed: false, count: 2, cap: 2, filter: 'enabled' })
    expect(d.allowed === false && d.message).toMatch(/2 of 2/)
  })
  it('allows a disabled rule to exist beyond the cap and frees a slot at once on disable', () => {
    expect(decideEnable(rules(true, true, false, false, false), 'r2', 3)).toEqual({
      allowed: true,
      countAfter: 3,
    })
    const afterDisable = rules(true, false, false)
    expect(decideEnable(afterDisable, 'r2', 2)).toEqual({ allowed: true, countAfter: 2 })
  })
  it('allows re-enabling an already enabled rule and treats a null cap as unlimited', () => {
    expect(decideEnable(rules(true, true), 'r0', 1)).toEqual({ allowed: true, countAfter: 2 })
    expect(decideEnable(rules(true, true, true), 'r2', null).allowed).toBe(true)
  })
})

describe('a downgrade over the count (ACL-001 rule 4)', () => {
  it('keeps running rules running, refuses new enables and names the number to turn off', () => {
    expect(downgradeOver(rules(true, true, true, false), 1)).toEqual({
      overBy: 2,
      keepRunning: true,
      enablingRefused: true,
      disableToFit: 2,
    })
    expect(downgradeOver(rules(true, false), 3)).toMatchObject({
      overBy: 0,
      enablingRefused: false,
    })
  })
})
