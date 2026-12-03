/** Spec 26 DISC-002, DISC-003, DISC-004, DISC-009: probing, announcing and goodbyes. */
import { describe, expect, it } from 'vitest'

import { PROBE_INTERVAL_MS, SERVICE_TYPE } from '../src/discovery/constants'
import { addressRecords, goodbyeRecords, serviceRecords } from '../src/discovery/announce'
import { ProbeRunner, planProbeRun, probeQuestion } from '../src/discovery/probe'

const service = {
  instanceName: 'Kitchen',
  port: 41_237,
  hostName: 'kitchen.local.',
  addresses: ['192.168.1.42', 'fe80::1'],
  txt: { version: 1, capabilities: ['lan' as const], deviceId: 'a1b2c3d4e5f60718' },
}

describe('probing', () => {
  it('sends three probes 250 ms apart after a random delay under 250 ms', () => {
    const times = planProbeRun(1000, () => 0.5)
    expect(times).toEqual([1125, 1125 + PROBE_INTERVAL_MS, 1125 + 2 * PROBE_INTERVAL_MS])
    const first = times[0] as number
    expect(first - 1000).toBeLessThan(250)
  })

  it('asks with qtype ANY and the QU bit so a defender can answer at once', () => {
    const question = probeQuestion('Kitchen')
    expect(question.type).toBe(255)
    expect(question.unicastResponse).toBe(true)
    expect(question.name).toBe(`Kitchen.${SERVICE_TYPE}`)
  })

  it('declares the name unique only after the last probe plus the quiet window', () => {
    const runner = new ProbeRunner(() => 0)
    const steps = runner.start('Kitchen', 0)
    expect(runner.currentState).toBe('probing')
    for (const step of steps) {
      expect(runner.markSent(step.atMs)).toBe(true)
    }
    const last = steps[steps.length - 1]?.atMs as number
    expect(runner.completeIfDue(last)).toBe(false)
    expect(runner.completeIfDue(last + PROBE_INTERVAL_MS)).toBe(true)
    expect(runner.currentState).toBe('announced')
  })

  it('returns to probing on a conflicting response, restarting the cycle', () => {
    const runner = new ProbeRunner(() => 0)
    runner.start('Kitchen', 0)
    runner.markSent(0)
    const restarted = runner.onConflict(300)
    expect(runner.currentState).toBe('probing')
    expect(restarted[0]?.atMs).toBe(300)
    expect(restarted).toHaveLength(3)
  })

  it('never consults a cache: a restart is a full fresh cycle after a wake', () => {
    const runner = new ProbeRunner(() => 0)
    runner.start('Kitchen', 0)
    for (const step of runner.start('Kitchen', 10_000)) {
      expect(step.atMs).toBeGreaterThanOrEqual(10_000)
    }
  })
})

describe('announcing', () => {
  it('publishes PTR, SRV and TXT with the port the listener actually bound', () => {
    const records = serviceRecords(service)
    const srv = records.find((record) => record.data.type === 'SRV')
    expect(srv?.data).toEqual({
      type: 'SRV',
      priority: 0,
      weight: 0,
      port: 41_237,
      target: 'kitchen.local.',
    })
    expect(records.some((record) => record.data.type === 'PTR')).toBe(true)
    expect(records.filter((record) => record.flush === true)).toHaveLength(2)
  })

  it('publishes the TXT record with only the three allowed keys', () => {
    const txt = serviceRecords(service).find((record) => record.data.type === 'TXT')
    expect(txt?.data).toEqual({
      type: 'TXT',
      entries: ['v=1', 'caps=lan', 'did=a1b2c3d4e5f60718'],
    })
  })

  it('publishes addresses as A and AAAA records for the host name', () => {
    const addresses = addressRecords(service)
    expect(addresses.map((record) => record.data.type)).toEqual(['A', 'AAAA'])
  })

  it('turns the same records into a goodbye with TTL 0', () => {
    const records = serviceRecords(service)
    const goodbye = goodbyeRecords(records)
    expect(goodbye.every((record) => record.ttl === 0)).toBe(true)
    expect(goodbye.map((record) => record.name)).toEqual(records.map((record) => record.name))
  })
})
