/** WMG-001 to WMG-003 pure rules: health derivation, failing-first order, retention, replay keys. */
import { describe, expect, it } from 'vitest'
import {
  DELIVERY_BODY_RETENTION_DAYS,
  DELIVERY_BODY_RETENTION_MS,
  bodyTrimmed,
  manageHealth,
  orderForManage,
  replayDeliveryKey,
} from '../src/webhooks'

const base = { enabled: true, disabledAt: null, failingSince: null, failureCount: 0 }

describe('manageHealth (WMG-001 rules 1 and 2)', () => {
  it('is healthy with no open failure', () => {
    expect(manageHealth(base)).toBe('healthy')
  })
  it('is failing on an open failure streak', () => {
    expect(manageHealth({ ...base, failingSince: 10, failureCount: 3 })).toBe('failing')
    expect(manageHealth({ ...base, failureCount: 1 })).toBe('failing')
  })
  it('is dead-lettered when disabled, by hand or by the threshold', () => {
    expect(manageHealth({ ...base, enabled: false, disabledAt: 5 })).toBe('dead-lettered')
    expect(manageHealth({ ...base, disabledAt: 5 })).toBe('dead-lettered')
    expect(manageHealth({ ...base, enabled: false })).toBe('dead-lettered')
  })
})

describe('orderForManage (WMG-001 rule 3)', () => {
  const ep = (id: string, over: object) => ({
    id,
    createdAt: 1,
    lastDeliveryAt: null,
    ...base,
    ...over,
  })
  it('sorts failing and dead-lettered first, then most recently delivered', () => {
    const healthyOld = ep('a', { lastDeliveryAt: 100 })
    const failing = ep('b', { failingSince: 1, failureCount: 2 })
    const dead = ep('c', { enabled: false, disabledAt: 9 })
    const healthyNew = ep('d', { lastDeliveryAt: 200 })
    const never = ep('e', { createdAt: 50 })
    expect(orderForManage([healthyOld, never, healthyNew, dead, failing]).map((e) => e.id)).toEqual(
      ['b', 'c', 'd', 'a', 'e'],
    )
  })
  it('keeps input order stable within a tie', () => {
    const a = ep('a', { failingSince: 1, failureCount: 1, createdAt: 1 })
    const b = ep('b', { failingSince: 2, failureCount: 5, createdAt: 2 })
    expect(orderForManage([a, b]).map((e) => e.id)).toEqual(['b', 'a'])
  })
})

describe('delivery body retention (WMG-002 rule 3)', () => {
  it('trims only past the stated window', () => {
    const now = 100 * 24 * 3_600_000
    expect(DELIVERY_BODY_RETENTION_MS).toBe(DELIVERY_BODY_RETENTION_DAYS * 24 * 3_600_000)
    expect(bodyTrimmed(now - DELIVERY_BODY_RETENTION_MS + 1, now)).toBe(false)
    expect(bodyTrimmed(now - DELIVERY_BODY_RETENTION_MS - 1, now)).toBe(true)
  })
})

describe('replayDeliveryKey (WMG-002 rule 5)', () => {
  it('derives from the original key so receivers can tell the replay apart', () => {
    expect(replayDeliveryKey('whk_1:evt_1', 1)).toBe('whk_1:evt_1:replay:1')
    expect(replayDeliveryKey('whk_1:evt_1', 2)).not.toBe(replayDeliveryKey('whk_1:evt_1', 1))
  })
})
