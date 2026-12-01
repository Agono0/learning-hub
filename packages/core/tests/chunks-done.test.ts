import { describe, expect, it } from 'vitest'
import {
  autoComplete,
  currentPart,
  emptyDone,
  markDone,
  mergeDone,
  partState,
  stateKey,
  undoDone,
} from '../src/chunks/done'
import type { PageRange } from '../src/chunks/split'

const ABC: PageRange[] = [
  { id: 'a', name: 'A', start: 1, end: 30 },
  { id: 'b', name: 'B', start: 31, end: 70 },
  { id: 'c', name: 'C', start: 71, end: 100 },
]
const AT = new Date('2026-12-02T09:00:00Z')

describe('marking a part done (TKN-003 rules 1 to 3)', () => {
  it('records which kind of done it was', () => {
    const done = markDone(emptyDone(ABC), 'a', 'manual', AT)
    expect(done[0]).toEqual({
      id: 'a',
      doneAt: AT.toISOString(),
      source: 'manual',
      updatedAt: AT.toISOString(),
    })
    expect(done[1]!.doneAt).toBeNull()
  })

  it('updates the same part instead of adding a second record', () => {
    const once = markDone(emptyDone(ABC), 'a', 'manual', AT)
    const twice = markDone(once, 'a', 'auto', new Date('2026-12-02T10:00:00Z'))
    expect(twice).toHaveLength(3)
    expect(twice[0]!.source).toBe('auto')
  })

  it('undoes one part and leaves the others done', () => {
    const done = markDone(markDone(emptyDone(ABC), 'a', 'manual', AT), 'b', 'manual', AT)
    const undone = undoDone(done, 'a', new Date('2026-12-02T11:00:00Z'))
    expect(undone[0]).toEqual({
      id: 'a',
      doneAt: null,
      source: null,
      updatedAt: '2026-12-02T11:00:00.000Z',
    })
    expect(undone[1]!.doneAt).toBe(AT.toISOString())
  })
})

describe('reading completes a part by itself (TKN-003 rule 1)', () => {
  it('marks every part the reader has passed the end of', () => {
    const done = autoComplete(ABC, 45, emptyDone(ABC), AT)
    expect(done.map((entry) => entry.source)).toEqual(['auto', null, null])
  })

  it('does not overwrite a part the reader marked done by hand', () => {
    const manual = markDone(emptyDone(ABC), 'a', 'manual', new Date('2026-12-01T09:00:00Z'))
    const done = autoComplete(ABC, 45, manual, AT)
    expect(done[0]).toEqual({
      id: 'a',
      doneAt: '2026-12-01T09:00:00.000Z',
      source: 'manual',
      updatedAt: '2026-12-01T09:00:00.000Z',
    })
  })
})

describe('the state a row shows (TKN-003 rule 3)', () => {
  it('separates done, started and not started', () => {
    const done = markDone(emptyDone(ABC), 'a', 'auto', AT)
    expect(partState(ABC[0]!, 45, done)).toBe('done')
    expect(partState(ABC[1]!, 45, done)).toBe('started')
    expect(partState(ABC[2]!, 45, done)).toBe('notStarted')
  })

  it('words an automatic completion differently from a manual one', () => {
    expect(stateKey('done', 'auto')).toBe('l6.chunks.doneAuto')
    expect(stateKey('done', 'manual')).toBe('l6.chunks.done')
    expect(stateKey('started')).toBe('l6.chunks.started')
  })
})

describe('two devices (TKN-003 rule 4)', () => {
  it('keeps the later change for a part, so an undo after a done stays undone', () => {
    const local = markDone(emptyDone(ABC), 'a', 'manual', new Date('2026-12-02T10:00:00Z'))
    const remote = undoDone(
      markDone(emptyDone(ABC), 'a', 'manual', AT),
      'a',
      new Date('2026-12-02T10:05:00Z'),
    )
    const merged = mergeDone(local, remote)
    expect(merged[0]!.doneAt).toBeNull()
  })

  it('takes the part a device knows about and the other does not', () => {
    const local = markDone(emptyDone(ABC), 'a', 'manual', AT)
    const remote = markDone(emptyDone(ABC), 'b', 'manual', AT)
    const merged = mergeDone(local, remote)
    expect(merged.map((entry) => entry.doneAt !== null)).toEqual([true, true, false])
  })
})

describe('where the reader is', () => {
  it('returns the part holding the page, or the first one not done between parts', () => {
    expect(currentPart(ABC, 40, emptyDone(ABC))?.name).toBe('B')
    const done = markDone(emptyDone(ABC), 'a', 'manual', AT)
    expect(currentPart(ABC, 60, done)?.name).toBe('B')
  })
})
