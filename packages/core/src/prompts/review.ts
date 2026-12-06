/**
 * Review due suggestion (spec 18.60 NDG-003). A count, not a streak.
 */

export interface ReviewSuggestion {
  show: boolean
  key: string | null
  params: Record<string, string | number>
  /** Rule 4: what the button opens. */
  action: 'start_review' | null
}

/**
 * Rules 1, 2 and 5: the count and nothing else. No streak, no "days in a row", no number that could make a reader
 * feel they are falling behind.
 */
export function reviewSuggestion(
  dueCount: number,
  options: { enabled: boolean },
): ReviewSuggestion {
  if (!options.enabled || dueCount <= 0) return { show: false, key: null, params: {}, action: null }
  return {
    show: true,
    key: 'l7a.prompts.review',
    params: { count: dueCount },
    action: 'start_review',
  }
}
