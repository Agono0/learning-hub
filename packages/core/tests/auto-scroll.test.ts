import { describe, expect, it } from 'vitest'
import {
  AUTO_SCROLL_SPEEDS,
  autoScrollAllowed,
  autoScrollSpeed,
  nextScrollOffset,
  pausesAutoScroll,
} from '../src/reading/auto-scroll'

describe('auto scroll', () => {
  it('is off for a reader who never asked for it', () => {
    expect(autoScrollSpeed(undefined)).toBe(0)
    expect(autoScrollSpeed(0)).toBe(0)
    expect(autoScrollSpeed('off')).toBe(0)
  })

  it('clamps a stored speed to the offered steps', () => {
    expect(autoScrollSpeed(1000)).toBe(AUTO_SCROLL_SPEEDS[AUTO_SCROLL_SPEEDS.length - 1])
    expect(autoScrollSpeed(1)).toBe(AUTO_SCROLL_SPEEDS[0])
  })

  it('is refused in an exam', () => {
    expect(autoScrollAllowed({ examMode: true })).toBe(false)
    expect(autoScrollAllowed({ examMode: false })).toBe(true)
  })

  it('needs an opt-in from a reader who asked for less motion', () => {
    expect(autoScrollAllowed({ reducedMotion: true })).toBe(false)
    expect(autoScrollAllowed({ reducedMotion: true, optedIn: true })).toBe(true)
  })

  it('stops at the end of the page', () => {
    expect(nextScrollOffset(90, 40, 1000, 100)).toEqual({ offset: 100, atEnd: true })
    const midway = nextScrollOffset(0, 20, 500, 1000)
    expect(midway).toEqual({ offset: 10, atEnd: false })
  })

  it('pauses on a touch or a key', () => {
    expect(pausesAutoScroll('touch')).toBe(true)
    expect(pausesAutoScroll('key')).toBe(true)
    expect(pausesAutoScroll('scroll')).toBe(false)
  })
})
