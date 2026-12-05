/**
 * Resume suggestion after days away (spec 18.60 NDG-002). Once per absence, no guilt.
 */

export interface AbsenceInfo {
  /** Whole days since the reader last opened anything. */
  daysAway: number
  /** Set once the card has been shown for this absence, so it cannot repeat. */
  shownForThisAbsence: boolean
  /** Rule 5: the reader can turn this prompt off. */
  enabled: boolean
}

export interface ResumeSuggestion {
  show: boolean
  key: string | null
  params: Record<string, string>
}

/** Rule 1: one card per absence, which is what `shownForThisAbsence` records. */
export const ABSENCE_DAYS = 3

export function resumeSuggestion(
  absence: AbsenceInfo,
  lastPlace: { title: string; percent: number },
): ResumeSuggestion {
  if (!absence.enabled || absence.shownForThisAbsence || absence.daysAway < ABSENCE_DAYS) {
    return { show: false, key: null, params: {} }
  }
  // Rule 3: the wording names the place and the progress and nothing about how long the reader was away.
  return {
    show: true,
    key: 'l7a.prompts.resume',
    params: { title: lastPlace.title, percent: String(Math.round(lastPlace.percent)) },
  }
}
