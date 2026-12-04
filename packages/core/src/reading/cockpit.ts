/**
 * The reader's cockpit: one state that holds how the reader is being read (spec 18/42 PTN-001,
 * PTN-004, PTN-007, PTN-008; 18/30 PRG-006).
 *
 * Five rules already exist on their own — the flow a document moves in, auto scroll, the screen
 * staying on, focus mode and full screen — and each one is a small decision with a reason behind
 * it. What was missing is the thing that holds them together: which of them is on, what a tap or a
 * key does to all of them at once, and what the reader is told when one of them quietly lets go.
 * Left to the screen, each control invents its own answer and two of them disagree: Escape leaves
 * full screen but not focus, a touch pauses auto scroll but does not show the exit control, and
 * the screen stays on after the reader walked away.
 *
 * So this module is the whole of that state. It is pure: every function takes the state and what
 * happened and returns the next state plus what the screen should say or do. The screen reads it
 * and draws it; it never decides any of these rules itself.
 */

import {
  AUTO_SCROLL_SPEEDS,
  autoScrollAllowed,
  autoScrollSpeed,
  autoScrollStateKey,
  nextScrollOffset,
  pausesAutoScroll,
  type AutoScrollContext,
} from './auto-scroll'
import {
  PAGE_FLOW_MODES,
  isPagedMode,
  pageFlowMode,
  pagesPerView,
  positionAfterModeSwitch,
  type PageFlowMode,
} from './flow'
import {
  FULLSCREEN_EXIT_KEY,
  FULLSCREEN_OFF,
  chromeHidden,
  enterFullscreen,
  exitFullscreen,
  fullscreenKey,
  safeAreaPadding,
  toggleExitControl,
  type FullscreenState,
} from './fullscreen'
import {
  KEEP_AWAKE_BATTERY_NOTE_KEY,
  keepAwakeActive,
  keepAwakeState,
  keepAwakeStateKey,
  keepAwakeStateParams,
  type KeepAwakeContext,
  type KeepAwakeState,
} from './keep-awake'
import {
  exitFocus,
  isExitKey,
  onNotification,
  startFocus,
  timerElapsed,
  type FocusState,
} from './focus'

/** Where in the document the reader is, in the one unit both modes agree on. */
export interface Place {
  /** The page or chapter number, from one. */
  page: number
  pageCount: number
  /** How far through the document, from zero to one. */
  fraction: number
}

/** Auto scroll as the cockpit holds it: a speed and whether it is running. */
interface AutoScrollState {
  /** Pixels a second; zero is off, which is what a reader who never asked for it has. */
  speed: number
  running: boolean
}

export interface CockpitState {
  flow: PageFlowMode
  autoScroll: AutoScrollState
  keepAwakeEnabled: boolean
  focus: FocusState
  fullscreen: FullscreenState
}

const NO_FOCUS: FocusState = {
  active: false,
  hidden: [],
  queued: [],
  timerMinutes: null,
  startedAt: null,
}

export const INITIAL_COCKPIT: CockpitState = {
  flow: 'scroll',
  autoScroll: { speed: 0, running: false },
  keepAwakeEnabled: false,
  focus: NO_FOCUS,
  fullscreen: FULLSCREEN_OFF,
}

/** A stored cockpit is a preference, not a session: a reload keeps the flow and the choices and
 *  starts with auto scroll stopped, no focus session and no full screen. */
export function readCockpit(stored: unknown): CockpitState {
  if (typeof stored !== 'object' || stored === null) return INITIAL_COCKPIT
  const value = stored as Partial<CockpitState>
  const speed = autoScrollSpeed(value.autoScroll?.speed)
  return {
    ...INITIAL_COCKPIT,
    flow: pageFlowMode(value.flow),
    autoScroll: { speed, running: false },
    keepAwakeEnabled: value.keepAwakeEnabled === true,
  }
}

/** What the screen persists after a change: never the session state. */
export function storedCockpit(state: CockpitState): {
  flow: PageFlowMode
  autoScroll: { speed: number }
  keepAwakeEnabled: boolean
} {
  return {
    flow: state.flow,
    autoScroll: { speed: state.autoScroll.speed },
    keepAwakeEnabled: state.keepAwakeEnabled,
  }
}

/**
 * Switching the flow keeps the place. A reader who changes their mind mid-chapter lands on the
 * same share of the document rather than at the top of it.
 */
