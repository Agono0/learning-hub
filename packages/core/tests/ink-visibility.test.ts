/**
 * Hiding a kind without deleting it (spec 18/21 LYR-005).
 *
 * What can be hidden, what a hidden page says, what survives leaving the page, and what a stored value
 * from an older build is allowed to do.
 */
import { describe, expect, it } from 'vitest'
import {
  HIDEABLE_KINDS,
  NO_HIDDEN,
  hiddenKinds,
  isHidden,
  pageClosed,
  readHideState,
  serializeHideState,
  toggleHidden,
} from '../src/ink/visibility'

describe('what can be hidden', () => {
  it('never hides the page template, because it is the page', () => {
    expect(HIDEABLE_KINDS).not.toContain('template')
    const state = toggleHidden(NO_HIDDEN, 'template' as never)
    expect(state).toBe(NO_HIDDEN)
  })

  it('hides and shows one kind at a time, and keeps the stack order', () => {
    let state = toggleHidden(NO_HIDDEN, 'ink')
    state = toggleHidden(state, 'highlights')
    expect(hiddenKinds(state)).toEqual(['highlights', 'ink'])
    expect(isHidden(state, 'ink')).toBe(true)
    expect(isHidden(state, 'text')).toBe(false)
    state = toggleHidden(state, 'ink')
    expect(hiddenKinds(state)).toEqual(['highlights'])
  })
})

describe('leaving the page', () => {
  it('drops an unpinned hiding and keeps a pinned one', () => {
    const unpinned = toggleHidden(NO_HIDDEN, 'ink')
    expect(pageClosed(unpinned)).toEqual(NO_HIDDEN)
    const pinned = { ...unpinned, pinned: true }
    expect(pageClosed(pinned)).toEqual(pinned)
  })
})

describe('the stored form', () => {
  it('writes only a pinned choice, so an unpinned page leaves nothing behind', () => {
    expect(serializeHideState(toggleHidden(NO_HIDDEN, 'ink'))).toBeNull()
    const pinned = { ...toggleHidden(NO_HIDDEN, 'ink'), pinned: true }
    expect(serializeHideState(pinned)).toBe(JSON.stringify({ hidden: ['ink'], pinned: true }))
  })

  it('round trips what it wrote', () => {
    const pinned = { ...toggleHidden(toggleHidden(NO_HIDDEN, 'text'), 'images'), pinned: true }
    expect(readHideState(serializeHideState(pinned))).toEqual(pinned)
  })

  it('resolves anything unreadable to no hiding, never to a page missing layers', () => {
    expect(readHideState(null)).toEqual(NO_HIDDEN)
    expect(readHideState('')).toEqual(NO_HIDDEN)
    expect(readHideState('not json')).toEqual(NO_HIDDEN)
    expect(readHideState('{"hidden":["template","ink"],"pinned":true}')).toEqual({
      hidden: ['ink'],
      pinned: true,
    })
    expect(readHideState('{"hidden":"ink"}')).toEqual(NO_HIDDEN)
  })
})
