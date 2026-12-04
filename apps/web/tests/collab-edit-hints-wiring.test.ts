/**
 * The page's side of COL-006: which live cursors become a hint on a row, what the hint is called,
 * and the cases that must stay quiet - yourself, a viewer, a read-only page, a block off screen.
 */
import { describe, expect, it } from 'vitest'
import type { RemoteCursor } from '../src/components/collab/useRemoteCursors'
import { hintsByBlock } from '../src/components/collab/edit-hints-view'

const cursor = (userId: string, over: Partial<RemoteCursor> = {}): RemoteCursor => ({
  userId,
  blockId: 'b1',
  anchor: 0,
  head: 0,
  movedAtMs: 0,
  color: '#0b7285',
  state: 'editing',
  ...over,
})

const now = 1_700_000_000_000

describe('hintsByBlock', () => {
  it('gives one hint per block with both names in it', () => {
    const hints = hintsByBlock([cursor('nour'), cursor('sam')], { now })
    const hint = hints.get('b1')
    expect(hints.size).toBe(1)
    expect(hint?.names).toEqual(['nour', 'sam'])
    expect(hint?.plural).toBe(true)
    expect(hint?.overlap).toBe(false)
  })

  it('never lists the local user in their own hint', () => {
    const hints = hintsByBlock([cursor('me'), cursor('nour')], { now, selfUserId: 'me' })
    expect(hints.get('b1')?.names).toEqual(['nour'])
    expect(hints.get('b1')?.plural).toBe(false)
  })

  it('drops a participant who is only viewing the page', () => {
    const hints = hintsByBlock([cursor('viewer', { state: 'viewing' })], { now })
    expect(hints.size).toBe(0)
  })

  it('says nothing on a read-only page', () => {
    const hints = hintsByBlock([cursor('nour')], { now, readOnly: true })
    expect(hints.size).toBe(0)
  })

  it('says nothing about a block that is not on screen', () => {
    const hints = hintsByBlock([cursor('nour', { blockId: 'b9' })], {
      now,
      visibleBlockIds: new Set(['b1']),
    })
    expect(hints.size).toBe(0)
  })

  it('marks the overlap while the local user is typing in the hinted row', () => {
    const hints = hintsByBlock([cursor('nour')], {
      now,
      typedBlockId: 'b1',
      typedAt: now - 1_000,
    })
    expect(hints.get('b1')?.overlap).toBe(true)
  })
})
