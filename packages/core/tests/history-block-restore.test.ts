import { describe, expect, it } from 'vitest'
import { HistoryError, restoreSelectedBlocks, type StoredBlock } from '../src/history/index'

const b = (id: string, parentId: string | null, text: string, position = id): StoredBlock => ({
  id,
  parentId,
  type: 'paragraph',
  props: {},
  text: [{ t: text }],
  position,
  deletedAt: null,
})
const NOW = 1_800_000_000_000

describe('restoreSelectedBlocks', () => {
  const version = [b('a', null, 'A old'), b('a1', 'a', 'A1 old'), b('c', null, 'C old')]
  const current = [
    b('a', null, 'A new'),
    b('a2', 'a', 'A2 new'),
    b('c', null, 'C new'),
    b('d', null, 'D new'),
  ]

  it('replaces the selection and its descendants and nothing else', () => {
    const r = restoreSelectedBlocks(current, version, ['a'], NOW)
    const live = r.blocks.filter((x) => x.deletedAt === null).map((x) => x.id)
    expect(live.sort()).toEqual(['a', 'a1', 'c', 'd'])
    expect(r.blocks.find((x) => x.id === 'a')?.text).toEqual([{ t: 'A old' }])
    expect(r.blocks.find((x) => x.id === 'c')?.text).toEqual([{ t: 'C new' }])
    expect(r.blocks.find((x) => x.id === 'd')?.text).toEqual([{ t: 'D new' }])
    expect(r.replaced).toEqual(['a'])
    expect(r.added).toEqual(['a1'])
    expect(r.removed).toEqual(['a2'])
  })

  it('soft-deletes a current descendant that the version did not have', () => {
    const r = restoreSelectedBlocks(current, version, ['a'], NOW)
    expect(r.blocks.find((x) => x.id === 'a2')?.deletedAt).toBe(NOW)
  })

  it('brings back a block that was deleted after the version', () => {
    const gone = current.filter((x) => x.id !== 'c')
    const r = restoreSelectedBlocks(gone, version, ['c'], NOW)
    expect(r.added).toEqual(['c'])
    expect(r.blocks.find((x) => x.id === 'c')?.deletedAt).toBeNull()
  })

  it('sends a block to the root when its old parent is gone', () => {
    const v = [b('p', null, 'P'), b('k', 'p', 'K')]
    const r = restoreSelectedBlocks([b('z', null, 'Z')], v, ['k'], NOW)
    expect(r.blocks.find((x) => x.id === 'k')?.parentId).toBeNull()
  })

  it('refuses an empty selection and an id the version does not have', () => {
    expect(() => restoreSelectedBlocks(current, version, [], NOW)).toThrow(HistoryError)
    expect(() => restoreSelectedBlocks(current, version, ['nope'], NOW)).toThrow(HistoryError)
  })
})
