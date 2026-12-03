/**
 * Leaving a locked ambient session (AMB-1302).
 *
 * The exit control is always on screen and reachable from the keyboard with one
 * shortcut that is shown on screen. Leaving asks one question with two answers:
 * end the session, or end it and keep the elapsed time as a short session. There
 * is no countdown, no hold to confirm and no phrase to type, the record says the
 * session ended early without calling it a failure, and the confirmation is
 * never remembered so it appears every time.
 *
 * This is the ambient focus lock, which is a different feature from the older
 * Max Focus precommitment gate in `./session.ts`: that gate's cooldown and PIN
 * belong to the precommitment mode and are untouched by this module.
 */

/** The two answers the exit question offers (rule 2). */
export const EXIT_CHOICES = ['end', 'end-and-keep'] as const
export type ExitChoice = (typeof EXIT_CHOICES)[number]

/** The keyboard shortcut is always shown on screen (rule 1). */
export const EXIT_SHORTCUT = 'Escape'

/** Never remembered: the question appears on every exit (rule 6). */
export const EXIT_CONFIRMATION_REMEMBERED = false

export const EXIT_QUESTION_KEY = 'ambient.lock.exit-question'
export const EXIT_END_KEY = 'ambient.lock.exit-end'
export const EXIT_KEEP_KEY = 'ambient.lock.exit-keep'

export interface ExitPromptModel {
  /** The exit control is always visible and keyboard reachable. */
  visible: true
  shortcut: string
  questionKey: string
  choices: { choice: ExitChoice; labelKey: string }[]
  /** No countdown, no hold, no phrase gate (rule 3). */
  countdown: null
  holdToConfirm: false
  phraseToType: null
}

/** The dialog the exit control opens. */
export function exitPrompt(): ExitPromptModel {
  return {
    visible: true,
    shortcut: EXIT_SHORTCUT,
    questionKey: EXIT_QUESTION_KEY,
    choices: [
      { choice: 'end', labelKey: EXIT_END_KEY },
      { choice: 'end-and-keep', labelKey: EXIT_KEEP_KEY },
    ],
    countdown: null,
    holdToConfirm: false,
    phraseToType: null,
  }
}

export interface ExitOutcome {
  endedEarly: true
  /** Elapsed time kept for the record; zero when the user chose to end outright. */
  elapsedMs: number
  /** Leaving never resets the streak and never subtracts points (rules 4 and 5). */
  streakReset: false
  pointsDelta: 0
  /** The record labels it ended early, never a failure. */
  label: 'ended-early'
  event: { name: 'focus.lock.exited'; endedEarly: true }
}

/** What the record says after an exit, for either choice (rules 4 and 5). */
export function exitOutcome(choice: ExitChoice, elapsedMs: number): ExitOutcome {
  const kept = choice === 'end-and-keep' ? Math.max(0, Math.round(elapsedMs)) : 0
  return {
    endedEarly: true,
    elapsedMs: kept,
    streakReset: false,
    pointsDelta: 0,
    label: 'ended-early',
    event: { name: 'focus.lock.exited', endedEarly: true },
  }
}
