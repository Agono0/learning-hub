/** Session length presets and custom lengths (spec 08 file 17, AMB-1700). */
import { describe, expect, it } from 'vitest'
import {
  BREAK_NOTE_ABOVE_MINUTES,
  LENGTH_PRESETS_MIN,
  breakNote,
  clampLength,
  initialLength,
  lengthChangeable,
  lengthFor,
  lengthText,
  lengthValid,
} from '../src/focus/long/length'

describe('lengths', () => {
  it('offers five presets and a custom range of 5 to 180', () => {
    expect([...LENGTH_PRESETS_MIN]).toEqual([15, 25, 45, 60, 90])
    expect(lengthValid(90)).toBe(true)
    expect(lengthValid(7)).toBe(true)
    expect(lengthValid(4)).toBe(false)
    expect(lengthValid(181)).toBe(false)
  })

  it('preselects the last used length, not the longest', () => {
    expect(initialLength(45)).toBe(45)
    expect(initialLength(null)).toBe(25)
    expect(initialLength(500)).toBe(180)
  })

  it('clamps a custom value into the range', () => {
    expect(clampLength(3)).toBe(5)
    expect(clampLength(400)).toBe(180)
  })
})

describe('the note and the scene', () => {
  it('notes a break once above two hours and never blocks', () => {
    expect(BREAK_NOTE_ABOVE_MINUTES).toBe(120)
    expect(breakNote(90, false)).toBeNull()
    expect(breakNote(150, false)).toMatch(/break/)
    expect(breakNote(150, true)).toBeNull()
  })

  it('lets a scene carry its own length', () => {
    expect(lengthFor(50, 25)).toBe(50)
    expect(lengthFor(null, 25)).toBe(25)
  })
})

describe('display and change', () => {
  it('reads 90 minutes as 1 hour 30 minutes', () => {
    expect(lengthText(90)).toBe('1 hour 30 min')
    expect(lengthText(60)).toBe('1 hour')
    expect(lengthText(45)).toBe('45 min')
  })

  it('cannot change once the session runs', () => {
    expect(lengthChangeable('draft')).toBe(true)
    expect(lengthChangeable('running')).toBe(false)
    expect(lengthChangeable('break')).toBe(false)
  })
})
