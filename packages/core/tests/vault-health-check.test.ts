import { describe, expect, it } from 'vitest'

import {
  BREACH_PREFIX_CHARS,
  DEFAULT_SECRET_AGE_DAYS,
  HEALTH_LIMITS,
  actOnFinding,
  age,
  breachLookup,
  checkRun,
  findingShape,
  healthLimits,
  reportToOthers,
  reuseGroups,
  weakness,
} from '../src/private-vault/health-check'

const DAY = 24 * 60 * 60 * 1000

describe('the check runs on the device', () => {
  it('runs only while open, keeps nothing and sends nothing', () => {
    const run = checkRun({ vaultOpen: true, cancelled: false })
    expect(run.runs).toBe(true)
    expect(run.comparesInMemory).toBe(true)
    expect(run.hashesDroppedAfter).toBe(true)
    expect(run.sendsAnything).toBe(false)
    expect(run.resultClearedAtLock).toBe(true)
    expect(checkRun({ vaultOpen: false, cancelled: false }).runs).toBe(false)
    expect(checkRun({ vaultOpen: true, cancelled: true }).runs).toBe(false)
  })

  it('reports an item and a reason and never a value', () => {
    const shape = findingShape({ itemId: 'item-1', reason: 'reused', value: 'hunter2' })
    expect(shape).toEqual({ itemId: 'item-1', reason: 'reused', includesValue: false })
  })
})

describe('reused secrets', () => {
  it('groups two or more items and lists no values', () => {
    const result = reuseGroups({ groups: [['a', 'b'], ['c']] })
    expect(result.groups).toHaveLength(1)
    expect(result.groups[0].size).toBe(2)
    expect(result.listsValues).toBe(false)
    expect(result.nearMatchGrouped).toBe(false)
    expect(result.markAccepted).toBe(true)
  })
})

describe('weak secrets', () => {
  it('flags short, common and pattern values with a reason and no hint', () => {
    const weak = weakness({ length: 6, onCommonList: true, hasRunOrKeyboardRow: true })
    expect(weak.weak).toBe(true)
    expect(weak.reasons).toEqual(['short', 'common', 'pattern'])
    expect(weak.revealsValue).toBe(false)
    expect(weak.listBundled).toBe(true)
    expect(weakness({ length: 24, onCommonList: false, hasRunOrKeyboardRow: false }).weak).toBe(
      false,
    )
  })
})

describe('old secrets', () => {
  it('flags past the default age of a year unless excluded by design', () => {
    expect(DEFAULT_SECRET_AGE_DAYS).toBe(365)
    const old = age({ changedAt: 0, now: 400 * DAY, excludedByDesign: false })
    expect(old.days).toBe(400)
    expect(old.thresholdDays).toBe(365)
    expect(old.flagged).toBe(true)
    expect(old.revealsValue).toBe(false)
    expect(age({ changedAt: 0, now: 400 * DAY, excludedByDesign: true }).flagged).toBe(false)
    expect(
      age({ changedAt: 0, now: 400 * DAY, ageDays: 500, excludedByDesign: false }).flagged,
    ).toBe(false)
  })
})

describe('breach lookups', () => {
  it('is off by default and sends at most five characters of a hash prefix', () => {
    expect(BREACH_PREFIX_CHARS).toBe(5)
    const off = breachLookup({ enabled: false, hashHex: 'abcdef1234567890' })
    expect(off.onByDefault).toBe(false)
    expect(off.sendsPrefix).toBeNull()
    expect(off.serviceSees).toEqual([])
    const on = breachLookup({ enabled: true, hashHex: 'abcdef1234567890' })
    expect(on.sendsPrefix).toBe('abcde')
    expect(on.serviceSees).toEqual(['prefix', 'time'])
    expect(on.toldBeforeTurningOn).toBe(true)
  })
})

describe('acting on a finding', () => {
  it('opens the item and never changes a secret', () => {
    const act = actOnFinding({ markedDone: true })
    expect(act.opensItem).toBe(true)
    expect(act.changesSecret).toBe(false)
    expect(act.cleared).toBe(true)
    expect(act.returnsIfCauseReturns).toBe(true)
    expect(actOnFinding({ markedDone: false }).cleared).toBe(false)
  })
})

describe('what the report shows to others', () => {
  it('gives the owner counts, no names, and a range for small counts', () => {
    const report = reportToOthers({ counts: [1, 4, 9] })
    expect(report.memberSeesOwnReport).toBe(true)
    expect(report.ownerSeesCountsOnly).toBe(true)
    expect(report.ownerSeesNames).toBe(false)
    expect(report.smallCountsAsRange).toEqual(['<5', '<5', 9])
    expect(report.ruleShownToMembers).toBe(true)
  })
})

describe('what a health check cannot promise', () => {
  it('states six limits', () => {
    expect(HEALTH_LIMITS).toHaveLength(6)
    expect(healthLimits()).toEqual([...HEALTH_LIMITS])
    expect(HEALTH_LIMITS).toContain('aHealthCheckCannotChangeASecretOnASite')
    expect(HEALTH_LIMITS).toContain('aHealthCheckCannotHideAPrefixFromALookupService')
  })
})
