/**
 * The focus scene (spec 08 file 30 and file 17). The session screen shows one
 * thing, so these tests hold the composition to the rules it carries: the clock
 * and its label, the dimming floor, the time-of-day window, the room clock, the
 * clock-change note, and the no-claim copy guard.
 */
import { describe, expect, it } from 'vitest'
import { DEFAULT_BOUNDARIES } from '../src/focus/clock/day-windows'
import { CLOCK_CONTRAST } from '../src/focus/clock/clock-a11y'
import { JUMP_NOTE_MINUTES } from '../src/focus/clock/clock-change'
import {
  contrastRatio,
  focusScene,
  relativeLuminance,
  type FocusSceneInput,
} from '../src/focus/scene'

const base = (over: Partial<FocusSceneInput> = {}): FocusSceneInput => ({
  deviceTime: new Date(2026, 11, 3, 9, 5, 0),
  clockOverride: null,
  workspaceFormat: 'digital-24',
  locale: 'en',
  numerals: 'latin',
  textScale: 1,
  reducedMotion: false,
  dimStart: 1,
  elapsedMinutes: 0,
  breakMinutes: 0,
  dimRate: null,
  dimPinned: false,
  secondsSinceInteraction: null,
  boundaries: DEFAULT_BOUNDARIES,
  sceneSupportsVariants: true,
  hostClockOn: false,
  wallJumpMinutes: 0,
  sceneName: null,
  clockContrastRatio: 7,
  ...over,
})

describe('the clock on the scene', () => {
  it('is off by default and shows nothing rather than a guess', () => {
    const scene = focusScene(base({ workspaceFormat: 'off' }))
    expect(scene.clock.format).toBe('off')
    expect(scene.clock.text).toBeNull()
    expect(scene.clock.label).toBe('')
  })

  it('shows the device time in the workspace format and lets the device override it', () => {
    expect(focusScene(base()).clock.text).toBe('09:05')
    expect(focusScene(base({ clockOverride: 'digital-12' })).clock.text).toBe('9:05')
    expect(focusScene(base({ clockOverride: 'off' })).clock.text).toBeNull()
  })

  it('has no clock when the device gives no time', () => {
    const scene = focusScene(base({ deviceTime: null }))
    expect(scene.clock.text).toBeNull()
    expect(scene.clock.label).toBe('')
  })

  it('names the time for a screen reader and never announces it on its own', () => {
    const scene = focusScene(base())
    expect(scene.clock.role).toBe('text')
    expect(scene.clock.label).toBe('Time 09:05')
    expect(scene.clock.live).toBe(false)
  })

  it('gives the analogue form a text alternative and the digital forms none', () => {
    expect(focusScene(base({ clockOverride: 'analogue' })).clock.analogueAlt).toBe('Time 09:05')
    expect(focusScene(base()).clock.analogueAlt).toBeNull()
  })

  it('follows the numeral preference and caps text scaling at 200 percent', () => {
    expect(focusScene(base({ numerals: 'arabic' })).clock.digits).toBe('arabic')
    expect(focusScene(base({ locale: 'ar', numerals: 'arabic' })).clock.text).toBe(
      '\u0660\u0669:\u0660\u0665',
    )
    expect(focusScene(base({ textScale: 1.6 })).clock.scale).toBe(1.6)
    expect(focusScene(base({ textScale: 3 })).clock.scale).toBe(2)
    expect(focusScene(base({ textScale: 0.4 })).clock.scale).toBe(1)
  })

  it('steps the seconds under reduced motion instead of sweeping', () => {
    expect(focusScene(base()).clock.secondsStyle).toBe('sweep')
    expect(focusScene(base({ reducedMotion: true })).clock.secondsStyle).toBe('step')
  })
})

describe('the clock over the scene', () => {
  it('measures contrast the way WCAG does', () => {
    expect(contrastRatio('#ffffff', '#000000')).toBeCloseTo(21, 5)
    expect(contrastRatio('#777777', '#777777')).toBeCloseTo(1, 5)
    expect(relativeLuminance('#ffffff')).toBeCloseTo(1, 5)
    expect(relativeLuminance('#000')).toBeCloseTo(0, 5)
  })

  it('holds the clock to 4.5 to 1 and says when it does not', () => {
    expect(CLOCK_CONTRAST).toBe(4.5)
    expect(focusScene(base({ clockContrastRatio: 4.5 })).clock.contrastHolds).toBe(true)
    expect(focusScene(base({ clockContrastRatio: 3.1 })).clock.contrastHolds).toBe(false)
  })
})

