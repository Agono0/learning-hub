import { describe, expect, it } from 'vitest'
import { applyAutoFinish, bulkFinish, markFinished, visibleInContinue } from '../src/resume/finish'
import type { DocState } from '../src/resume/finish'

const doc = (docId: string, percent: number): DocState => ({ docId, percent, finished: false })

describe('finished and reopen (RSM-005)', () => {
  it('hides a finished document from continue', () => {
    const states = [markFinished(doc('d1', 40), true), doc('d2', 10)]
    expect(visibleInContinue(states).map((s) => s.docId)).toEqual(['d2'])
  })

  it('reopens without resetting the position', () => {
    const reopened = markFinished(markFinished(doc('d1', 40), true), false)
    expect(reopened).toEqual({ docId: 'd1', percent: 40, finished: false })
  })

  it('auto finishes at 98 percent only when the reader turned it on', () => {
    expect(applyAutoFinish(doc('d1', 98), false).finished).toBe(false)
    expect(applyAutoFinish(doc('d1', 98), true).finished).toBe(true)
    expect(applyAutoFinish(doc('d1', 97.9), true).finished).toBe(false)
  })

  it('never un-finishes a document through the auto rule', () => {
    const finished = markFinished(doc('d1', 20), true)
    expect(applyAutoFinish(finished, true).finished).toBe(true)
  })

  it('finishes only the documents it is given', () => {
    const states = [doc('d1', 0), doc('d2', 0), doc('d3', 0)]
    expect(bulkFinish(states, ['d1', 'd3'], true).map((s) => s.finished)).toEqual([
      true,
      false,
      true,
    ])
  })
})
