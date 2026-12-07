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

import type { RegistryEntry } from '../src/deletion/registry'

const AT = '2026-12-01T00:00:00.000Z'

/** A registry of the shape this tree has: real table names, with the key each one is reached by. */
const REGISTRY: readonly RegistryEntry[] = [
  {
    table: 'journal_entries',
    key: 'user_id',
    action: 'delete',
    reason: 'Your journal entries are removed.',
  },
  {
    table: 'journal_reflections',
    key: 'user_id',
    action: 'delete',
    reason: 'Your reflections are removed.',
  },
  {
    table: 'attempt_runs',
    key: 'user_id',
    action: 'delete',
    reason: 'Your exam attempts are removed.',
  },
  {
    table: 'lesson_progress',
    key: 'user_id',
    action: 'delete',
    reason: 'Your progress is removed.',
  },
  {
    table: 'certificates',
    key: 'user_id',
    action: 'keep_for_retention',
    reason: 'Kept because a certificate is a record issued to you.',
  },
]

const COUNTS = {
  journal_entries: 4,
  journal_reflections: 2,
  attempt_runs: 90,
  lesson_progress: 7,
  certificates: 1,
}

/** A registry with one line that anonymises: the shape of an account whose only content is a page. */
const ANONYMISE_ONLY: readonly RegistryEntry[] = [
  {
    table: 'comment_reactions',
    key: 'user_id',
    action: 'anonymise',
    reason: 'Kept without your name, because other people replied to it.',
  },
]

function open(over: Record<string, unknown> = {}) {
  return openRequest({
    id: 'dr1',
    userId: 'u1',
    authenticated: true,
    scope: 'account',
    counts: COUNTS,
    requestedAt: AT,
    registry: REGISTRY,
    ...over,
  })
}

describe('REL-1901 a deletion request with a scope and a date', () => {
  it('states what goes and what stays, with counts', () => {
    const result = open()
    if (!result.ok) throw new Error('expected a request')
    expect(result.plan.deletes.find((line) => line.table === 'journal_entries')?.count).toBe(4)
    expect(result.plan.keeps.find((line) => line.table === 'certificates')?.count).toBe(1)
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
    expect(result.plan.deletes.map((line) => line.table)).toEqual([
      'journal_entries',
      'journal_reflections',
    ])
  })

  it('scopes learning history to the progress and attempt tables', () => {
    const result = open({ scope: 'learning-history' })
    if (!result.ok) throw new Error('expected a request')
    expect(result.plan.deletes.map((line) => line.table)).toEqual([
      'attempt_runs',
      'lesson_progress',
    ])
  })

  it('refuses a scope with nothing in it', () => {
    const result = open({ scope: 'reflection-text', counts: { journal_entries: 4 } })
    expect(result).toMatchObject({ ok: false, reason: 'scope-not-deletable' })
  })

  it('files a request from an account whose only rows are anonymised (#3811)', () => {
    const result = open({ counts: { comment_reactions: 3 }, registry: ANONYMISE_ONLY })
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.plan.anonymises.map((line) => line.table)).toEqual(['comment_reactions'])
    }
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
