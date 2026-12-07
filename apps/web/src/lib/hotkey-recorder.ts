/**
 * Hotkey recorder state machine (pure). The settings row feeds each keydown
 * to `recordKey`; the result says what to show and whether to commit.
 *
 *  - A step with a command modifier (mod/ctrl/alt/meta) or a function key
 *    commits at once when it is the first step.
 *  - A bare key starts a chord: the recorder waits for more steps and the
 *    user presses Done (or reaches the 3-step cap, which commits).
 *  - Escape cancels (handled by the caller before it calls `recordKey`).
 */
import {
  MAX_CHORD_STEPS,
  hotkeyFromEvent,
  type HotkeyPlatform,
} from '@learning-hub/core/commands/hotkeys'
import type { KeyEventLike } from '@learning-hub/core/commands/hotkeys'

export interface RecorderState {
  steps: string[]
}

export const EMPTY_RECORDER: RecorderState = { steps: [] }

export type RecordOutcome =
  | { kind: 'ignored'; state: RecorderState }
  | { kind: 'waiting'; state: RecorderState }
  | { kind: 'commit'; state: RecorderState; hotkey: string }

/** True when a canonical single step has a command modifier or is a function key. */
function isCommandStep(step: string): boolean {
  const parts = step.split('+')
  return parts.length > 1 || /^f\d+$/.test(step)
}

export function recordKey(
  state: RecorderState,
  event: KeyEventLike,
  platform: HotkeyPlatform,
): RecordOutcome {
  const step = hotkeyFromEvent(event, platform)
  if (step === null) return { kind: 'ignored', state }
  const steps = [...state.steps, step]
  if (state.steps.length === 0 && isCommandStep(step))
    return { kind: 'commit', state: { steps }, hotkey: step }
  if (steps.length >= MAX_CHORD_STEPS)
    return { kind: 'commit', state: { steps }, hotkey: steps.join(' ') }
  return { kind: 'waiting', state: { steps } }
}

/** Finish a chord in progress; null when nothing was recorded. */
export function finishRecording(state: RecorderState): string | null {
  return state.steps.length > 0 ? state.steps.join(' ') : null
}
