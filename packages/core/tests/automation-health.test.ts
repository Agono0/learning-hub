import { describe, expect, it } from 'vitest'
import {
  FAILURE_NOTICE_THRESHOLD,
  classifyRule,
  errorClassOf,
  shouldNotifyStreak,
  sortForAttention,
  type IndexFacts,
} from '../src/automations'

const facts = (over: Partial<IndexFacts> = {}): IndexFacts => ({
  id: 'r',
  name: 'R',
  enabled: true,
  pausedReason: null,
  consecutiveFailures: 0,
  runCount: 4,
  lastRunAt: 1000,
  lastRunStatus: 'success',
  destinationGone: false,
  noticeOpen: false,
  ...over,
})

describe('errorClassOf (AFN-001 rule 7)', () => {
  it('names stable codes and never returns the raw text', () => {
    expect(errorClassOf('action_unavailable: create_row')).toBe('action_unavailable')
    expect(errorClassOf('endpoint_missing')).toBe('destination_gone')
    expect(errorClassOf('request timed out after 10s')).toBe('timeout')
    expect(errorClassOf('HTTP 403 forbidden')).toBe('permission')
    expect(errorClassOf('HTTP 422 body: {"secret":"abc"}')).toBe('rejected')
    expect(errorClassOf('something odd with token sk-123')).toBe('unknown')
    expect(errorClassOf(null)).toBe('unknown')
  })
})

describe('shouldNotifyStreak (AFN-001 rules 1, 4, 9)', () => {
  const seen = new Set<string>()
  it('waits for the threshold', () => {
    expect(
      shouldNotifyStreak({ failures: FAILURE_NOTICE_THRESHOLD - 1, streakKey: 'a', noticed: seen }),
    ).toBe(false)
    expect(
      shouldNotifyStreak({ failures: FAILURE_NOTICE_THRESHOLD, streakKey: 'a', noticed: seen }),
    ).toBe(true)
  })
  it('tells once per streak, again for a new streak after a success', () => {
    expect(shouldNotifyStreak({ failures: 5, streakKey: 'a', noticed: new Set(['a']) })).toBe(false)
    expect(shouldNotifyStreak({ failures: 3, streakKey: 'b', noticed: new Set(['a']) })).toBe(true)
  })
  it('does nothing without a streak', () => {
    expect(shouldNotifyStreak({ failures: 0, streakKey: null, noticed: seen })).toBe(false)
  })
})

describe('classifyRule and ordering (AIX-001/002)', () => {
  it('classifies states and advisory flags', () => {
    expect(classifyRule(facts()).state).toBe('active')
    expect(classifyRule(facts({ enabled: false })).state).toBe('disabled')
    expect(classifyRule(facts({ consecutiveFailures: 3 })).state).toBe('failing')
    expect(classifyRule(facts({ enabled: false, pausedReason: 'failures' })).state).toBe('paused')
    expect(classifyRule(facts({ runCount: 0 })).flags).toEqual(['no_runs_yet'])
    expect(classifyRule(facts({ destinationGone: true })).flags).toEqual(['destination_gone'])
    // A disabled rule with no runs is not flagged "no runs yet": it was switched off.
    expect(classifyRule(facts({ enabled: false, runCount: 0 })).flags).toEqual([])
  })
  it('puts trouble first, then flagged, then healthy, then switched off', () => {
    const rows = [
      classifyRule(facts({ id: 'ok', name: 'ok' })),
      classifyRule(facts({ id: 'off', name: 'off', enabled: false })),
      classifyRule(facts({ id: 'new', name: 'new', runCount: 0 })),
      classifyRule(facts({ id: 'fail', name: 'fail', consecutiveFailures: 4 })),
      classifyRule(
        facts({ id: 'paused', name: 'paused', enabled: false, pausedReason: 'failures' }),
      ),
    ]
    expect(sortForAttention(rows).map((r) => r.id)).toEqual(['paused', 'fail', 'new', 'ok', 'off'])
  })
})
