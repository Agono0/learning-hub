/** Sticky moderation and young mode (COL-1015). */
import { describe, expect, it } from 'vitest'
import { canDeleteSticky, checkStickyText, deleteSticky, youngMemberMayAdd } from '../src/stickies/policy'

describe('COL 1015 sticky moderation and young mode', () => {
  it('the content safety filter runs and a blocked sticky is refused', () => {
    expect(checkStickyText('nice spam')).toEqual({ ok: false, reason: 'sticky_blocked' })
    expect(checkStickyText('nice work')).toEqual({ ok: true, text: 'nice work' })
  })

  it('blocked text is not stored: the refusal carries no text', () => {
    const r = checkStickyText('spam')
    expect(r.ok).toBe(false)
    expect(JSON.stringify(r)).not.toContain('spam')
  })

  it('a young member adds stickies only on pages a teacher turned on', () => {
    expect(youngMemberMayAdd({ memberIsYoung: true, pageYoungStickiesOn: false })).toBe(false)
    expect(youngMemberMayAdd({ memberIsYoung: true, pageYoungStickiesOn: true })).toBe(true)
    expect(youngMemberMayAdd({ memberIsYoung: false, pageYoungStickiesOn: false })).toBe(true)
  })

  it('a teacher can delete any sticky and every delete is logged', () => {
    expect(canDeleteSticky({ actorId: 't', actorRole: 'teacher', authorId: 'a' })).toBe(true)
    const r = deleteSticky({ stickyId: 's1', actorId: 't', actorRole: 'teacher', authorId: 'a' })
    expect(r).toEqual({ ok: true, log: { stickyId: 's1', actorId: 't', action: 'sticky.deleted' } })
  })

  it('a member cannot delete another member sticky', () => {
    expect(deleteSticky({ stickyId: 's1', actorId: 'b', actorRole: 'viewer', authorId: 'a' })).toEqual({
      ok: false,
      reason: 'not_editor',
    })
  })
})
