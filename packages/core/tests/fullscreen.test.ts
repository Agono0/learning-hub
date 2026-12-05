import { describe, expect, it } from 'vitest'
import {
  FULLSCREEN_OFF,
  chromeHidden,
  enterFullscreen,
  exitFullscreen,
  fullscreenKey,
  safeAreaPadding,
  toggleExitControl,
} from '../src/reading/fullscreen'

describe('full screen', () => {
  it('hides the exit control until the reader taps', () => {
    const entered = enterFullscreen()
    expect(entered).toEqual({ active: true, exitVisible: false })
    expect(chromeHidden(entered)).toBe(true)
    expect(chromeHidden(toggleExitControl(entered))).toBe(false)
  })

  it('leaves on Escape', () => {
    const entered = enterFullscreen()
    expect(fullscreenKey('Escape', entered)).toEqual({ state: FULLSCREEN_OFF, handled: true })
  })

  it('leaves other keys alone', () => {
    const entered = enterFullscreen()
    expect(fullscreenKey('j', entered)).toEqual({ state: entered, handled: false })
  })

  it('does nothing to the exit control when not full screen', () => {
    expect(toggleExitControl(FULLSCREEN_OFF)).toBe(FULLSCREEN_OFF)
    expect(fullscreenKey('Escape', FULLSCREEN_OFF).handled).toBe(false)
  })

  it('keeps the text inside the safe areas', () => {
    expect(safeAreaPadding({ top: 47.6, right: 0, bottom: -3, left: 12 })).toEqual({
      paddingTop: 48,
      paddingRight: 0,
      paddingBottom: 0,
      paddingLeft: 12,
    })
  })

  it('exits to the same state it started from', () => {
    expect(exitFullscreen()).toEqual(FULLSCREEN_OFF)
  })
})
