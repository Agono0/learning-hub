/**
 * What notes are not (spec 08 file 26, AMB-2606). The user's own writing, not
 * training data, not a measure, and never in an event payload.
 */

/** Rule 1: no analysis of any kind. */
export function analysesText(): false {
  return false
}

/** Rule 2: no score, streak, insight or recommendation reads a note. */
export function feedsScoreOrStreak(): false {
  return false
}

/** Rule 3: nothing is shared without an explicit action on that note. */
export function sharedWithoutAction(): false {
  return false
}

/** Rule 4: no claim that writing notes improves focus or memory. */
export function benefitClaim(): null {
  return null
}

/** Rule 5: no aggregate includes note text, word counts included. */
export function inAggregateStats(): false {
  return false
}

/** Rule 6 and 7: the help text says where notes live, and the payload test proves nothing carries text. */
export const NOTES_STATEMENT = 'Your notes are stored with your sessions and stay yours.'

export function eventPayload(text: string): { event: string; carriesText: false } {
  void text
  return { event: 'note.saved', carriesText: false }
}
