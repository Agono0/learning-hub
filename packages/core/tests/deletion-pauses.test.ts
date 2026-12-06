/**
 * A deletion that needs a person (spec 22.17, REL-1908): the three cases, what happens instead, the
 * stated maximum, and the fact that one case is declared but not detectable in this tree.
 */
import { describe, expect, it } from 'vitest'

import {
  MAX_PAUSE_DAYS,
  PAUSE_CASES,
  fallbackFor,
  pauseDeadline,
  pauseExpired,
  pauseFor,
  pauseStatement,
  pausedNotice,
} from '../src/deletion/pauses'

describe('REL-1908 a deletion the app cannot complete on its own', () => {
  it('names the three cases, each with what happens instead', () => {
    expect(PAUSE_CASES.map((entry) => entry.reason)).toEqual([
      'course-with-learners-no-coauthor',
      'group-with-members-no-coleader',
      'shared-plan-copied-by-others',
    ])
    for (const entry of PAUSE_CASES) {
      expect(entry.line.length).toBeGreaterThan(20)
      expect(entry.fallback.length).toBeGreaterThan(0)
    }
    expect(fallbackFor('group-with-members-no-coleader')).toBe('close')
    expect(fallbackFor('shared-plan-copied-by-others')).toBe('withdraw-share')
  })

  it('raises the case a run can read, and never the one it cannot', () => {
    expect(
      pauseFor({
        coursesWithLearnersNoCoAuthor: 2,
        groupsLedWithoutCoLeader: 0,
        sharedPlansCopied: 0,
      }),
    ).toBeNull()
    expect(
      pauseFor({
        coursesWithLearnersNoCoAuthor: 0,
        groupsLedWithoutCoLeader: 1,
        sharedPlansCopied: 0,
      })?.reason,
    ).toBe('group-with-members-no-coleader')
    expect(
      pauseFor({
        coursesWithLearnersNoCoAuthor: 0,
        groupsLedWithoutCoLeader: 0,
        sharedPlansCopied: 2,
      })?.reason,
    ).toBe('shared-plan-copied-by-others')
  })

  it('states the maximum and expires after it, not before', () => {
    const raised = '2026-12-06T00:00:00.000Z'
    expect(MAX_PAUSE_DAYS).toBe(14)
    expect(pauseDeadline(raised)).toBe('2026-12-20T00:00:00.000Z')
    expect(pauseExpired(raised, '2026-12-19T23:59:59.000Z')).toBe(false)
    expect(pauseExpired(raised, '2026-12-20T00:00:00.000Z')).toBe(true)
  })

  it('says plainly that a case it cannot detect is not detected', () => {
    const statement = pauseStatement()
    expect(statement).toHaveLength(3)
    expect(statement[0]).toContain('cannot detect')
    expect(statement[1]).not.toContain('cannot detect')
  })

  it('tells a paused person the date, that the account is intact, and that the cancel still stands', () => {
    const notice = pausedNotice({
      reason: 'group-with-members-no-coleader',
      raisedAt: '2026-12-06T00:00:00.000Z',
      scheduledFor: '2026-12-10T00:00:00.000Z',
    })
    expect(notice).toContain('2026-12-20T00:00:00.000Z')
    expect(notice).toContain('intact')
    expect(notice).toContain('cancel')
    expect(notice).toContain('2026-12-10T00:00:00.000Z')
  })
})
