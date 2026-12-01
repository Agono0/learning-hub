import { describe, expect, it } from 'vitest'
import {
  INK_RESUME_KEYS,
  INK_ZOOM_MAX,
  INK_ZOOM_MIN,
  inkResumeAfterCrash,
  inkResumeFor,
  inkResumeState,
} from '../src/resume/ink'

describe('notebook resume', () => {
  it('opens a notebook that was never opened on page one at fit', () => {
    expect(inkResumeFor(null)).toEqual({ page: 1, zoom: 1, toolId: null })
  })

  it('restores the page, the zoom and the tool in hand', () => {
    expect(inkResumeFor({ page: 7, zoom: 2, toolId: 'pen-blue' })).toEqual({
      page: 7,
      zoom: 2,
      toolId: 'pen-blue',
    })
  })

  it('clamps a zoom that would open a page unreadable', () => {
    expect(inkResumeFor({ zoom: 99 }).zoom).toBe(INK_ZOOM_MAX)
    expect(inkResumeFor({ zoom: 0.01 }).zoom).toBe(INK_ZOOM_MIN)
    expect(inkResumeFor({ page: 0 }).page).toBe(1)
  })

  it('never stores a selection', () => {
    const saved = inkResumeState({ page: 2, zoom: 1.5, toolId: 'pen', selection: ['stroke-1'] })
    expect(saved).toEqual({ page: 2, zoom: 1.5, toolId: 'pen' })
    expect(Object.keys(saved).sort()).toEqual([...INK_RESUME_KEYS].sort())
  })

  it('restores after a crash the same way', () => {
    expect(inkResumeAfterCrash({ page: 4, zoom: 3 })).toEqual({ page: 4, zoom: 3, toolId: null })
  })
})
