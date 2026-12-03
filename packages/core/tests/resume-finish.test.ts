import { describe, expect, it } from 'vitest'
import {
  AUTO_FINISH_PERCENT,
  markFinished,
  markManyFinished,
  progressStateKey,
  reopen,
  showsInContinue,
} from '../src/resume/finish'

describe('finished documents', () => {
  it('hides a finished document from the continue card', () => {
    const doc = markFinished({ percent: 40 }, '2026-12-01T10:00:00Z')
    expect(showsInContinue(doc)).toBe(false)
  })

  it('keeps the position when marking finished and when reopening', () => {
    const finished = markFinished({ percent: 40 }, '2026-12-01T10:00:00Z')
    expect(finished.percent).toBe(40)
    const opened = reopen(finished)
    expect(opened).toMatchObject({ percent: 40, finished: false })
    expect(showsInContinue(opened)).toBe(true)
  })

  it('finishes at 98 percent only when the reader asked for that rule', () => {
    const doc = { percent: AUTO_FINISH_PERCENT }
    expect(showsInContinue(doc, { autoFinish: true })).toBe(false)
    expect(showsInContinue(doc, { autoFinish: false })).toBe(true)
  })

  it('marks many at once by id', () => {
    const docs = [
      { id: 'a', percent: 10 },
      { id: 'b', percent: 20 },
    ]
    const marked = markManyFinished(docs, ['b'], '2026-12-01T10:00:00Z')
    expect(marked.map((d) => d.finished)).toEqual([undefined, true])
  })

  it('names the state in words', () => {
    expect(progressStateKey({ percent: 10, finished: true })).toBe('l6.reader.finish.finished')
    expect(progressStateKey({ percent: 10 })).toBe('l6.reader.finish.reading')
  })
})
