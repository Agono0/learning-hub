/** The start screen summary (spec 08 file 27, AMB-2700). */
import { describe, expect, it } from 'vitest'
import { defaultSessionDraft } from '../src/focus/session'
import {
  START_IS_FIRST_FOCUSABLE,
  SUMMARY_LINE_ORDER,
  autoStartAllowed,
  breakRhythmText,
  editScope,
  recordsText,
  summaryLines,
} from '../src/focus/start/start-summary'

const draft = { ...defaultSessionDraft(), sceneName: 'Rain on a window', plannedMinutes: 45 }

describe('the five lines', () => {
  it('lists length, scene, sound, breaks and records in that order', () => {
    const lines = summaryLines(draft, { name: 'Soft rain', volumePct: 40 })
    expect(lines.map((line) => line.id)).toEqual(SUMMARY_LINE_ORDER)
    expect(lines).toHaveLength(5)
    expect(lines.every((line) => line.editable)).toBe(true)
  })

  it('states the actual values', () => {
    const lines = summaryLines(draft, { name: 'Soft rain', volumePct: 40 })
    expect(lines[0].value).toBe('45 min')
    expect(lines[1].value).toBe('Rain on a window')
    expect(lines[2].value).toBe('Soft rain at 40%')
    expect(lines[3].value).toBe('A break every 45 min for 5 min')
  })

  it('says so plainly when there is no scene or no sound', () => {
    const lines = summaryLines({ ...draft, sceneName: undefined }, null)
    expect(lines[1].value).toBe('No scene')
    expect(lines[2].value).toBe('No sound')
  })
})

describe('records and breaks wording', () => {
  it('keeps the record line in plain words and says what is kept', () => {
    expect(recordsText(true)).toMatch(/kept in your record/)
    expect(recordsText(false)).toMatch(/not kept/)
    expect(recordsText(true).toLowerCase()).not.toContain('track')
    expect(recordsText(false).toLowerCase()).not.toContain('track')
  })

  it('describes a break rhythm, including breaks off and an open ended break', () => {
    expect(breakRhythmText(0, 5)).toBe('No breaks')
    expect(breakRhythmText(45, null)).toBe('A break every 45 min, open ended')
    expect(breakRhythmText(20, 3)).toBe('A break every 20 min for 3 min')
  })
})

describe('scope and control', () => {
  it('keeps an edit to this session unless it is saved as the default', () => {
    expect(editScope(false)).toEqual({ sessionOnly: true })
    expect(editScope(true)).toEqual({ sessionOnly: false })
  })

  it('puts start first and never starts on its own', () => {
    expect(START_IS_FIRST_FOCUSABLE).toBe(true)
    expect(autoStartAllowed()).toBe(false)
  })
})
