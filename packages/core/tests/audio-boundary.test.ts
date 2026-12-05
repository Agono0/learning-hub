/** Layering across a session boundary (AMB-204). */
import { describe, expect, it } from 'vitest'
import {
  BREAK_BED_DB,
  END_FADE_MS,
  RESUME_FADE_MS,
  atBreak,
  atEnd,
  atStart,
  breakPanelLine,
  carriedBetweenSessions,
  onResume,
} from '../src/audio/layering/boundary'

describe('AMB-204 session boundary', () => {
  it('fades every layer in at the start', () => {
    expect(atStart(3)).toEqual({ fadesIn: 3, ms: 1000 })
  })

  it('keeps the base bed six decibels lower on a break by default', () => {
    expect(atBreak({ userChoice: null })).toEqual({
      baseDb: BREAK_BED_DB,
      otherLayers: 'faded-out',
    })
    expect(atBreak({ userChoice: 'silent' })).toEqual({ baseDb: null, otherLayers: 'faded-out' })
    expect(atBreak({ userChoice: 'all' }).baseDb).toBe(0)
  })

  it('restores the previous gains with a fade on resume', () => {
    expect(onResume([0.2, 0.1])).toEqual({ gains: [0.2, 0.1], ms: RESUME_FADE_MS })
  })

  it('fades out over a second at the end and leaves nothing playing', () => {
    expect(atEnd({ appClosed: false })).toEqual({ fadeMs: END_FADE_MS, layerContinues: false })
    expect(atEnd({ appClosed: true }).fadeMs).toBe(0)
  })

  it('carries layer state only when the default was saved', () => {
    expect(carriedBetweenSessions(false)).toBe(false)
    expect(carriedBetweenSessions(true)).toBe(true)
  })

  it('states in the break panel which layers play', () => {
    expect(breakPanelLine('base-only')).toMatch(/base bed/i)
    expect(breakPanelLine('silent')).toMatch(/nothing plays/i)
  })
})
