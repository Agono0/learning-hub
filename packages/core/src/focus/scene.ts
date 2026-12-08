/**
 * The focus scene (spec 08 file 30 and file 17). One pure function decides what
 * the session screen shows while a session runs: the clock and its label, the
 * brightness the scene has dimmed to, the time-of-day window, the room clock,
 * and the notes the session earns (a clock change).
 *
 * The rules live in the clock and long modules next to this file; this module
 * only composes them so the screen has one answer to render and the answer can
 * be tested without a browser. Nothing here reads the device: the caller passes
 * the device time, the elapsed minutes and the scene colours it measured.
 */
import { clockFormat, clockText, digitsFor, type ClockFormat } from './clock/clock-display'
import {
  analogueTextAlternative,
  clockAccessibility,
  clockScale,
  contrastOk,
  secondsUpdateStyle,
} from './clock/clock-a11y'
import {
  brightnessAfterInteraction,
  dimmedBrightness,
  elapsedForCurve,
  type DimRate,
} from './clock/dimming'
import {
  boundariesValid,
  sceneVariant,
  windowFor,
  type Boundaries,
  type DayWindow,
} from './clock/day-windows'
import { roomClock, type RoomClock } from './clock/room-clock'
import {
  WINDOW_SETTING_LABEL,
  sceneNameClaimsBenefit,
  timeCopyViolations,
} from './clock/time-claims'
import { jumpNote } from './clock/clock-change'

/** What the caller knows about the session and the device it runs on. */
export interface FocusSceneInput {
  /** The device's wall clock, or null before mount / when the device gives none. */
  deviceTime: Date | null
  /** A per-device choice that wins over the workspace format. */
  clockOverride: ClockFormat | null
  /** The workspace language's format, used when the device has no override. */
  workspaceFormat: ClockFormat
  /** The reader's locale, for the clock's digits and separators. */
  locale: string
  numerals: 'arabic' | 'latin'
  textScale: number
  reducedMotion: boolean
  /** Scene brightness at the start of the session, 0..1. */
  dimStart: number
  elapsedMinutes: number
  breakMinutes: number
  dimRate: DimRate | null
  dimPinned: boolean
  /** Seconds since the last interaction, or null when there was none. */
  secondsSinceInteraction: number | null
  boundaries: Boundaries
  sceneSupportsVariants: boolean
  /** True when the room shows the host's clock. */
  hostClockOn: boolean
  /** How far the device clock moved against the monotonic timer, in minutes. */
  wallJumpMinutes: number
  /** The scene's name, checked against the no-effect-claim rule. */
  sceneName: string | null
  /** Measured contrast between the clock's text and the darkest scene frame. */
  clockContrastRatio: number
}

export interface SceneClock {
  format: ClockFormat
  /** The time as text, or null when the clock is off or the device gave no time. */
  text: string | null
  digits: 'arabic' | 'latin'
  role: 'text'
  /** The accessible name, empty when there is no time to name. */
  label: string
  live: false
  /** Text size the clock scales with, capped at 200 percent. */
  scale: number
  secondsStyle: 'sweep' | 'step'
  /** The analogue form's text alternative, null for the digital forms. */
  analogueAlt: string | null
  /** Rule 1 of clock-a11y: the clock holds its contrast over the scene. */
  contrastHolds: boolean
}

export interface FocusScene {
  clock: SceneClock
  /** Scene brightness now, 0..1. */
  brightness: number
  window: DayWindow
  /** The variant to render, or null when the scene has one face. */
  variant: DayWindow | null
  room: RoomClock
  /** The label the window setting carries, in the words rule 6 requires. */
  windowLabel: string
  /** Notes the session earns, shown in the record and never as advice. */
  notes: string[]
  /** False when the scene's name claims a benefit it cannot have. */
  sceneNameAllowed: boolean
  /** Phrases in the scene name that the time rules prohibit. */
  copyWarnings: string[]
  boundariesOk: boolean
}

/** Relative luminance of a `#rrggbb` colour, WCAG 2.1 section 1.4.3. */
export function relativeLuminance(hex: string): number {
  const clean = hex.replace('#', '')
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean
  const channel = (start: number): number => {
    const value = Number.parseInt(full.slice(start, start + 2), 16) / 255
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(0) + 0.7152 * channel(2) + 0.0722 * channel(4)
}

/** Contrast ratio between two `#rrggbb` colours, 1..21. */
export function contrastRatio(a: string, b: string): number {
  const first = relativeLuminance(a)
  const second = relativeLuminance(b)
  const lighter = Math.max(first, second)
  const darker = Math.min(first, second)
  return (lighter + 0.05) / (darker + 0.05)
}

/**
 * What the session screen shows. Pure: the same input gives the same scene, so
 * the screen has nothing to decide and the tests can hold it to the rules.
 */
export function focusScene(input: FocusSceneInput): FocusScene {
  const format = clockFormat(input.clockOverride, input.workspaceFormat)
  const text = clockText(input.deviceTime, format, input.locale, input.numerals)
  const scale = clockScale(input.textScale)
  const a11y = clockAccessibility(text ?? '')
  const brightness = sceneBrightness(input)
  const window = windowFor(input.deviceTime ? input.deviceTime.getHours() : 0, input.boundaries)
  const jump = jumpNote(input.wallJumpMinutes)
  return {
    clock: {
      format,
      text,
      digits: digitsFor(input.numerals),
      role: a11y.role,
      label: text === null ? '' : a11y.label,
      live: a11y.live,
      scale,
      secondsStyle: secondsUpdateStyle(input.reducedMotion),
      analogueAlt: format === 'analogue' && text !== null ? analogueTextAlternative(text) : null,
      contrastHolds: contrastOk(input.clockContrastRatio),
    },
    brightness,
    window,
    variant: sceneVariant(input.sceneSupportsVariants, window),
    room: roomClock(input.hostClockOn),
    windowLabel: WINDOW_SETTING_LABEL,
    notes: jump === null ? [] : [jump.text],
    sceneNameAllowed: input.sceneName === null || !sceneNameClaimsBenefit(input.sceneName),
    copyWarnings: input.sceneName === null ? [] : timeCopyViolations(input.sceneName),
    boundariesOk: boundariesValid(input.boundaries),
  }
}

/** The brightness the scene sits at: pinned, restored after an interaction, or on the curve. */
function sceneBrightness(input: FocusSceneInput): number {
  if (input.dimPinned) return input.dimStart
  if (input.secondsSinceInteraction !== null) {
    const restored = brightnessAfterInteraction(input.dimStart, input.secondsSinceInteraction)
    if (restored !== null) return restored
  }
  return dimmedBrightness(
    input.dimStart,
    elapsedForCurve(input.elapsedMinutes, input.breakMinutes),
    input.dimRate,
  )
}
