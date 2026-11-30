import { describe, expect, it } from 'vitest'
import {
  blockAllows,
  copyOfBlock,
  isBlockLocked,
  lockBlock,
  lockedBlockKey,
  refusePatch,
  unlockBlock,
} from '../src/blocks/locked'
import { textToRuns } from '../src/blocks/text'
import type { Block } from '../src/blocks/tree'

function block(id: string, props: Record<string, unknown> = {}): Block {
  return {
    id,
    pageId: 'page-1',
    parentId: null,
    type: 'quote',
    props,
    text: textToRuns('Keep me as I am'),
    position: id,
    createdAt: 1,
    updatedAt: 1,
    deletedAt: null,
  }
}

describe('locked block (DSG-15000)', () => {
  it('locks and unlocks without touching text, kind or place', () => {
    const b = block('a')
    const locked = lockBlock(b)
    expect(isBlockLocked(locked)).toBe(true)
    expect(locked.text).toEqual(b.text)
    expect(locked.type).toBe('quote')
    expect(locked.position).toBe('a')
    expect(unlockBlock(locked).props).toEqual({})
  })

  it('never counts a long or old block as locked', () => {
    expect(isBlockLocked(block('a', { locked: 'yes' }))).toBe(false)
    expect(isBlockLocked(block('a'))).toBe(false)
  })

  it('does not mutate its input', () => {
    const b = block('a')
    lockBlock(b)
    expect(b.props.locked).toBeUndefined()
  })
})

describe('editing a locked block (DSG-15001)', () => {
  const locked = lockBlock(block('a'))

  it('allows only reading and copying', () => {
    expect(blockAllows(locked, 'read')).toBe(true)
    expect(blockAllows(locked, 'copy')).toBe(true)
    for (const e of ['type', 'delete', 'move', 'drag', 'kind', 'text'] as const) {
      expect(blockAllows(locked, e)).toBe(false)
      expect(blockAllows(block('b'), e)).toBe(true)
    }
  })

  it('refuses a patch except a bare unlock', () => {
    expect(refusePatch(locked, ['text'])).toMatchObject({ refused: true, code: 'block_locked' })
    expect(refusePatch(locked, ['locked', 'text'])).toMatchObject({ refused: true })
    expect(refusePatch(locked, ['locked'])).toEqual({ refused: false })
    expect(refusePatch(block('b'), ['text'])).toEqual({ refused: false })
  })

  it('copies unlocked with the same text and kind', () => {
    const copy = copyOfBlock(locked, 'z')
    expect(copy.id).toBe('z')
    expect(isBlockLocked(copy)).toBe(false)
    expect(copy.text).toEqual(locked.text)
    expect(copy.type).toBe('quote')
  })

  it('swallows typing, delete and the move chord silently, and keeps copy', () => {
    expect(lockedBlockKey(locked, { key: 'x' })).toBe('ignore')
    expect(lockedBlockKey(locked, { key: 'Delete' })).toBe('ignore')
    expect(lockedBlockKey(locked, { key: 'ArrowUp', altKey: true })).toBe('ignore')
    expect(lockedBlockKey(locked, { key: 'c', ctrlKey: true })).toBe('pass')
    expect(lockedBlockKey(locked, { key: 'ArrowDown' })).toBe('pass')
    expect(lockedBlockKey(block('b'), { key: 'Delete' })).toBe('pass')
  })
})
