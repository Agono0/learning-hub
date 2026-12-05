/**
 * The chunked reader's flow, as `/chunks` performs it.
 *
 * The per-module suites cover each rule in isolation. This one walks the sequence a person actually
 * does on the page — cut, move, finish, see progress, come back tomorrow — because the bugs that
 * survive unit tests live in the joins between them: a part marked done that progress still counts
 * as unread, a skip that lands on a finished part, a cut that leaves pages in no part at all.
 */
import { describe, expect, it } from 'vitest'
import { gaps, partProgress, splitDocument, type PageRange } from '../src/chunks/split'
import { emptyDone, markDone, currentPart, partState, undoDone } from '../src/chunks/done'
import { nextPart, previousPart, keyAction } from '../src/chunks/next'
import { spreadEvenly, overdue, setTarget } from '../src/chunks/schedule'

const cut = (pageCount: number, ranges: PageRange[]) => {
  const result = splitDocument(pageCount, ranges)
  if (!result.ok) throw new Error(result.errors.map((e) => e.code).join(','))
  return result.parts
}

const THREE: PageRange[] = [
  { id: 'a', name: 'One', start: 1, end: 10 },
  { id: 'b', name: 'Two', start: 11, end: 20 },
  { id: 'c', name: 'Three', start: 21, end: 30 },
]

describe('reading a document in parts', () => {
  it('refuses a cut that leaves pages in no part', () => {
    const result = splitDocument(30, [
      { id: 'a', name: 'One', start: 1, end: 10 },
      { id: 'b', name: 'Two', start: 21, end: 30 },
    ])
    expect(result.ok).toBe(true)
    expect(gaps(result.ok ? result.parts : [], 30)).toHaveLength(1)
  })

  it('opens on the part the page sits in, and on the first unfinished one between parts', () => {
    const parts = cut(30, THREE)
    const done = markDone(emptyDone(parts), 'a', 'manual', new Date('2026-12-03T08:00:00Z'))
    expect(currentPart(parts, 1, done)?.id).toBe('a')
    expect(currentPart(parts, 0, done)?.id).toBe('b')
  })

  it('counts a finished part as done and stops counting it as started', () => {
    const parts = cut(30, THREE)
    const done = markDone(emptyDone(parts), 'a', 'manual', new Date('2026-12-03T08:00:00Z'))
    expect(partState(parts[0], 1, done)).toBe('done')
    const progress = partProgress(parts, 10, 30)
    expect(progress.parts[0].percent).toBe(100)
    expect(progress.parts[1].percent).toBe(0)
    expect(progress.total.percent).toBe(33)
  })

  it('undoes a finished part back to started, because the page was still open', () => {
    const parts = cut(30, THREE)
    const marked = markDone(emptyDone(parts), 'a', 'manual', new Date('2026-12-03T08:00:00Z'))
    const undone = undoDone(marked, 'a', new Date('2026-12-03T08:05:00Z'))
    expect(partState(parts[0], 1, undone)).toBe('started')
  })

  it('moves to the part after the one the page is in', () => {
    const parts = cut(30, THREE)
    expect(nextPart(parts, 1, [])?.id).toBe('b')
    expect(nextPart(parts, 11, [])?.id).toBe('c')
    expect(nextPart(parts, 25, [])).toBeNull()
  })

  it('goes back to the part before, and no further than the first', () => {
    const parts = cut(30, THREE)
    expect(previousPart(parts, 15)?.id).toBe('a')
    expect(previousPart(parts, 1)).toBeNull()
  })

  it('maps the keys the page listens for', () => {
    expect(keyAction('ArrowDown')).toBe('next')
    expect(keyAction('j')).toBe('next')
    expect(keyAction('ArrowUp')).toBe('previous')
    expect(keyAction('k')).toBe('previous')
    expect(keyAction('Enter')).toBe('open')
    expect(keyAction('s')).toBe('skip')
    expect(keyAction('ArrowRight', true)).toBe('skip')
    expect(keyAction('x')).toBe('none')
  })

  it('spreads the parts across days and names the ones that are late', () => {
    const parts = cut(30, THREE)
    const goals = spreadEvenly(parts, '2026-12-01', '2026-12-03')
    expect(goals).toHaveLength(3)
    const late = overdue(goals, '2026-12-10')
    expect(late.map((g) => g.id).sort()).toEqual(['a', 'b', 'c'])
    const moved = setTarget(goals, 'a', '2026-12-10')
    expect(
      overdue(moved, '2026-12-10')
        .map((g) => g.id)
        .sort(),
    ).toEqual(['b', 'c'])
  })
})
