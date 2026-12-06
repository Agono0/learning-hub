import { describe, expect, it } from 'vitest'
import {
  emptyReviewState,
  mergeSources,
  parseReviewState,
  statusCounts,
  toSummaryMarks,
} from '../src/lib/review-store'

const sources = [
  { id: 'hl-1', quote: 'the first thing', page: 2 },
  { id: 'hl-2', quote: 'the second thing', page: 3 },
]

describe('review store', () => {
  it('reads nothing back as an empty review rather than throwing', () => {
    expect(parseReviewState(null)).toEqual(emptyReviewState())
    expect(parseReviewState('not json')).toEqual(emptyReviewState())
    expect(parseReviewState('{"version":9}')).toEqual(emptyReviewState())
  })

  it('drops a stored entry whose status it does not know', () => {
    const stored = JSON.stringify({
      version: 1,
      mode: 'review',
      reviewers: [],
      entries: [
        { id: 'a', quote: 'kept', status: 'open', note: null, author: null, log: [] },
        { id: 'b', quote: 'dropped', status: 'approved', note: null, author: null, log: [] },
      ],
      pins: { pins: [], highWater: 0 },
      due: null,
      snapshot: null,
    })
    const state = parseReviewState(stored)
    expect(state.mode).toBe('review')
    expect(state.entries.map((entry) => entry.id)).toEqual(['a'])
  })

  it('gives each new comment the next number and does not renumber on a second merge', () => {
    const first = mergeSources(emptyReviewState(), sources)
    expect(first.pins.pins.map((pin) => pin.number)).toEqual([1, 2])
    const again = mergeSources(first, sources)
    expect(again.entries).toHaveLength(2)
    expect(again.pins.pins.map((pin) => pin.number)).toEqual([1, 2])
  })

  it('keeps a removed comment number out of circulation', () => {
    const state = mergeSources(emptyReviewState(), sources)
    const without = { ...state, pins: { ...state.pins, pins: state.pins.pins.slice(0, 1) } }
    const next = mergeSources(without, [{ id: 'hl-3', quote: 'a third thing', page: 4 }])
    expect(next.pins.pins.map((pin) => pin.number)).toEqual([1, 3])
  })

  it('maps the record to the shape the summary and compare modules read', () => {
    const state = mergeSources(emptyReviewState(), sources)
    const marks = toSummaryMarks(state)
    expect(marks.map((mark) => [mark.number, mark.page, mark.status])).toEqual([
      [1, 2, 'open'],
      [2, 3, 'open'],
    ])
  })

  it('counts every status', () => {
    const state = mergeSources(emptyReviewState(), sources)
    expect(statusCounts(state)).toEqual({ open: 2, accepted: 0, rejected: 0, done: 0 })
  })
})
