import { describe, expect, it } from 'vitest'

import {
  GRACE_PERIOD_DAYS,
  REMINDER_DAYS_BEFORE,
  cancelRequest,
  openRequest,
  remindersDue,
  scheduledLine,
  type DeletionRequest,
} from '../src/deletion/request'

const AT = '2026-12-01T00:00:00.000Z'
const COUNTS = {
  profiles: 1,
  journal_entries: 4,
  reflection_text: 2,
  review_history: 90,
  daily_delivery_counts: 30,
}

function open(over: Record<string, unknown> = {}) {
  return openRequest({
    id: 'dr1',
    userId: 'u1',
    authenticated: true,
    scope: 'account',
    counts: COUNTS,
    requestedAt: AT,
    ...over,
  })
}

describe('REL-1901 a deletion request with a scope and a date', () => {
  it('states what goes and what stays, with counts', () => {
    const result = open()
    if (!result.ok) throw new Error('expected a request')
    expect(result.plan.deletes.find((line) => line.table === 'journal_entries')?.count).toBe(4)
    expect(result.plan.keeps.find((line) => line.table === 'daily_delivery_counts')?.count).toBe(30)
  })

  it('schedules the date at the end of the grace period', () => {
    const result = open()
    if (!result.ok) throw new Error('expected a request')
    expect(GRACE_PERIOD_DAYS).toBe(30)
    expect(result.request.scheduledFor).toBe('2026-12-31T00:00:00.000Z')
  })

  it('refuses a request from an unauthenticated session', () => {
    expect(open({ authenticated: false })).toMatchObject({ ok: false, reason: 'not-authenticated' })
  })

  it('refuses a second request while one is open and shows its date', () => {
    const first = open()
    if (!first.ok) throw new Error('expected a request')
    const second = open({ id: 'dr2', openRequests: [first.request] })
    expect(second.ok).toBe(false)
    if (!second.ok) {
      expect(second.reason).toBe('request-already-open')
      expect(second.openRequest?.scheduledFor).toBe('2026-12-31T00:00:00.000Z')
    }
  })

  it('scopes a partial request to its own records', () => {
    const result = open({ scope: 'journal' })
    if (!result.ok) throw new Error('expected a request')
    expect(result.plan.deletes.map((line) => line.table)).toEqual(['journal_entries'])
  })

  it('refuses a scope with nothing in it', () => {
    const result = open({ scope: 'reflection-text', counts: { profiles: 1 } })
    expect(result).toMatchObject({ ok: false, reason: 'scope-not-deletable' })
  })
})

describe('REL-1903 the grace period and cancelling', () => {
  function scheduled(): DeletionRequest {
    const result = open()
    if (!result.ok) throw new Error('expected a request')
    return result.request
  }

  it('shows the date, not a countdown', () => {
    const line = scheduledLine(scheduled())
    expect(line).toContain('2026-12-31T00:00:00.000Z')
    expect(line).not.toMatch(/day[s]? left|countdown/i)
  })

  it('cancels in one action with no reason and loses nothing', () => {
    const cancelled = cancelRequest(scheduled(), { cancelledAt: '2026-12-30T00:00:00.000Z' })
    expect(cancelled.request.state).toBe('cancelled')
    expect(cancelled.lostNothing).toBe(true)
    expect(cancelled.deletedSoFar).toBe(0)
  })

  it('sends one reminder three days before the date and no other message', () => {
    const request = scheduled()
    expect(REMINDER_DAYS_BEFORE).toBe(3)
    expect(remindersDue(request, { now: '2026-12-20T00:00:00.000Z' })).toBe(0)
    expect(remindersDue(request, { now: '2026-12-28T00:00:00.000Z' })).toBe(1)
    expect(remindersDue(request, { now: '2026-12-28T00:00:00.000Z', remindersSent: 1 })).toBe(0)
  })

  it('sends no reminder after a cancel', () => {
    const cancelled = cancelRequest(scheduled(), { cancelledAt: '2026-12-20T00:00:00.000Z' })
    expect(remindersDue(cancelled.request, { now: '2026-12-28T00:00:00.000Z' })).toBe(0)
  })
})
