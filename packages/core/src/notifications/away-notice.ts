/**
 * A session that ended while the user was away (spec 08 file 34, AMB-3202). One
 * in app notice on return, no push, and never twice.
 */

/** Rule 1 and 2: one in app notice naming the length and offering a restart. */
export function onReturn(input: {
  endedWhileAway: boolean
  endedByUser: boolean
  discarded: boolean
  sharedDevice: boolean
  minutes: number
}): { shown: boolean; text: string | null; actions: string[]; push: false } {
  if (!input.endedWhileAway || input.endedByUser || input.discarded) {
    return { shown: false, text: null, actions: [], push: false }
  }
  const length = input.sharedDevice
    ? 'Your session ended.'
    : `Your session ended after ${input.minutes} minutes.`
  return { shown: true, text: length, actions: ['start-another'], push: false }
}

/** Rule 5: dismissed once and gone. */
export function afterDismissed(): { shownAgain: false } {
  return { shownAgain: false }
}

/** Rule 7: no urgency words and no count of missed sessions. */
export const URGENCY_TERMS = ['hurry', 'missed', 'last chance', 'now or never', 'overdue']

export function wordingCheck(copy: string): { clean: boolean; found: string[] } {
  const lowered = copy.toLowerCase()
  const found = URGENCY_TERMS.filter((term) => lowered.includes(term))
  return { clean: found.length === 0, found }
}
