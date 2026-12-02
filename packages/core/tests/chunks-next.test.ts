import { describe, expect, it } from 'vitest'
import { nextPart, reorder, resumePart } from '../src/chunks/next'

const parts = [
  { id: 'A', name: 'A', start: 1, end: 30 },
  { id: 'B', name: 'B', start: 31, end: 70 },
  { id: 'C', name: 'C', start: 71, end: 100 },
]

describe('reading in the order of the parts (18.61 TKN-005)', () => {
  it('continues with the next part in order', () => {
    expect(nextPart(parts, 'A')?.id).toBe('B')
    expect(nextPart(parts, 'C')).toBeNull()
  })

  it('skips a part that is already done', () => {
    expect(nextPart(parts, 'A', { done: { B: true } })?.id).toBe('C')
    // Skipping is the same walk without the skip, for a reader who asks for it.
    expect(nextPart(parts, 'A', { done: { B: true }, skipDone: false })?.id).toBe('B')
  })

  it('starts at the page the reader is on when no part is current', () => {
    expect(nextPart(parts, null, { currentPage: 45 })?.id).toBe('B')
    expect(nextPart(parts, null, { currentPage: 0 })?.id).toBe('A')
  })

  it('an order edit keeps the parts it was not told about, at the end', () => {
    expect(reorder(parts, ['C', 'A']).map((part) => part.id)).toEqual(['C', 'A', 'B'])
    expect(reorder(parts, ['C', 'nope', 'C']).map((part) => part.id)).toEqual(['C', 'A', 'B'])
  })

  it('resumes in the part holding the page, else the next one that starts after it', () => {
    expect(resumePart(parts, 40)?.id).toBe('B')
    expect(resumePart(parts, 0)?.id).toBe('A')
    expect(resumePart([parts[1]!, parts[2]!], 10)?.id).toBe('B')
  })
})
