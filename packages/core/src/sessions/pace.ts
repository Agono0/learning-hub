/**
 * Reading speed estimate (spec 18.43 FCL-005). The reader's own pace, as a range, computed locally.
 *
 * Formula, documented because rule 6 asks for it: words per minute is the median of the reader's recent sessions
 * (words read divided by active minutes). The estimate is the remaining words divided by the fast and slow ends of
 * that pace, where fast is 25 percent above the median and slow is 25 percent below. A range is shown because a
 * single number would claim a precision the measurement does not have.
 */

export interface PaceSample {
  words: number
  activeMs: number
}

export interface PaceEstimate {
  /** Rule 2: a range in minutes, slow end first. */
  slowMinutes: number
  fastMinutes: number
  /** Rule 3: off means no estimate, and the caller shows nothing. */
  enabled: boolean
  /** Rule 4: ink pages have no word count, so there is no estimate to give. */
  key: string | null
}

/** Rule 1: computed from what is on the device, with no model and no server. */
export function medianWpm(samples: readonly PaceSample[]): number | null {
  const rates = samples
    .filter((s) => s.activeMs > 0 && s.words > 0)
    .map((s) => s.words / (s.activeMs / 60_000))
    .sort((a, b) => a - b)
  if (rates.length === 0) return null
  const mid = Math.floor(rates.length / 2)
  return rates.length % 2 === 0 ? (rates[mid - 1]! + rates[mid]!) / 2 : rates[mid]!
}

/** Rule 5: a pace that moved by more than this share is not the reader's pace any more. */
export const PACE_RESET_RATIO = 0.4

export function estimateRemaining(
  remainingWords: number,
  samples: readonly PaceSample[],
  options: { enabled: boolean; inkPage?: boolean } = { enabled: true },
): PaceEstimate {
  const wpm = medianWpm(samples)
  if (!options.enabled || options.inkPage || wpm === null || remainingWords <= 0) {
    return { slowMinutes: 0, fastMinutes: 0, enabled: options.enabled, key: null }
  }
  return {
    slowMinutes: Math.ceil(remainingWords / (wpm * (1 + 0.25))),
    fastMinutes: Math.ceil(remainingWords / (wpm * (1 - 0.25))),
    enabled: true,
    key: 'l7b.sessions.pace',
  }
}

/** Rule 5: whether the recent pace is far enough from the stored one to start over. */
export function paceChanged(stored: number, recent: number): boolean {
  if (stored <= 0 || recent <= 0) return false
  return Math.abs(recent - stored) / stored > PACE_RESET_RATIO
}
