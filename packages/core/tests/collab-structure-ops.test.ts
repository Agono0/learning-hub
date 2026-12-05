import { describe, expect, it } from 'vitest'
import {
  UNLOADED_TIMEOUT_MS,
  UnloadedQueue,
  applyStructureOp,
  formerParent,
  isDescendant,
  type BlockNode,
  type StructureOp,
} from '../src/collaborative/structure-ops'

const blocks: BlockNode[] = [
  { id: 'a', parentId: null, position: 1, text: 'A' },
  { id: 'b', parentId: 'a', position: 1, text: 'B' },
  { id: 'c', parentId: 'a', position: 2, text: 'C' },
  { id: 'd', parentId: null, position: 2, text: 'D', deleted: true },
  { id: 'e', parentId: null, position: 3, text: 'Hello' },
]
const loaded = new Set(['a', 'b', 'c', 'd', 'e'])

function move(overrides: Partial<Extract<StructureOp, { kind: 'move' }>> = {}): StructureOp {
  return {
    kind: 'move',
    blockId: 'b',
    parentId: 'c',
    position: 1,
    clock: 1,
    deviceId: 'x',
    ...overrides,
  }
}

describe('structure tree', () => {
  it('knows descendants', () => {
    expect(isDescendant(blocks, 'a', 'b')).toBe(true)
    expect(isDescendant(blocks, 'b', 'a')).toBe(false)
  })

  it('finds a former parent', () => {
    expect(formerParent(blocks, 'b')).toBe('a')
  })
})

describe('applyStructureOp move', () => {
  it('moves a block into a live parent', () => {
    const out = applyStructureOp(blocks, move(), loaded)
    expect(out.blocks.find((b) => b.id === 'b')?.parentId).toBe('c')
    expect(out.repairs).toEqual([])
  })

  it('repairs a move into a deleted parent', () => {
    const out = applyStructureOp(blocks, move({ parentId: 'd' }), loaded)
    expect(out.blocks.find((b) => b.id === 'b')?.parentId).toBeNull()
    expect(out.repairs).toHaveLength(1)
  })

  it('rejects a cycle', () => {
    const out = applyStructureOp(blocks, move({ blockId: 'a', parentId: 'b' }), loaded)
    expect(out.rejection).toBe('cycle_rejected')
  })

  it('rejects a move into itself', () => {
    const out = applyStructureOp(blocks, move({ blockId: 'a', parentId: 'a' }), loaded)
    expect(out.rejection).toBe('cycle_rejected')
  })

  it('queues an op for an unloaded block', () => {
    const out = applyStructureOp(blocks, move({ blockId: 'z' }), loaded)
    expect(out.queued).toBe(true)
  })
})

describe('applyStructureOp indent and split', () => {
  it('does nothing when indenting the first block', () => {
    const out = applyStructureOp(
      blocks,
      { kind: 'indent', blockId: 'a', clock: 1, deviceId: 'x' },
      loaded,
    )
    expect(out.blocks).toEqual(blocks)
  })

  it('indents a later block', () => {
    const out = applyStructureOp(
      blocks,
      { kind: 'indent', blockId: 'b', clock: 1, deviceId: 'x' },
      loaded,
    )
    expect(out.blocks.find((b) => b.id === 'b')?.position).toBe(1.5)
  })

  it('splits at the offset', () => {
    const out = applyStructureOp(
      blocks,
      { kind: 'split', blockId: 'e', offset: 2, newBlockId: 'e2', clock: 1, deviceId: 'x' },
      loaded,
    )
    expect(out.blocks.find((b) => b.id === 'e')?.text).toBe('He')
    expect(out.blocks.find((b) => b.id === 'e2')?.text).toBe('llo')
  })
})

describe('applyStructureOp merge', () => {
  it('appends the source text and deletes the source', () => {
    const out = applyStructureOp(
      blocks,
      { kind: 'merge', blockId: 'b', intoBlockId: 'c', clock: 1, deviceId: 'x' },
      loaded,
    )
    expect(out.blocks.find((b) => b.id === 'c')?.text).toBe('CB')
    expect(out.blocks.find((b) => b.id === 'b')?.deleted).toBe(true)
  })
})

describe('UnloadedQueue', () => {
  it('drains the ops for a block that just loaded', () => {
    const queue = new UnloadedQueue()
    queue.push(move({ blockId: 'z' }), 0)
    queue.push(move({ blockId: 'z', position: 2 }), 1)
    expect(queue.size).toBe(2)
    expect(queue.drain('z')).toHaveLength(2)
    expect(queue.size).toBe(0)
  })

  it('expires an op after 30 s', () => {
    const queue = new UnloadedQueue()
    queue.push(move({ blockId: 'z' }), 0)
    expect(queue.expire(UNLOADED_TIMEOUT_MS - 1)).toHaveLength(0)
    expect(queue.expire(UNLOADED_TIMEOUT_MS)).toHaveLength(1)
  })
})