describe('the dimming curve', () => {
  it('stays at the start when no rate is chosen', () => {
    expect(focusScene(base({ elapsedMinutes: 60 })).brightness).toBe(1)
  })

  it('dims over the session and never below the floor', () => {
    const scene = focusScene(base({ dimRate: 'moderate', elapsedMinutes: 25 }))
    expect(scene.brightness).toBeCloseTo(0.75, 5)
    expect(focusScene(base({ dimRate: 'moderate', elapsedMinutes: 600 })).brightness).toBeCloseTo(
      0.6,
      5,
    )
  })

  it('leaves break time out of the curve', () => {
    const withBreak = focusScene(
      base({ dimRate: 'moderate', elapsedMinutes: 60, breakMinutes: 20 }),
    )
    const without = focusScene(base({ dimRate: 'moderate', elapsedMinutes: 40 }))
    expect(withBreak.brightness).toBeCloseTo(without.brightness, 5)
  })

  it('restores the start for thirty seconds after an interaction, then resumes', () => {
    const restored = focusScene(
      base({ dimRate: 'moderate', elapsedMinutes: 40, secondsSinceInteraction: 10 }),
    )
    const resumed = focusScene(
      base({ dimRate: 'moderate', elapsedMinutes: 40, secondsSinceInteraction: 40 }),
    )
    expect(restored.brightness).toBe(1)
    expect(resumed.brightness).toBeCloseTo(0.6, 5)
  })

  it('stops the curve for the session when pinned', () => {
    const scene = focusScene(
      base({ dimRate: 'moderate', elapsedMinutes: 90, dimPinned: true, dimStart: 0.9 }),
    )
    expect(scene.brightness).toBe(0.9)
  })
})

describe('the time-of-day window', () => {
  it('names the window the device hour falls in', () => {
    const at = (hour: number) =>
      focusScene(base({ deviceTime: new Date(2026, 11, 3, hour, 0, 0) })).window
    expect(at(5)).toBe('morning')
    expect(at(12)).toBe('afternoon')
    expect(at(17)).toBe('evening')
    expect(at(21)).toBe('night')
    expect(at(2)).toBe('night')
  })

  it('gives a variant only to a scene that has variants', () => {
    expect(focusScene(base()).variant).toBe('morning')
    expect(focusScene(base({ sceneSupportsVariants: false })).variant).toBeNull()
  })

  it('rejects boundaries that are not four distinct hours', () => {
    const scene = focusScene(
      base({ boundaries: { morning: 5, afternoon: 5, evening: 17, night: 21 } }),
    )
    expect(scene.boundariesOk).toBe(false)
  })

  it('labels the window as a display setting, never as advice', () => {
    expect(focusScene(base()).windowLabel).toBe('Time of day display setting')
  })
})

describe('the room clock', () => {
  it('shows the host clock labelled as the room time, or nothing', () => {
    expect(focusScene(base({ hostClockOn: true })).room).toEqual({
      shows: true,
      label: 'room-time',
      source: 'host',
    })
    expect(focusScene(base()).room).toEqual({ shows: false, label: null, source: 'none' })
  })
})

describe('a clock change during the session', () => {
  it('notes a jump larger than two minutes and stays quiet under it', () => {
    expect(JUMP_NOTE_MINUTES).toBe(2)
    expect(focusScene(base({ wallJumpMinutes: 2 })).notes).toEqual([])
    expect(focusScene(base({ wallJumpMinutes: -9 })).notes).toEqual([
      'The device clock changed during this session.',
    ])
  })
})

describe('the scene name', () => {
  it('refuses a name that claims a benefit', () => {
    expect(focusScene(base({ sceneName: 'Deep sleep reset' })).sceneNameAllowed).toBe(false)
    expect(focusScene(base({ sceneName: 'Rain on a window' })).sceneNameAllowed).toBe(true)
  })

  it('lists prohibited time copy rather than showing it', () => {
    expect(focusScene(base({ sceneName: 'The best time to work' })).copyWarnings).toEqual([
      'best time to work',
    ])
    expect(focusScene(base({ sceneName: 'Rain on a window' })).copyWarnings).toEqual([])
  })
})
