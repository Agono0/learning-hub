/**
 * Browsing (spec 26, DISC-037 to DISC-039): the doubling query schedule, the
 * one-shot burst, QU questions where they help, and conflicting answers.
 */
import { describe, expect, it } from 'vitest'
import {
  CONTINUOUS_QUERY_BURST,
  ONESHOT_BURST_QUERIES,
  QUERY_MIN_INTERVAL_MS,
  emptyBrowseState,
  isAmbiguous,
  peerMayAutoConnect,
  planQuerySchedule,
  questionKind,
  recordAnswer,
  repetitionDelayMs,
  type AnswerRecord,
} from '../src'

const answer = (over: Partial<AnswerRecord> = {}): AnswerRecord => ({
  instanceName: 'hallway-tablet',
  type: 'TXT',
  rdata: 'v=1;caps=lan',
  sourceId: 'host-a',
  ...over,
})

describe('query schedule (DISC-037)', () => {
  it('never sends repetitions closer than a second apart, and never shrinks the gap', () => {
    const times = planQuerySchedule('continuous', { startAt: 5000 })
    expect(times).toHaveLength(CONTINUOUS_QUERY_BURST)
    for (let i = 1; i < times.length; i++) {
      const gap = times[i]! - times[i - 1]!
      expect(gap).toBeGreaterThanOrEqual(QUERY_MIN_INTERVAL_MS)
      if (i > 1) expect(gap).toBeGreaterThanOrEqual(times[i - 1]! - times[i - 2]!)
    }
  })

  it('doubles the interval, with one second as the floor', () => {
    expect(repetitionDelayMs(1000)).toBe(2000)
    expect(repetitionDelayMs(2000)).toBe(4000)
    // The floor wins over doubling: 100 ms doubling would still be under a second.
    expect(repetitionDelayMs(100)).toBe(QUERY_MIN_INTERVAL_MS)
    expect(repetitionDelayMs(0)).toBe(QUERY_MIN_INTERVAL_MS)
    expect(repetitionDelayMs(-5000)).toBe(QUERY_MIN_INTERVAL_MS)
  })

  it('caps a one-shot scan at the burst and stops (rule 3)', () => {
    const times = planQuerySchedule('oneshot', { startAt: 0 })
    expect(times).toHaveLength(ONESHOT_BURST_QUERIES)
    expect(times).toEqual([0, 1000, 2000])
    expect(planQuerySchedule('oneshot', { burst: 99 })).toHaveLength(99)
    expect(planQuerySchedule('oneshot', { burst: 0 })).toHaveLength(1)
  })

  it('plans from the caller clock, so a fake clock is enough to test it', () => {
    expect(planQuerySchedule('continuous', { startAt: 1_000_000, burst: 2 })).toEqual([
      1_000_000, 1_001_000,
    ])
  })
})

describe('question kind (DISC-038)', () => {
  it('asks for unicast in a probe and in the first continuous question', () => {
    expect(questionKind({ mode: 'continuous', index: 0, isProbe: true })).toBe('qu')
    expect(questionKind({ mode: 'continuous', index: 0 })).toBe('qu')
  })

  it('uses multicast for later repetitions and for a one-shot scan', () => {
    expect(questionKind({ mode: 'continuous', index: 1 })).toBe('multicast')
    expect(questionKind({ mode: 'oneshot', index: 0 })).toBe('multicast')
  })
})

describe('answers and conflicts (DISC-039)', () => {
  it('accepts a repeated answer and a proxy with identical data (rule 1)', () => {
    const first = recordAnswer(emptyBrowseState(), answer(), { ownName: 'my-laptop' })
    expect(first.verdict).toBe('consistent')
    const again = recordAnswer(first.state, answer({ sourceId: 'host-b' }), {
      ownName: 'my-laptop',
    })
    expect(again.verdict).toBe('consistent')
    expect(isAmbiguous(again.state, 'hallway-tablet')).toBe(false)
  })

  it('treats different data for our own name as our rename problem (rule 2)', () => {
    const mine = recordAnswer(
      emptyBrowseState(),
      answer({ instanceName: 'my-laptop', rdata: 'v=1' }),
      { ownName: 'my-laptop' },
    )
    const clash = recordAnswer(mine.state, answer({ instanceName: 'my-laptop', rdata: 'v=2' }), {
      ownName: 'my-laptop',
    })
    expect(clash.verdict).toBe('conflict-own-name')
  })

  it('marks two other hosts disagreeing as ambiguous, not as a pick (rule 3)', () => {
    const first = recordAnswer(emptyBrowseState(), answer(), { ownName: 'my-laptop' })
    const clash = recordAnswer(first.state, answer({ rdata: 'v=1;caps=ble' }), {
      ownName: 'my-laptop',
    })
    expect(clash.verdict).toBe('ambiguous')
    expect(isAmbiguous(clash.state, 'hallway-tablet')).toBe(true)
    // A different name is unaffected by another name's ambiguity.
    expect(isAmbiguous(clash.state, 'kitchen-laptop')).toBe(false)
  })

  it('keeps types apart: a TXT conflict does not make the SRV row ambiguous', () => {
    const txt = recordAnswer(emptyBrowseState(), answer(), { ownName: 'my-laptop' })
    const srv = recordAnswer(txt.state, answer({ type: 'SRV', rdata: 'port=7331' }), {
      ownName: 'my-laptop',
    })
    expect(srv.verdict).toBe('consistent')
    expect(isAmbiguous(srv.state, 'hallway-tablet')).toBe(false)
  })

  it('never auto-connects an ambiguous row (rule 4)', () => {
    expect(peerMayAutoConnect('ambiguous')).toBe(false)
    expect(peerMayAutoConnect('available')).toBe(true)
  })
})
