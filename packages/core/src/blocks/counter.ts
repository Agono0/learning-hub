/**
 * A counter block (DSG-13900..13904).
 *
 * One number the person steps up and down while reading a page, and a short label they typed. It
 * starts at zero, never starts at one, and never counts anything on its own. Each step is one step,
 * a press at either end does nothing at all and shows no line, a step back stops at zero without a
 * minus sign, and a number past the top is drawn at the top so a page with a bad value still opens.
 * The counter keeps no history, sends nothing, reports nothing and is tied to no habit, task or
 * session.
 */
import { formatNumber } from '../i18n'

/** The top a counter stops at until the person sets one of their own (DSG-13903.2). */
export const COUNTER_DEFAULT_TOP = 999

/** The floor: a counter never goes below zero (DSG-13902.1). */
export const COUNTER_MIN = 0

export const COUNTER_LABEL_KEY = 'designer.counter.label'

export const COUNTER_UP_KEY = 'designer.counter.up'

export const COUNTER_DOWN_KEY = 'designer.counter.down'

export const COUNTER_RESET_KEY = 'designer.counter.reset'

export const COUNTER_RESET_CONFIRM_KEY = 'designer.counter.resetConfirm'

export const COUNTER_HELP_KEY = 'designer.counter.help'

/** What a counter block holds: the number, the person's own label, and an optional top. */
export interface CounterState {
  value: number
  label: string
  /** The top the person set, or null when they set none. */
  top: number | null
}

function wholeNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? Math.trunc(value) : null
}

/** The top a counter stops at: the person's own when they set one, the app's otherwise. */
export function counterTop(state: Pick<CounterState, 'top'>): number {
  const top = wholeNumber(state.top)
  if (top === null || top < COUNTER_MIN) return COUNTER_DEFAULT_TOP
  return top
}

/**
 * Reads a stored counter. A number past the top is drawn at the top, a number below zero reads as
 * zero and a number that is not a whole number reads as zero, so no page is refused for a bad value.
 */
export function parseCounter(body: unknown): CounterState {
  const record = (body ?? {}) as Record<string, unknown>
  const top = wholeNumber(record.top)
  const ceiling = counterTop({ top })
  const stored = wholeNumber(record.value) ?? COUNTER_MIN
  const value = Math.min(ceiling, Math.max(COUNTER_MIN, stored))
  const label = typeof record.label === 'string' ? record.label : ''
  return { value, label, top: top === null || top < COUNTER_MIN ? null : top }
}

/** A press adds one, and one press is one step, never two (DSG-13901.1). */
export function stepUp(state: CounterState): CounterState {
  const ceiling = counterTop(state)
  if (state.value >= ceiling) return state
  return { ...state, value: Math.min(ceiling, state.value + 1) }
}

/** A press takes one back and stops at zero without a minus sign (DSG-13902.1..2). */
export function stepDown(state: CounterState): CounterState {
  if (state.value <= COUNTER_MIN) return state
  return { ...state, value: state.value - 1 }
}

/** The reset the person asks for themselves, never one the app takes on its own (DSG-13902.4..5). */
export function resetCounter(state: CounterState): CounterState {
  return { ...state, value: COUNTER_MIN }
}

/** A label the person typed, and only that one (DSG-13900.2). */
export function counterLabel(state: CounterState): string | null {
  const trimmed = state.label.trim()
  return trimmed.length > 0 ? state.label : null
}

export interface CounterView {
  /** The number as the page draws it, in the page's digits. */
  text: string
  value: number
  /** The person's own label, or null when they typed none. */
  label: string | null
  /** A press up does nothing here, and the block says nothing about it (DSG-13903.4). */
  atTop: boolean
  /** A press down does nothing here, and the block says nothing about it. */
  atFloor: boolean
  /** The reset control, offered only once there is something to reset. */
  canReset: boolean
  /** The number is never shortened to fit, so there is no clamp to apply (DSG-13903.5..6). */
  clamp: null
  /** The block shows no line about a counter at zero (DSG-13900.7). */
  notice: null
  /** The counter keeps no history and shows no step times (DSG-13904.1). */
  history: null
}

/** DSG-13900 to DSG-13904: what a page draws for a counter block. */
export function counterView(
  state: CounterState,
  locale: string,
  numerals?: string | null,
): CounterView {
  const ceiling = counterTop(state)
  return {
    text: formatNumber(state.value, locale, undefined, numerals),
    value: state.value,
    label: counterLabel(state),
    atTop: state.value >= ceiling,
    atFloor: state.value <= COUNTER_MIN,
    canReset: state.value > COUNTER_MIN,
    clamp: null,
    notice: null,
    history: null,
  }
}
