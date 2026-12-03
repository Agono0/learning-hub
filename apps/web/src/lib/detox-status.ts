/**
 * The words the detox wizard needs and never had (spec 16.90 DTW-002).
 *
 * The wizard posted a step, refetched, and said nothing: a failed save looked exactly like a
 * successful one, a completed list looked like any other list, and a learner using a screen reader
 * had no way to know a toggle had landed. These helpers hold the wording and the arithmetic so the
 * component stays a view and the rules can be tested without a DOM.
 */

export interface DetoxStepLike {
  id: string
  label: string
}

export interface WizardProgress {
  completed: number
  total: number
  /** True when every step is done and there is at least one step. */
  done: boolean
}

/** How far the wizard is, counting only steps the server actually has. */
export function wizardProgress(
  state: Record<string, boolean>,
  steps: DetoxStepLike[],
): WizardProgress {
  const completed = steps.filter((step) => state[step.id] === true).length
  return { completed, total: steps.length, done: steps.length > 0 && completed === steps.length }
}

/**
 * What a screen reader hears after a toggle: the step's number, whether it was completed or
 * reopened, and where that leaves the wizard.
 */
export function toggleStatusText(
  stepIndex: number,
  isDone: boolean,
  progress: WizardProgress,
): string {
  const position = `${progress.completed} of ${progress.total}`
  return isDone
    ? `Step ${stepIndex + 1} done, ${position}.`
    : `Step ${stepIndex + 1} reopened, ${position}.`
}

/** The one calm line when everything is done: no streak, no reward, no confetti. */
export const FINISHED_LINE = 'Done. You can reopen any step.'

/** What the wizard says when a save fails. It names the action, not the network. */
export const TOGGLE_ERROR_TEXT = 'That step did not save.'

/** The retry affordance beside that line. */
export const TOGGLE_RETRY_TEXT = 'Try again'

/** The load failure line, which now carries its own retry. */
export const LOAD_ERROR_TEXT = 'Could not load the wizard.'

/**
 * The step a retry should repeat. A failed save knows which step it was; if nothing was recorded,
 * there is nothing honest to retry and the wizard stays quiet.
 */
export function retryTarget(
  lastAttempt: string | null,
  steps: DetoxStepLike[],
): DetoxStepLike | null {
  if (lastAttempt === null) return null
  return steps.find((step) => step.id === lastAttempt) ?? null
}
