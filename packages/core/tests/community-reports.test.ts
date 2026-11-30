/** Reporting an item: reasons, the upsert rule, the hide threshold and the rate limit (SOC-707). */
import { describe, expect, it } from 'vitest'
import {
  authorNotice,
  checkReport,
  HIDE_THRESHOLD,
  isUpdate,
  noteRequired,
  reportChangesItemState,
  reporterVisibleTo,
  shouldHide,
  unfoundedRefusal,
  UNFOUNDED_LIMIT,
  validReason,
} from '../src/community/reports'

describe('reasons', () => {
  it('accepts the five reasons and refuses anything else', () => {
    for (const reason of ['wrong_answers', 'copied_content', 'offensive', 'spam', 'other']) {
      expect(validReason(reason)).toBe(true)
    }
    expect(checkReport({ reason: 'dislike' })).toEqual({ ok: false, error: { code: 'bad_reason' } })
  })

  it('needs a line of text for other only', () => {
    expect(noteRequired('other')).toBe(true)
    expect(noteRequired('spam')).toBe(false)
    expect(checkReport({ reason: 'other' })).toEqual({
      ok: false,
      error: { code: 'note_required' },
    })
    expect(checkReport({ reason: 'other', note: 'wrong deck' }).ok).toBe(true)
    expect(checkReport({ reason: 'spam' }).ok).toBe(true)
  })
})

describe('one report per person per item', () => {
  it('updates the first report instead of adding another', () => {
    expect(isUpdate(true)).toBe(true)
    expect(isUpdate(false)).toBe(false)
  })
})

describe('hiding', () => {
  it('hides at three open reports and tells the author it is under review', () => {
    expect(HIDE_THRESHOLD).toBe(3)
    expect(shouldHide(2)).toBe(false)
    expect(shouldHide(3)).toBe(true)
    expect(authorNotice(2)).toBeNull()
    expect(authorNotice(3)).toBe('under_review')
  })
})

describe('identity and effect', () => {
  it('shows the reporter to reviewers only', () => {
    expect(reporterVisibleTo('reviewer')).toBe(true)
    expect(reporterVisibleTo('author')).toBe(false)
    expect(reporterVisibleTo('copier')).toBe(false)
  })

  it('never changes the item state', () => {
    expect(reportChangesItemState()).toBe(false)
  })
})

describe('unfounded reports', () => {
  it('pauses reporting after the limit in the window', () => {
    expect(UNFOUNDED_LIMIT).toBe(10)
    expect(unfoundedRefusal(9).ok).toBe(true)
    expect(unfoundedRefusal(10)).toEqual({
      ok: false,
      error: { code: 'too_many_unfounded', limit: 10, windowDays: 30 },
    })
  })
})
