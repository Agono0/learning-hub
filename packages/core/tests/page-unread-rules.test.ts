/**
 * Unread marker rules (spec 09 COL-1150 to COL-1155): what counts as changed, the cap, the large
 * change banner, the privacy rule and the young member's count.
 */
import { describe, expect, it } from 'vitest'
import {
  LARGE_CHANGE_THRESHOLD,
  UNREAD_COUNT_CAP,
  forYoungMember,
  nextUnreadBlockId,
  seenStateVisibleTo,
  unreadFor,
} from '../src/pages/unread'
import type { Block } from '../src/blocks/tree'

const block = (id: string, updatedAt: number): Block =>
  ({
    id,
    pageId: 'page',
    parentId: null,
    type: 'paragraph',
    props: {},
    text: [],
    position: id,
    createdAt: updatedAt,
    updatedAt,
    deletedAt: null,
  }) as Block

const now = new Date(2026, 5, 1, 12, 0, 0, 0).getTime()

describe('unread rules', () => {
  it('counts only blocks that changed after the member last looked', () => {
    const blocks = [block('a', now - 5000), block('b', now + 5000)]
    const unread = unreadFor({ blocks, seenAt: now, viewerId: 'local', edits: [] })
    expect(unread.blockIds).toEqual(['b'])
    expect(unread.firstBlockId).toBe('b')
    expect(unread.large).toBe(false)
  })

  it('skips the member’s own edits', () => {
    const blocks = [block('a', now + 5000)]
    const unread = unreadFor({
      blocks,
      seenAt: now,
      viewerId: 'local',
      edits: [{ blockId: 'a', principalId: 'local', at: now + 6000 }],
    })
    expect(unread.count).toBe(0)
  })

  it('caps the count and says there is more', () => {
    const blocks = Array.from({ length: UNREAD_COUNT_CAP + 5 }, (_, index) =>
      block(`b-${index}`, now + 1000 + index),
    )
    const unread = unreadFor({ blocks, seenAt: now, viewerId: 'local', edits: [] })
    expect(unread.count).toBe(UNREAD_COUNT_CAP)
    expect(unread.over).toBe(true)
    expect(unread.large).toBe(true)
  })

  it('turns a change at the threshold into a banner, not below it', () => {
    const many = Array.from({ length: LARGE_CHANGE_THRESHOLD + 1 }, (_, index) =>
      block(`b-${index}`, now + 1000 + index),
    )
    expect(unreadFor({ blocks: many, seenAt: now, viewerId: 'local', edits: [] }).large).toBe(true)
    const few = many.slice(0, LARGE_CHANGE_THRESHOLD)
    expect(unreadFor({ blocks: few, seenAt: now, viewerId: 'local', edits: [] }).large).toBe(false)
  })

  it('keeps seen state private and hides per-block markers from a young member', () => {
    expect(seenStateVisibleTo('local', 'local')).toBe(true)
    expect(seenStateVisibleTo('nour', 'local')).toBe(false)
    const unread = unreadFor({
      blocks: [block('a', now + 1000)],
      seenAt: now,
      viewerId: 'local',
      edits: [],
    })
    const young = forYoungMember(unread)
    expect(young.count).toBe(1)
    expect(young.blockIds).toEqual([])
    expect(young.firstBlockId).toBeNull()
  })

  it('jumps forward and wraps to the first unread block', () => {
    const blocks = [block('a', now + 1000), block('b', now + 2000), block('c', now + 3000)]
    const unread = unreadFor({ blocks, seenAt: now, viewerId: 'local', edits: [] })
    expect(nextUnreadBlockId(unread, blocks, 0)).toBe('b')
    expect(nextUnreadBlockId(unread, blocks, 2)).toBe('a')
    expect(
      nextUnreadBlockId(
        unreadFor({ blocks, seenAt: now + 10_000, viewerId: 'local', edits: [] }),
        blocks,
        0,
      ),
    ).toBeNull()
  })
})
