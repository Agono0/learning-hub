/** What notes are not (AMB-2606). */
import { describe, expect, it } from 'vitest'
import {
  NOTES_STATEMENT,
  analysesText,
  benefitClaim,
  eventPayload,
  feedsScoreOrStreak,
  inAggregateStats,
  sharedWithoutAction,
} from '../src/focus/notes/notes-statement'

describe('AMB-2606 notes statement', () => {
  it('analyses nothing and feeds no score or streak', () => {
    expect(analysesText()).toBe(false)
    expect(feedsScoreOrStreak()).toBe(false)
  })

  it('is never shared without an action on that note', () => {
    expect(sharedWithoutAction()).toBe(false)
  })

  it('makes no benefit claim', () => {
    expect(benefitClaim()).toBeNull()
  })

  it('is in no aggregate, word counts included', () => {
    expect(inAggregateStats()).toBe(false)
  })

  it('says plainly where notes are stored', () => {
    expect(NOTES_STATEMENT).toMatch(/stay yours/i)
  })

  it('carries no note text in any event payload', () => {
    const payload = eventPayload('a private thought about chapter three')
    expect(payload.carriesText).toBe(false)
    expect(JSON.stringify(payload)).not.toContain('chapter three')
  })
})