export function setFlow(
  state: CockpitState,
  mode: PageFlowMode,
  place: Place,
): { state: CockpitState; land: { page: number; fraction: number } } {
  const from = state.flow
  const land = positionAfterModeSwitch(from, mode, place)
  return {
    state: {
      ...state,
      flow: mode,
      // A mode that has no pages to move through has nothing for auto scroll to do.
      autoScroll: isPagedMode(mode) ? { ...state.autoScroll, running: false } : state.autoScroll,
    },
    land,
  }
}

/** The speeds the reader can pick, and the one the state is on. */
export function autoScrollSpeeds(): readonly number[] {
  return AUTO_SCROLL_SPEEDS
}

/** Turning auto scroll on is refused where the pace is not the reader's to set. */
export function toggleAutoScroll(
  state: CockpitState,
  ctx: AutoScrollContext = {},
): { state: CockpitState; allowed: boolean } {
  if (state.autoScroll.running) {
    return {
      state: { ...state, autoScroll: { ...state.autoScroll, running: false } },
      allowed: true,
    }
  }
  if (!autoScrollAllowed(ctx)) return { state, allowed: false }
  const speed = state.autoScroll.speed > 0 ? state.autoScroll.speed : AUTO_SCROLL_SPEEDS[1]!
  return { state: { ...state, autoScroll: { speed, running: true } }, allowed: true }
}

/** Choosing a speed starts it, because a reader who picked a speed has asked for it. */
export function setAutoScrollSpeed(
  state: CockpitState,
  speed: number,
  ctx: AutoScrollContext = {},
): { state: CockpitState; allowed: boolean } {
  const chosen = autoScrollSpeed(speed)
  if (chosen === 0) {
    return { state: { ...state, autoScroll: { speed: 0, running: false } }, allowed: true }
  }
  if (!autoScrollAllowed(ctx)) return { state, allowed: false }
  return { state: { ...state, autoScroll: { speed: chosen, running: true } }, allowed: true }
}

/**
 * One frame of auto scroll. It reports where to put the page and whether it stopped at the end, so
 * the control turns itself off instead of sitting on while nothing moves.
 */
export function tickAutoScroll(
  state: CockpitState,
  offset: number,
  elapsedMs: number,
  max: number,
): { state: CockpitState; offset: number; atEnd: boolean } {
  if (!state.autoScroll.running) return { state, offset, atEnd: false }
  const next = nextScrollOffset(offset, state.autoScroll.speed, elapsedMs, max)
  if (!next.atEnd) return { state, offset: next.offset, atEnd: false }
  return {
    state: { ...state, autoScroll: { ...state.autoScroll, running: false } },
    offset: next.offset,
    atEnd: true,
  }
}

/** A touch or a key stops it; a scroll of the reader's own does not, because that would stop it
 *  on its own first frame. */
export function interruptAutoScroll(
  state: CockpitState,
  input: 'touch' | 'key' | 'scroll',
): CockpitState {
  if (!state.autoScroll.running) return state
  if (!pausesAutoScroll(input)) return state
  return { ...state, autoScroll: { ...state.autoScroll, running: false } }
}

/** The line beside the auto scroll control: what it is doing, in words rather than a bare icon. */
export function autoScrollLine(state: CockpitState): string {
  return autoScrollStateKey(state.autoScroll.running)
}

export function setKeepAwake(state: CockpitState, enabled: boolean): CockpitState {
  return { ...state, keepAwakeEnabled: enabled }
}

/**
 * What the switch says and why. The state is derived from the context the screen reports — the
 * reader is in front of the page, the battery is not low, the last touch was recent — so a screen
 * that dims has already been explained rather than being a mystery.
 */
export function keepAwakeLine(ctx: KeepAwakeContext & { enabled: boolean }): {
  state: KeepAwakeState
  key: string
  params?: { minutes: number }
  active: boolean
} {
  const state = keepAwakeState(ctx)
  return {
    state,
    key: keepAwakeStateKey(state),
    params: keepAwakeStateParams(state),
    active: keepAwakeActive(ctx),
  }
}

export const KEEP_AWAKE_NOTE_KEY = KEEP_AWAKE_BATTERY_NOTE_KEY

export function beginFocus(
  state: CockpitState,
  startedAt: string,
  timerMinutes: number | null = null,
): CockpitState {
  // Focus and full screen both hide chrome; entering focus over full screen keeps both true and
  // leaving focus puts back only what focus hid.
  return { ...state, focus: startFocus({ startedAt, timerMinutes }) }
}

