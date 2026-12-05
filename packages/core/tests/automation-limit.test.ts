import { describe, expect, it } from 'vitest'
import {
  decideEnable,
  decideEnableForPlan,
  downgradeOver,
  enableCapFromLimit,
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

describe('the cap as the plan gives it (ACL-001, fail closed)', () => {
  it('reads Infinity as the plan saying rules are not capped, and nothing else as unlimited', () => {
    expect(enableCapFromLimit(Infinity)).toEqual({ unreadable: false, cap: null })
    expect(enableCapFromLimit(5)).toEqual({ unreadable: false, cap: 5 })
    expect(enableCapFromLimit(0)).toEqual({ unreadable: false, cap: 0 })
    for (const raw of [undefined, NaN, -1, -Infinity]) {
      expect(enableCapFromLimit(raw)).toEqual({ unreadable: true })
    }
  })
  it('refuses a switch-on when the cap cannot be read, with its own code', () => {
    const d = decideEnableForPlan(rules(true, false), 'r1', { unreadable: true })
    expect(d).toMatchObject({ allowed: false, code: 'limit_unreadable', filter: 'enabled' })
  })
  it('lets an already-enabled rule through an unreadable cap, and names the plan cap code on a refusal', () => {
    expect(decideEnableForPlan(rules(true, false), 'r0', { unreadable: true })).toEqual({
      allowed: true,
      countAfter: 1,
    })
    expect(
      decideEnableForPlan(rules(true, true, false), 'r2', { unreadable: false, cap: 2 }),
    ).toMatchObject({
      allowed: false,
      code: 'automation_limit',
      count: 2,
      cap: 2,
    })
  })
})

describe('a downgrade over the count (ACL-002)', () => {
  it('keeps running rules running, refuses new enables, and names how many to turn off', () => {
    const live = rules(true, true, true, true, false)
    expect(downgradeOver(live, 2)).toEqual({
      overBy: 2,
      keepRunning: true,
      enablingRefused: true,
      disableToFit: 2,
    })
    // The cap after the downgrade refuses the enable at the very same count the preview names.
    expect(decideEnableForPlan(live, 'r4', { unreadable: false, cap: 2 })).toMatchObject({
      allowed: false,
      count: 4,
    })
    // Exactly at the new cap: nothing is over, but a further enable is still refused.
    expect(downgradeOver(rules(true, true), 2)).toMatchObject({ overBy: 0, enablingRefused: true })
  })
})
