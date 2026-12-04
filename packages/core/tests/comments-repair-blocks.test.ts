/** Candidates for putting an orphaned thread back, searched block by block (spec PGS-311). */
import { describe, expect, it } from 'vitest'
import { findReanchorCandidatesInBlocks } from '../src/comments/repair'

const blocks = [
  { blockId: 'b1', text: 'alpha quick beta' },
  { blockId: 'b2', text: 'nothing here' },
  { blockId: 'b3', text: 'gamma quick delta' },
]

describe('findReanchorCandidatesInBlocks', () => {
  it('names the block each range belongs to, and finds the quote in two blocks', () => {
    const found = findReanchorCandidatesInBlocks(blocks, 'quick')
    expect(found).toHaveLength(2)
    expect(found[0]).toMatchObject({ blockId: 'b1', startOffset: 6, endOffset: 11 })
    expect(found[1]).toMatchObject({ blockId: 'b3', startOffset: 6, endOffset: 11 })
    expect(found[0].blockId).not.toBe(found[1].blockId)
  })

  it('offers both matches inside one block when that block holds the quote twice', () => {
    const found = findReanchorCandidatesInBlocks(
      [{ blockId: 'b1', text: 'quick and quick' }],
      'quick',
    )
    expect(found.map((c) => [c.blockId, c.startOffset])).toEqual([
      ['b1', 0],
      ['b1', 10],
    ])
  })

  it('stops at the limit across blocks', () => {
    const found = findReanchorCandidatesInBlocks(blocks, 'quick', 1)
    expect(found).toHaveLength(1)
    expect(found[0].blockId).toBe('b1')
  })

  it('offers nothing when no block has the quote, and nothing for an empty quote', () => {
    expect(findReanchorCandidatesInBlocks(blocks, 'gone')).toEqual([])
    expect(findReanchorCandidatesInBlocks(blocks, '')).toEqual([])
  })
})
