/** In-page find (spec 09 COL-124 rules 1-6). */
import { describe, expect, it } from 'vitest'
import { countMessageKey, findInBlocks, nextMatch } from '../src/search/page-find'

const blocks = [
  { id: 'b1', text: 'Plan the plan' },
  { id: 'b2', text: 'nothing here' },
  { id: 'b3', text: 'a plan inside', collapsed: true },
]

describe('count and jumps are one list', () => {
  it('lists every occurrence in reading order and counts per block', () => {
    const r = findInBlocks(blocks, 'plan')
    expect(r.total).toBe(3)
    expect(r.matches.map((m) => m.blockId)).toEqual(['b1', 'b1', 'b3'])
    expect(r.perBlock).toEqual([
      { blockId: 'b1', count: 2 },
      { blockId: 'b3', count: 1 },
    ])
    expect(r.matches.length).toBe(r.total)
  })

  it('searches a collapsed block and says the jump must expand it', () => {
    const r = findInBlocks(blocks, 'inside')
    expect(r.matches).toHaveLength(1)
    expect(r.matches[0]!.expandOnJump).toBe(true)
    expect(findInBlocks(blocks, 'Plan').matches[0]!.expandOnJump).toBe(false)
  })

  it('cannot see a block it was not given', () => {
    const r = findInBlocks([blocks[0]!], 'inside')
    expect(r.total).toBe(0)
  })

  it('wraps next and previous', () => {
    expect(nextMatch(3, -1)).toBe(0)
    expect(nextMatch(3, -1, -1)).toBe(2)
    expect(nextMatch(3, 2)).toBe(0)
    expect(nextMatch(3, 0, -1)).toBe(2)
    expect(nextMatch(0, -1)).toBe(-1)
  })
})

describe('Arabic diacritics', () => {
  const text = 'كَتَبَ الطالبُ الدرسَ'
  it('does not match through diacritics by default', () => {
    expect(findInBlocks([{ id: 'a', text }], 'كتب').total).toBe(0)
  })

  it('matches through them when the option is on, ranges index the stored text', () => {
    const r = findInBlocks([{ id: 'a', text }], 'كتب', { ignoreDiacritics: true })
    expect(r.total).toBe(1)
    const m = r.matches[0]!
    // The range covers the base letters and the marks attached to them, byte for byte.
    expect(text.slice(m.start, m.end)).toBe('كَتَبَ')
  })
})

describe('the count line', () => {
  it('says what it is searching while loading, rather than a growing count', () => {
    const r = findInBlocks(blocks, 'plan', { loading: true })
    expect(countMessageKey(r, 'plan')).toBe('collab.find.loading')
  })
  it('picks idle, none, count and collapsed-count', () => {
    expect(countMessageKey(findInBlocks(blocks, ''), '')).toBe('collab.find.idle')
    expect(countMessageKey(findInBlocks(blocks, 'zzz'), 'zzz')).toBe('collab.find.none')
    expect(countMessageKey(findInBlocks([blocks[0]!], 'plan'), 'plan')).toBe('collab.find.count')
    expect(countMessageKey(findInBlocks(blocks, 'plan'), 'plan')).toBe('collab.find.countCollapsed')
  })
})
