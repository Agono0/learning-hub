import { describe, expect, it } from 'vitest'
import {
  READING_MODES,
  initialMode,
  modeView,
  switchMode,
  toggleBody,
  toggleMode,
} from '../src/reading/modes'

describe('reading modes (PRG-005)', () => {
  it('two modes, named in text', () => {
    expect(READING_MODES).toEqual(['skim', 'study'])
    expect(modeView(initialMode('skim')).labelKey).toBe('l6.modes.skim')
    expect(modeView(initialMode('study')).labelKey).toBe('l6.modes.study')
  })

  it('switching keeps the position', () => {
    const state = { ...initialMode('study'), position: { percent: 42, page: 7 } }
    const skim = switchMode(state, 'skim')
    expect(skim.position).toEqual({ percent: 42, page: 7 })
    expect(skim.bodyCollapsed).toBe(true)
    expect(modeView(skim)).toMatchObject({ showBody: false, showNotes: false })
    expect(toggleBody(skim).bodyCollapsed).toBe(false)
  })

  it('study shows text and notes, and the keyboard toggle flips back', () => {
    const study = toggleMode(initialMode('skim'))
    expect(study.mode).toBe('study')
    expect(modeView(study)).toMatchObject({ showBody: true, showNotes: true })
    expect(toggleMode(study).mode).toBe('skim')
  })
})
