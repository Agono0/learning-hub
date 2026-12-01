import { describe, expect, it } from 'vitest'
import { keyAction, nextPart, previousPart, reorder, resumeAt, skipPart } from '../src/chunks/next'
import { emptyDone, markDone } from '../src/chunks/done'
import type { PageRange } from '../src/chunks/split'

const ABC: PageRange[] = [
  { id: 'a', name: 'A', start: 1, end: 30 },
  { id: 'b', name: 'B', start: 31, end: 70 },
  { id: 'c', name: 'C', start: 71, end: 100 },
]
const AT = new Date('2026-12-02T09:00:00Z')

describe('next and previous (TKN-005 rule 1)', () => {
  it('opens the part after the one holding the page', () => {
    expect(nextPart(ABC, 40)?.name).toBe('C')
    expect(previousPart(ABC, 40)?.name).toBe('A')
  })

  it('returns nothing past the last part and before the first', () => {
    expect(nextPart(ABC, 90)).toBeNull()
    expect(previousPart(ABC, 5)).toBeNull()
  })

  it('falls back to the first part not done when the page sits between parts', () => {
    const done = markDone(emptyDone(ABC), 'a', 'manual', AT)
    expect(nextPart(ABC, 0, done)?.name).toBe('B')
  })
})

describe('skip (TKN-005 rule 2)', () => {
  it('moves past the skipped part and reports it rather than completing it', () => {
    const outcome = skipPart(ABC, 'b')
    expect(outcome?.skipped.name).toBe('B')
    expect(outcome?.to?.name).toBe('C')
    expect(skipPart(ABC, 'c')?.to).toBeNull()
    expect(skipPart(ABC, 'missing')).toBeNull()
  })
})

describe('order edits (TKN-005 rule 3)', () => {
  it('moves a part without touching the ranges', () => {
    const reordered = reorder(ABC, 'c', 0)
    expect(reordered.map((part) => part.name)).toEqual(['C', 'A', 'B'])
    expect(reordered.find((part) => part.name === 'C')).toEqual(ABC[2])
  })

  it('clamps an index past the end and ignores an unknown part', () => {
    expect(reorder(ABC, 'a', 99).map((part) => part.name)).toEqual(['B', 'C', 'A'])
    expect(reorder(ABC, 'zz', 0).map((part) => part.name)).toEqual(['A', 'B', 'C'])
  })
})

describe('keyboard (TKN-005 rule 4)', () => {
  it('maps the keys the reader list uses', () => {
    expect(keyAction('ArrowDown')).toBe('next')
    expect(keyAction('j')).toBe('next')
    expect(keyAction('ArrowUp')).toBe('previous')
    expect(keyAction('Enter')).toBe('open')
    expect(keyAction('s')).toBe('skip')
    expect(keyAction('ArrowRight', true)).toBe('skip')
    expect(keyAction('Escape')).toBe('none')
  })
})

describe('resume (TKN-005 rule 5)', () => {
  it('resumes in the part holding the page', () => {
    expect(resumeAt(ABC, 40)).toEqual({ part: ABC[1]!, page: 40 })
  })

  it('opens the first part from before the start', () => {
    expect(resumeAt(ABC, 0)).toEqual({ part: ABC[0]!, page: 1 })
  })

  it('opens the first unfinished part from past the end, and the last part when all are done', () => {
    const done = markDone(emptyDone(ABC), 'a', 'manual', AT)
    expect(resumeAt(ABC, 500, done)).toEqual({ part: ABC[1]!, page: 31 })
    const all = markDone(
      markDone(markDone(emptyDone(ABC), 'a', 'manual', AT), 'b', 'manual', AT),
      'c',
      'manual',
      AT,
    )
    expect(resumeAt(ABC, 500, all)).toEqual({ part: ABC[2]!, page: 71 })
  })

  it('returns nothing for a document with no parts', () => {
    expect(resumeAt([], 5)).toBeNull()
  })
})
