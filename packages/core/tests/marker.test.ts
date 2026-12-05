import { describe, expect, it } from 'vitest'
import {
  MARKER_LABEL_KEY,
  markerEnabled,
  markerFor,
  resumeAnnouncement,
} from '../src/reading/marker'

describe('the reading marker', () => {
  it('points at the last paragraph read on this page', () => {
    const marker = markerFor({ paragraphId: 'p12', page: 4 }, 4)
    expect(marker).toEqual({ paragraphId: 'p12', labelKey: MARKER_LABEL_KEY })
  })

  it('clears when the reader is on another page', () => {
    expect(markerFor({ paragraphId: 'p12', page: 4 }, 5)).toBeNull()
  })

  it('is absent when nothing was recorded or the reader turned it off', () => {
    expect(markerFor(null, 4)).toBeNull()
    expect(markerFor({ paragraphId: null, page: 4 }, 4)).toBeNull()
    expect(markerFor({ paragraphId: 'p12', page: 4 }, 4, { enabled: false })).toBeNull()
  })

  it('is on unless the reader turned it off', () => {
    expect(markerEnabled(undefined)).toBe(true)
    expect(markerEnabled('false')).toBe(false)
  })

  it('announces the same words the bar shows, and nothing when there is no marker', () => {
    expect(resumeAnnouncement(markerFor({ paragraphId: 'p1', page: 1 }, 1))).toBe(MARKER_LABEL_KEY)
    expect(resumeAnnouncement(null)).toBe('')
  })
})
