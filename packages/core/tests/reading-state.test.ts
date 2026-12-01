import { describe, expect, it } from 'vitest'
import {
  DEFAULT_STATE,
  inPaceViews,
  onProgress,
  onReopen,
  setManually,
  stateChip,
  type StateRecord,
} from '../src/reading/state'
import { en } from '../src/i18n/catalogs/en'
import { ar } from '../src/i18n/catalogs/ar'

const unread: StateRecord = DEFAULT_STATE
const reading: StateRecord = { state: 'reading', source: 'auto' }
const finished: StateRecord = { state: 'finished', source: 'auto' }

describe('reading state (SHE-003)', () => {
  it('starts unread and moves to reading once the reader is past the first page', () => {
    expect(onProgress(unread, { page: 1, pages: 100, percent: 0 }).next).toEqual(unread)
    expect(onProgress(unread, { page: 2, pages: 100, percent: 1 }).next).toEqual(reading)
    expect(onProgress(unread, { page: 1, pages: null, percent: 12 }).next).toEqual(reading)
  })

  it('reaching the end sets finished, and says progress set it', () => {
    expect(onProgress(reading, { page: 100, pages: 100, percent: 100 }).next).toEqual(finished)
    expect(onProgress(reading, { page: 4, pages: null, percent: 99.6 }).next).toEqual(finished)
  })

  it('a finished document stays finished when it is reopened or scrolled back', () => {
    expect(onReopen(finished).next).toEqual(finished)
    expect(onProgress(finished, { page: 3, pages: 100, percent: 3 }).next).toEqual(finished)
  })

  it('a manual finish is recorded as manual, and pausing is only ever the reader', () => {
    const manual = setManually(reading, 'finished')
    expect(manual.next).toEqual({ state: 'finished', source: 'manual' })
    expect(manual.undo).toEqual(reading)
    const paused = setManually(reading, 'paused')
    expect(paused.next).toEqual({ state: 'paused', source: 'manual' })
    // Progress never pauses a document on its own.
    expect(onProgress(reading, { page: 50, pages: 100, percent: 50 }).next.state).toBe('reading')
  })

  it('a paused document drops out of the pace views', () => {
    expect(inPaceViews({ state: 'paused', source: 'manual' })).toBe(false)
    expect(inPaceViews(reading)).toBe(true)
    expect(inPaceViews(unread)).toBe(true)
  })

  it('every change answers with the state to undo it', () => {
    expect(onProgress(unread, { page: 2, pages: 10, percent: 20 }).undo).toEqual(unread)
    expect(setManually(finished, 'reading').undo).toEqual(finished)
  })

  it('the state is a word and a shape, never color alone', () => {
    const shapes = new Set<string>()
    for (const state of ['unread', 'reading', 'finished', 'paused'] as const) {
      const chip = stateChip(state)
      expect(en[chip.wordKey], chip.wordKey).toBeTruthy()
      expect(ar[chip.wordKey], chip.wordKey).toBeTruthy()
      shapes.add(chip.shape)
    }
    expect(shapes.size).toBe(4)
  })
})