export interface FocusEnding {
  state: CockpitState
  /** The chrome focus hid, put back. */
  restored: string[]
  /** Notifications held during the session, delivered in the order they arrived. */
  deliver: string[]
  countKey: string | null
}

/** Leaving focus, by the reader or by the timer: one exit, so both give the same answer. */
export function endFocus(state: CockpitState): FocusEnding {
  const result = exitFocus(state.focus)
  return {
    state: { ...state, focus: result.state },
    restored: result.restored,
    deliver: result.deliver,
    countKey: result.countKey,
  }
}

/** A timed session ends on its own; without a timer it ends when the reader ends it. */
export function focusTick(
  state: CockpitState,
  nowIso: string,
): { state: CockpitState; ended: boolean; deliver: string[] } {
  if (!timerElapsed(state.focus, nowIso)) return { state, ended: false, deliver: [] }
  const ending = endFocus(state)
  return { state: ending.state, ended: true, deliver: ending.deliver }
}

/** A notification that arrives mid-session waits instead of vanishing. */
export function notifyWhileFocused(state: CockpitState, id: string): CockpitState {
  if (!state.focus.active) return state
  return { ...state, focus: onNotification(state.focus, id) }
}

export function enterReaderFullscreen(state: CockpitState): CockpitState {
  return { ...state, fullscreen: enterFullscreen() }
}

export function leaveReaderFullscreen(state: CockpitState): CockpitState {
  return { ...state, fullscreen: exitFullscreen() }
}

/** A tap in full screen shows the way out; a second tap hides it again. */
export function tapInFullscreen(state: CockpitState): CockpitState {
  return { ...state, fullscreen: toggleExitControl(state.fullscreen) }
}

export interface KeyResult {
  state: CockpitState
  handled: boolean
  /** The notification count to show when a key ended a focus session. */
  deliver: string[]
  countKey: string | null
}

/**
 * One key, one answer, in the order that keeps a reader from being trapped: Escape leaves full
 * screen first, then focus, and does nothing when neither is on.
 */
export function handleCockpitKey(state: CockpitState, key: string): KeyResult {
  const fullscreen = fullscreenKey(key, state.fullscreen)
  if (fullscreen.handled) {
    return {
      state: { ...state, fullscreen: fullscreen.state },
      handled: true,
      deliver: [],
      countKey: null,
    }
  }
  if (state.focus.active && isExitKey(key)) {
    const ending = endFocus(state)
    return {
      state: ending.state,
      handled: true,
      deliver: ending.deliver,
      countKey: ending.countKey,
    }
  }
  return { state, handled: false, deliver: [], countKey: null }
}

/**
 * Whether the page's own header and controls are on screen. Focus hides them and full screen hides
 * them, and either one alone is enough: the reader should not have to remember which one is on.
 */
export function chromeVisible(state: CockpitState): boolean {
  if (state.focus.active) return false
  return !chromeHidden(state.fullscreen)
}

/** True when the reader must be able to reach the exit control without hunting for it. */
export function exitControlVisible(state: CockpitState): boolean {
  if (state.focus.active) return true
  return state.fullscreen.active && state.fullscreen.exitVisible
}

/** The padding a reading surface needs inside full screen, from the platform's safe-area insets. */
export function readerPadding(
  state: CockpitState,
  insets: { top: number; right: number; bottom: number; left: number },
):
  | { paddingTop: number; paddingRight: number; paddingBottom: number; paddingLeft: number }
  | undefined {
  if (!state.fullscreen.active) return undefined
  return safeAreaPadding(insets)
}

/** How many pages a mode shows side by side at this width: two only in paged mode on a wide screen. */
export function spreadSize(state: CockpitState, widthPx: number): 1 | 2 {
  return pagesPerView(state.flow, widthPx)
}

/** A turn in a spread moves a whole spread, not half of one. */
export function turnStep(state: CockpitState, widthPx: number): number {
  return spreadSize(state, widthPx)
}

/** The exit label: one control, whichever of the two is on. */
export function exitLabelKey(state: CockpitState): string {
  return state.fullscreen.active ? FULLSCREEN_EXIT_KEY : 'l6.reader.focus.exit'
}

/** The three flow choices, for the menu that names each one and its hint. */
export function flowChoices(): typeof PAGE_FLOW_MODES {
  return PAGE_FLOW_MODES
}
