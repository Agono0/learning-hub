/**
 * The ambient screen's face (unit T7): one pure plan for what the screen draws right now.
 *
 * The screen component renders whatever this returns, so the clock, the dimming, the source
 * list, the note line, the motion and the empty-screen fallback cannot disagree. Nothing here
 * touches the DOM, a timer or storage: the caller hands in the instant, the settings and the
 * state of the device, and gets back strings, colours and decisions.
 */
import {
  clockFontPx,
  clockJumped,
  clockUpdateCadenceMs,
  formatClock,
  type ClockSettings,
  type ClockStrings,
} from './clock'
import {
  dimSurfaces,
  targetDimLevel,
  type DimResult,
  type NightSchedule,
  type Rgb,
} from './dimming'
import { emptyScreenPlan, type EmptyScreenPlan } from './empty-screen'
import { driftDirection, motionDecision, type MotionDecision, type MotionKind } from './motion'
import { noteDirection, rotateOrder, rotationIndex, visibleNote, type NoteLike } from './note-cards'
import {
  fallbackFor,
  renderableSources,
  selectSources,
  type AmbientSource,
  type RenderedSource,
  type ScreenFallback,
  type SourceState,
} from './sources'

export interface AmbientFaceInput {
  now: Date
  /** The previous drawn instant, to detect a clock jump. */
  previousMs?: number
  locale: string
  direction: 'ltr' | 'rtl'
  timeZone?: string
  clock: ClockSettings
  viewportPx: number
  sources: readonly SourceState[]
  notes: readonly NoteLike[]
  /** `YYYY-MM-DD` of the local day, the seed for the day's note order. */
  day: string
  elapsedMs: number
  sharedSpace: boolean
  paused: boolean
  dimLevel: number
  keepAwake: boolean
  idleMs: number
  minutesOfDay: number
  night?: NightSchedule
  clockColor: Rgb
  surfaceColor: Rgb
  reducedMotion: boolean
  hidden: boolean
  lowBattery: boolean
  motion: MotionKind
  motionMs: number
  sessionRunning: boolean
  offline: boolean
  cachedData: boolean
  firstUse: boolean
  themeLoaded: boolean
}

export interface AmbientFace {
  clock: ClockStrings
  clockPx: number
  /** Redraw without a transition because the clock jumped. */
  clockSnap: boolean
  redrawEveryMs: number
  sources: RenderedSource[]
  note: string | null
  noteDirection: 'rtl' | 'ltr' | 'mixed'
  dim: DimResult
  motion: MotionDecision
  driftSign: 1 | -1
  fallback: ScreenFallback | null
  /** The plan for a screen with nothing set up; always present, never an error page. */
  empty: EmptyScreenPlan
}

export function ambientFace(input: AmbientFaceInput): AmbientFace {
  const clock = formatClock(input.now, input.clock, input.locale, input.timeZone)
  const selected: AmbientSource[] = selectSources(input.sources)
  const ordered = rotateOrder(input.notes, input.day)
  const noteLine = input.sources.some((s) => s.source === 'note' && s.enabled)
    ? visibleNote(ordered, {
        sharedSpace: input.sharedSpace,
        index: rotationIndex(input.elapsedMs, ordered.length, { paused: input.paused }),
      })
    : null
  const level = targetDimLevel({
    minutesOfDay: input.minutesOfDay,
    schedule: input.night,
    idleMs: input.idleMs,
    keepAwake: input.keepAwake,
    maxDim: input.dimLevel,
  })
  return {
    clock,
    clockPx: clockFontPx(input.viewportPx),
    clockSnap:
      input.previousMs !== undefined ? clockJumped(input.previousMs, input.now.getTime()) : false,
    redrawEveryMs: clockUpdateCadenceMs(input.clock),
    sources: renderableSources(input.sources),
    note: noteLine,
    noteDirection: noteLine ? noteDirection(noteLine) : 'ltr',
    dim: dimSurfaces({
      clock: input.clockColor,
      surface: input.surfaceColor,
      level,
      keepAwake: input.keepAwake,
    }),
    motion: motionDecision({
      kind: input.motion,
      durationMs: input.motionMs,
      reducedMotion: input.reducedMotion,
      hidden: input.hidden,
      lowBattery: input.lowBattery,
      animatedElements: 0,
    }),
    driftSign: driftDirection(input.direction),
    fallback: fallbackFor(selected),
    empty: emptyScreenPlan({
      sessionRunning: input.sessionRunning,
      offline: input.offline,
      cachedData: input.cachedData,
      firstUse: input.firstUse,
      themeLoaded: input.themeLoaded,
    }),
  }
}
