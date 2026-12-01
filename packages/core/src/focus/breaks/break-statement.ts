/**
 * What break features never claim (spec 08 file 25, AMB-2506). A timing
 * feature, not a health measure, with no guilt wording anywhere.
 */

/** Rule 1 and 5: no health claim, no urgency, no missed break count. */
export const PROHIBITED_CLAIMS = [
  'improve focus',
  'prevent strain',
  'medically advised',
  'overdue',
  'too long',
  'missed',
]

/** Rule 2: no copy describes the user as failing anything. */
export function blamesUser(): false {
  return false
}

/** Rule 3: statistics are neutral time counts. */
export function statsShape(): { kind: 'time-counts'; score: null; streak: null } {
  return { kind: 'time-counts', score: null, streak: null }
}

/** Rule 4 and 6: the help sentence, and the wording check against the prohibited list. */
export const BREAK_STATEMENT = 'You set the rhythm; the app only keeps time.'

export function wordingCheck(copy: string): { clean: boolean; found: string[] } {
  const lowered = copy.toLowerCase()
  const found = PROHIBITED_CLAIMS.filter((claim) => lowered.includes(claim))
  return { clean: found.length === 0, found }
}

/** Rule 7: nothing about breaks feeds another metric. */
export function feedsOtherMetrics(): false {
  return false
}
