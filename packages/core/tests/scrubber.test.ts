import { describe, expect, it } from 'vitest'
import {
  cancelScrub,
  pageFromInput,
  pageOutOfRangeParams,
  releaseScrub,
  scrubLabel,
  scrubTo,
  startScrub,
} from '../src/reading/scrubber'

describe('the scrubber', () => {
  it('starts where the reader is', () => {
    expect(startScrub(4, 10)).toEqual({ page: 4, origin: 4, pageCount: 10, released: false })
  })

  it('clamps a drag to the document', () => {
    const state = startScrub(4, 10)
    expect(scrubTo(state, 99).page).toBe(10)
    expect(scrubTo(state, 0).page).toBe(1)
  })

  it('labels the page with its heading when there is one', () => {
    expect(scrubLabel(3)).toBe('3')
    expect(scrubLabel(3, '  The   second law ')).toBe('3 · The second law')
  })

  it('stores nothing until the finger lifts', () => {
    const dragging = scrubTo(startScrub(4, 10), 7)
    expect(dragging.released).toBe(false)
    expect(releaseScrub(dragging)).toEqual({ page: 7, commit: true })
  })

  it('goes back to where it started when canceled', () => {
    const dragging = scrubTo(startScrub(4, 10), 7)
    expect(cancelScrub(dragging)).toEqual({ page: 4, commit: false })
  })

  it('reads a typed page, Arabic-Indic digits included', () => {
    expect(pageFromInput(' 7 ', 10)).toBe(7)
    expect(pageFromInput('٧', 10)).toBe(7)
    expect(pageFromInput('۱۱', 20)).toBe(11)
    expect(pageFromInput('0', 10)).toBeNull()
    expect(pageFromInput('11', 10)).toBeNull()
    expect(pageFromInput('', 10)).toBeNull()
  })
})

describe('the out-of-range message names its range as values', () => {
  it('passes the first page and the last, never fewer than one page', () => {
    expect(pageOutOfRangeParams(12)).toEqual({ first: 1, n: 12 })
    expect(pageOutOfRangeParams(0)).toEqual({ first: 1, n: 1 })
  })
})
