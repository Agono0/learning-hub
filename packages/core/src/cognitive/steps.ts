/**
 * @file steps.ts
 * @description Step n of m, and going back without losing anything (spec 16.67 OBS-003).
 *
 * A multi step flow that does not say where the reader is feels endless, and one that loses their
 * answers when they go back one step teaches them not to go back at all. The exit confirmation is the
 * other half of the same problem: asking every time trains the reader to dismiss it, so it is asked
 * only when there is something to lose.
 *
 * This module is pure: the step text, the moves, and the two exit decisions. The wording is catalog
 * keys in `packages/core/src/i18n/catalogs/lanes/a16-cognitive.ts`.
 */

import type { Translator } from '../i18n'

/** Where the reader is in a flow. */
export interface FlowStep {
  /** The step they are on, counting from one. */
  step: number
  /** How many steps the flow has. */
  total: number
}

/** The step text, such as "Step 2 of 5" (rule 1). */
export function stepText(flow: FlowStep, t: Translator): string {
  return t.t('cognitive.steps.text', { step: String(flow.step), total: String(flow.total) })
}

/** True when there is a step to go back to. */
export function canGoBack(flow: FlowStep): boolean {
  return flow.step > 1
}

/** True when there is a step to go on to. */
export function canGoForward(flow: FlowStep): boolean {
  return flow.step < flow.total
}

/**
 * Moves one step back (rule 2). Nothing else changes: the answers live outside this state, which is
 * what makes going back lossless, and the module never clears them.
 */
export function goBack(flow: FlowStep): FlowStep {
  return canGoBack(flow) ? { ...flow, step: flow.step - 1 } : flow
}

/** Moves one step on, and stops at the last step rather than running past it. */
export function goForward(flow: FlowStep): FlowStep {
  return canGoForward(flow) ? { ...flow, step: flow.step + 1 } : flow
}

/**
 * Whether leaving needs a confirmation (rule 4): only when there is something to lose. A reader who
 * has changed nothing can leave without being asked, which is what keeps the question meaningful.
 */
export function exitNeedsConfirm(dirty: boolean): boolean {
  return dirty
}

/** Whether the flow should keep a draft when the reader leaves (rule 3). Same condition, different job. */
export function shouldSaveDraft(dirty: boolean): boolean {
  return dirty
}
