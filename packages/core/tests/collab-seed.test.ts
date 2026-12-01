import { describe, expect, it } from 'vitest'
import {
  PageDoc,
  SEED_REPLICA,
  isCollabTextBlock,
  opStorageKey,
  seedOps,
} from '../src/collab-merge'

const blocks = [
  { id: 'b1', text: 'Hello' },
  { id: 'b2', text: '' },
  { id: 'b3', text: 'مرحبا 😀' },
]

describe('seedOps', () => {
  it('rebuilds the blocks and their text', () => {
    const doc = new PageDoc('me')
    doc.merge(seedOps(blocks))
    expect(doc.serialize()).toEqual(blocks)
  })

  it('is deterministic, so a retry stores the same keys', () => {
    const a = seedOps(blocks).map(opStorageKey)
    const b = seedOps(blocks).map(opStorageKey)
    expect(a).toEqual(b)
    expect(new Set(a).size).toBe(a.length)
  })

  it('writes every insert as the seed replica', () => {
    for (const op of seedOps(blocks)) {
      if (op.k === 'bi' || op.k === 'ti') expect(op.id.r).toBe(SEED_REPLICA)
    }
  })

  it('lets a peer edit after the seed and converge in any order', () => {
    const seed = seedOps(blocks)
    const a = new PageDoc('A')
    const b = new PageDoc('B')
    a.merge(seed)
    b.merge(seed)
    const opsA = a.insertText('b1', 5, '!')
    const opsB = b.insertText('b1', 0, '>')
    a.merge(opsB)
    b.merge(opsA)
    expect(a.toJSON()).toBe(b.toJSON())
    expect(a.textOf('b1')).toBe('>Hello!')
  })

  it('seeds an empty page with no ops', () => {
    expect(seedOps([])).toEqual([])
  })

  it('knows which block types carry text', () => {
    expect(isCollabTextBlock('paragraph')).toBe(true)
    expect(isCollabTextBlock('image')).toBe(false)
  })
})
