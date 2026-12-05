/**
 * View helpers for the proof screen (PRM-351 to PRM-353).
 *
 * The rules are in `@learning-hub/core/auth` and the API answers with a decision. This file turns
 * that decision into the one line the screen shows, names each action, and says which actions are
 * the destructive ones so they read differently.
 */
import type { StepUpDecision } from '@learning-hub/core/auth/index'

export type StepUpTone = 'allowed' | 'needs' | 'stale' | 'locked'

/** Which of the four states the action is in, so the screen picks one badge. */
export function decisionTone(decision: StepUpDecision): StepUpTone {
  if (decision.allowed) return 'allowed'
  if (decision.reason === 'locked') return 'locked'
  if (decision.reason === 'stale_proof') return 'stale'
  return 'needs'
}

/** The line under the action: what stands in the way, or how long the proof still holds. */
export function decisionLine(
  decision: StepUpDecision,
  lockedLabel: string,
): { key: string; params?: Record<string, string | number> } {
  switch (decisionTone(decision)) {
    case 'allowed':
      return { key: 'stepup.state.allowed', params: { n: decision.minutesLeft ?? 0 } }
    case 'locked':
      return { key: 'stepup.state.locked', params: { time: lockedLabel } }
    case 'stale':
      return { key: 'stepup.state.stale' }
    default:
      return { key: 'stepup.state.needs' }
  }
}

/** Attempts left, shown only when some have been used, so a first try stays quiet. */
export function attemptsNote(decision: StepUpDecision): { key: string; n: number } | null {
  if (!decision.required || decision.attemptsLeft >= 3) return null
  return { key: 'stepup.attempts', n: decision.attemptsLeft }
}

/** Actions that destroy something read in the warning tone, the rest plainly. */
export function isDestructive(action: string): boolean {
  return action === 'workspace.delete' || action === 'ownership.transfer'
}

/** Message key for an action's name. */
export function actionLabelKey(action: string): string {
  return `stepup.action.${action}`
}

/** The methods the screen offers, in the order it offers them. */
export const STEP_UP_METHODS = ['passkey', 'password', 'second-factor'] as const
export type StepUpMethod = (typeof STEP_UP_METHODS)[number]

export function methodLabelKey(method: string): string {
  return `stepup.method.${method}`
}

/** Whether the field for the chosen method is a password box or a code box. */
export function methodInputType(method: string): 'password' | 'text' {
  return method === 'password' ? 'password' : 'text'
}

/** A proof result, as the API returns it. */
export function isLockedNow(decision: StepUpDecision): boolean {
  return decision.reason === 'locked'
}
