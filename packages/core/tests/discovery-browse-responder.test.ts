/** Spec 26 DISC-006, DISC-009, DISC-037, DISC-038, DISC-071: query scheduling and responder rules. */
import { describe, expect, it } from 'vitest'

import {
  BROWSE_FIRST_INTERVAL_MS,
  ONESHOT_BURST_COUNT,
  ONESHOT_INTERVAL_MS,
  OTHER_RECORD_TTL_SECONDS,
  SERVICE_TYPE,
} from '../src/discovery/constants'
import { Browser, browseQuestion, planBrowse } from '../src/discovery/browser'
import {
  additionalsFor,
  answersFor,
  isOwnedQuestion,
  selectSrvTarget,
  suppressedByKnownAnswer,
} from '../src/discovery/responder'
import { decodeDnsMessage } from '../src/discovery/wire'
import type { DnsResourceRecord } from '../src/discovery/wire'

const instance = `Kitchen.${SERVICE_TYPE}`
const srvRecord: DnsResourceRecord = {
  name: instance,
  ttl: 120,
  flush: true,
  data: { type: 'SRV', priority: 0, weight: 0, port: 41_237, target: 'kitchen.local.' },
}
const txtRecord: DnsResourceRecord = {
  name: instance,
  ttl: OTHER_RECORD_TTL_SECONDS,
  flush: true,
  data: { type: 'TXT', entries: ['v=1', 'caps=lan', 'did=a1b2c3d4e5f60718'] },
}
const addressRecord: DnsResourceRecord = {
  name: 'kitchen.local.',
  ttl: 120,
  flush: true,
  data: { type: 'A', address: '192.168.1.42' },
}
const owned = [srvRecord, txtRecord, addressRecord]

describe('browsing', () => {
  it('repeats at least one second apart and doubles the interval, never shrinking it', () => {
    const steps = planBrowse(0, 'continuous')
    const gaps = steps.slice(1, 6).map((step, index) => step.atMs - (steps[index]?.atMs ?? 0))
    expect(gaps[0]).toBe(BROWSE_FIRST_INTERVAL_MS)
    for (let index = 1; index < gaps.length; index += 1) {
      expect(gaps[index] as number).toBeGreaterThanOrEqual((gaps[index - 1] as number) * 2)
    }
  })

  it('asks for unicast answers on the first query of a continuous browse only', () => {
    const steps = planBrowse(0, 'continuous')
    expect(steps[0]?.unicastResponse).toBe(true)
    expect(steps.slice(1, 4).every((step) => step.unicastResponse === false)).toBe(true)
  })

  it('caps a one-shot scan at a small burst', () => {
    const steps = planBrowse(0, 'oneshot')
    expect(steps).toHaveLength(ONESHOT_BURST_COUNT)
    expect(steps[1]?.atMs).toBe(ONESHOT_INTERVAL_MS)
  })

  it('carries known answers in the query so responders suppress duplicates', () => {
    const browser = new Browser()
    browser.start(0, 'oneshot')
    const first = browser.next(0, [srvRecord])
    expect(first).toBeDefined()
    const decoded = decodeDnsMessage(first?.bytes as Uint8Array)
    expect(decoded.questions).toHaveLength(1)
    expect(decoded.questions[0]?.name).toBe(SERVICE_TYPE)
    expect(decoded.answers).toHaveLength(1)
  })

  it('never stacks a second schedule when a scan restarts', () => {
    const browser = new Browser()
    browser.start(0, 'oneshot')
    browser.next(0)
    browser.restart(500, 'oneshot')
    expect(browser.remaining).toBe(ONESHOT_BURST_COUNT)
  })

  it('only ever asks about the app service type', () => {
    expect(browseQuestion(false).name).toBe(SERVICE_TYPE)
  })
})

describe('responder rules', () => {
  it('answers only for names under the app service type', () => {
    expect(isOwnedQuestion({ name: SERVICE_TYPE, type: 12 })).toBe(true)
    expect(isOwnedQuestion({ name: instance, type: 33 })).toBe(true)
    expect(isOwnedQuestion({ name: 'printer.local.', type: 12 })).toBe(false)
    expect(answersFor({ name: 'printer.local.', type: 12 }, owned)).toEqual([])
  })

  it('matches ANY questions across record types and classes', () => {
    expect(answersFor({ name: instance, type: 255 }, owned)).toHaveLength(2)
  })

  it('suppresses an answer the query already carries with a fresh TTL', () => {
    const answers = answersFor({ name: instance, type: 33 }, owned, [srvRecord])
    expect(answers).toEqual([])
    expect(suppressedByKnownAnswer(srvRecord, [srvRecord])).toBe(true)
  })

  it('still answers when the known answer is stale, so the cache refreshes before expiry', () => {
    const stale = { ...srvRecord, ttl: 10 }
    expect(suppressedByKnownAnswer(srvRecord, [stale])).toBe(false)
    expect(answersFor({ name: instance, type: 33 }, owned, [stale])).toHaveLength(1)
  })

  it('never answers a question about a record it does not own', () => {
    expect(answersFor({ name: instance, type: 16 }, [addressRecord])).toEqual([])
  })

  it('attaches the host address to an SRV answer so a resolve needs no second query', () => {
    expect(additionalsFor(srvRecord, owned)).toEqual([addressRecord])
  })

  it('picks the lowest SRV priority and spreads equal priorities by weight', () => {
    const low = {
      ...srvRecord,
      data: { ...srvRecord.data, priority: 1, weight: 0 },
    } as DnsResourceRecord
    expect(selectSrvTarget([low, srvRecord], () => 0)).toBe(srvRecord)
    const heavy = { ...srvRecord, data: { ...srvRecord.data, weight: 9 } } as DnsResourceRecord
    const light = { ...srvRecord, data: { ...srvRecord.data, weight: 1 } } as DnsResourceRecord
    expect(selectSrvTarget([heavy, light], () => 0.05)).toBe(heavy)
    expect(selectSrvTarget([heavy, light], () => 0.95)).toBe(light)
  })
})
