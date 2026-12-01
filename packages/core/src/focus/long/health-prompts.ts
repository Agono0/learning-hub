/**
 * Long session prompts (spec 08 file 17, AMB-1703). Gentle, at most twice, and
 * gone in twenty seconds if ignored.
 */

/** Rule 1: the minutes of continuous focus that earn a prompt. */
export const PROMPT_AT_MINUTES = [50, 100] as const

/** Rule 1: no more than this many in a session. */
export const MAX_PROMPTS = 2

/** Rule 2: a prompt disappears after this long if it is ignored. */
export const PROMPT_VISIBLE_SECONDS = 20

/** Rule 3: prompts are off by default below this session length, on above it. */
export const PROMPTS_ON_ABOVE_MINUTES = 45

export interface PromptState {
  shown: number[]
  dismissed: number[]
}

/** Rule 3: the default for a session length. */
export function promptsDefaultOn(sessionMinutes: number): boolean {
  return sessionMinutes > PROMPTS_ON_ABOVE_MINUTES
}

/**
 * Rule 1, rule 2, rule 5 and rule 7: the prompt due now, if any. A dismissed
 * minute is never offered again, and the timer is never paused for it.
 */
export function duePrompt(
  state: PromptState,
  continuousMinutes: number,
  enabled: boolean,
): number | null {
  if (!enabled) return null
  if (state.shown.length >= MAX_PROMPTS) return null
  const due = PROMPT_AT_MINUTES.find(
    (minute) =>
      continuousMinutes >= minute &&
      !state.shown.includes(minute) &&
      !state.dismissed.includes(minute),
  )
  return due ?? null
}

/** Rule 6: neutral words, no health claim, no medical advice, no body talk. */
export const PROMPT_TEXT = 'A break, some water, a stretch. Your session keeps running.'

export function promptCopyHasClaim(text: string): boolean {
  return /health|posture|injur|doctor|medical|burn|calorie|weight|circulation/i.test(text)
}

/** Rule 4: one click turns prompts off for good. */
export function turnOffPermanently(): { promptsEnabled: false } {
  return { promptsEnabled: false }
}

/** Rule 5: a prompt never plays a sound of its own. */
export function promptSound(): null {
  return null
}

/** Rule 2: a prompt is a line, never a modal. */
export function promptIsModal(): false {
  return false
}
