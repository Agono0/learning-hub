import { describe, expect, it } from 'vitest'

import {
  ESCALATE_AFTER,
  FLAKE_SIGNALS,
  classifyFlake,
  signalEscalations,
  splitByJob,
  timeoutIsEnvironmental,
  type FlakeClassification,
} from '../src/test-support/flake-signals'

const NOW = '2026-12-01T12:00:00.000Z'

function classification(over: Partial<FlakeClassification> = {}): FlakeClassification {
  return {
    retryKey: 'packages/core/tests/a.test.ts::flaky thing',
    signal: 'port-collision',
    value: '5432',
    classifiedBy: 'rule:port-in-use',
    at: '2026-11-30T10:00:00.000Z',
    environmental: true,
    ...over,
  }
}

describe('REL-1405 environment flakes told apart', () => {
  it('names one of the four signals', () => {
    expect(FLAKE_SIGNALS).toEqual([
      'port-collision',
      'timeout-above-median',
      'network-error',
      'resource-limit',
    ])
    const record = classifyFlake({
      retryKey: 'a::b',
      signal: 'network-error',
      value: 'ECONNRESET',
      classifiedBy: 'rule:network',
      at: NOW,
    })
    expect(record.signal).toBe('network-error')
  })

  it('refuses a signal that is not one of the four', () => {
    expect(() =>
      classifyFlake({
        retryKey: 'a::b',
        signal: 'vibes',
        value: 'slow',
        classifiedBy: 'me',
        at: NOW,
      }),
    ).toThrow()
  })

  it('refuses a value long enough to be pasted output', () => {
    expect(() =>
      classifyFlake({
        retryKey: 'a::b',
        signal: 'network-error',
        value: 'x'.repeat(400),
        classifiedBy: 'rule:network',
        at: NOW,
      }),
    ).toThrow()
    expect(() =>
      classifyFlake({
        retryKey: 'a::b',
        signal: 'network-error',
        value: 'line one\nline two',
        classifiedBy: 'rule:network',
        at: NOW,
      }),
    ).toThrow()
  })

  it('classifies a timeout as environmental only inside the test normal range', () => {
    expect(timeoutIsEnvironmental({ durationMs: 900, medianMs: 1000 })).toBe(true)
    expect(timeoutIsEnvironmental({ durationMs: 1500, medianMs: 1000 })).toBe(false)
    const slow = classifyFlake({
      retryKey: 'a::b',
      signal: 'timeout-above-median',
      value: '1500ms',
      classifiedBy: 'rule:timeout',
      at: NOW,
      durationMs: 1500,
      medianMs: 1000,
    })
    expect(slow.environmental).toBe(false)
  })

  it('escalates three environmental classifications inside 30 days', () => {
    const records = Array.from({ length: ESCALATE_AFTER }, () => classification())
    const escalations = signalEscalations(records, { now: NOW })
    expect(escalations).toHaveLength(1)
    expect(escalations[0]!.count).toBe(ESCALATE_AFTER)
  })

  it('does not escalate an old classification or a test flake', () => {
    const old = Array.from({ length: ESCALATE_AFTER }, () =>
      classification({ at: '2026-09-01T10:00:00.000Z' }),
    )
    expect(signalEscalations(old, { now: NOW })).toHaveLength(0)
    const testFlakes = Array.from({ length: ESCALATE_AFTER }, () =>
      classification({ environmental: false }),
    )
    expect(signalEscalations(testFlakes, { now: NOW })).toHaveLength(0)
  })

  it('never suppresses a test: the classification has no suppression field', () => {
    expect(Object.keys(classification())).not.toContain('suppress')
    expect(Object.keys(classification())).not.toContain('skipped')
  })

  it('shows the test and environment split per job', () => {
    const split = splitByJob(
      [
        classification(),
        classification({ retryKey: 'b::c', environmental: false }),
        classification({ retryKey: 'b::c' }),
      ],
      (key) => (key.startsWith('b::') ? 'gate' : 'unit'),
    )
    expect(split).toEqual([
      { job: 'gate', testFlakes: 1, environmentFlakes: 1 },
      { job: 'unit', testFlakes: 0, environmentFlakes: 1 },
    ])
  })
})
