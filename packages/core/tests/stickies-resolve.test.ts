/** Sticky resolve, reopen and personal hide (COL-1012). */
import { describe, expect, it } from 'vitest'
import { RESOLVED_KEEP_MS, reopenSticky, resolveSticky, resolvedExpired, visibleStickies } from '../src/stickies/resolve'

const open = { id: 's1', resolved: false, resolvedAt: null }
const done = { id: 's2', resolved: true, resolvedAt: 1000 }

describe('COL 1012 sticky resolve and hide', () => {
  it('resolve works for an editor and a resolved sticky can be reopened by an editor', () => {
    const r = resolveSticky(open, 'editor', 500)
    expect(r.resolved).toBe(true)
    expect(reopenSticky(r, 'editor').resolved).toBe(false)
  })

  it('a viewer cannot resolve', () => {
    expect(resolveSticky(open, 'viewer', 500).resolved).toBe(false)
  })

  it('resolved stickies are hidden by default', () => {
    const all = [open, done]
    expect(visibleStickies(all, { hideAll: false, showResolved: false }).map((s) => s.id)).toEqual(['s1'])
    expect(visibleStickies(all, { hideAll: false, showResolved: true }).map((s) => s.id)).toEqual(['s1', 's2'])
  })

  it('hide is personal: the viewer setting does not change the sticky for others', () => {
    const all = [open, done]
    const mine = visibleStickies(all, { hideAll: true, showResolved: true })
    expect(mine).toEqual([])
    expect(all).toEqual([open, done])
    expect(visibleStickies(all, { hideAll: false, showResolved: true })).toHaveLength(2)
  })

  it('a resolved sticky is kept 30 days', () => {
    expect(resolvedExpired(done, 1000 + RESOLVED_KEEP_MS - 1)).toBe(false)
    expect(resolvedExpired(done, 1000 + RESOLVED_KEEP_MS)).toBe(true)
  })
})
