/**
 * The estimated completion time (FTE-001, spec 14.98).
 *
 * The owner states that a form takes about N minutes, from a few stated
 * buckets. It is never computed from question count or past responses
 * (rule 2): a computed figure looks authoritative and is wrong often enough to
 * burn the trust it was meant to build.
 *
 * The estimate is informational only (FTE-002). Nothing derives from it: no
 * logic, no timer, no expiry. A response that takes longer than the estimate is
 * valid and unmarked, because the estimate is the owner's word, not a contract.
 *
 * Per-language text (rule 5): a language with no label shows no estimate rather
 * than a machine guess, so a form in Arabic never borrows an English phrase.
 */

/** The buckets an owner picks from (rule 1): a few stated phrases, not a free
 * number, because precision here is a promise the form cannot keep. */
export const TIME_ESTIMATE_BUCKETS = ['couple', 'five', 'ten', 'over15'] as const
export type TimeEstimateBucket = (typeof TIME_ESTIMATE_BUCKETS)[number]

/** The minutes each bucket stands for. Used only to sort and to compare; never
 * shown, because the bucket's own words are what the respondent reads. */
export const TIME_ESTIMATE_MINUTES: Record<TimeEstimateBucket, number> = {
  couple: 2,
  five: 5,
  ten: 10,
  over15: 15,
}

/** The stored estimate: the bucket and one label per language it was written
 * in. A language with no label shows nothing. */
export interface TimeEstimate {
  bucket: TimeEstimateBucket
  labels: Record<string, string>
}

export function isTimeEstimateBucket(value: unknown): value is TimeEstimateBucket {
  return typeof value === 'string' && (TIME_ESTIMATE_BUCKETS as readonly string[]).includes(value)
}

/** The estimate as the owner saved it, or null when there is none. */
export function readTimeEstimate(settings: Record<string, unknown>): TimeEstimate | null {
  const raw = settings.timeEstimate
  if (typeof raw !== 'object' || raw === null) return null
  const estimate = raw as Record<string, unknown>
  if (!isTimeEstimateBucket(estimate.bucket)) return null
  const labels: Record<string, string> = {}
  const stored = estimate.labels
  if (typeof stored === 'object' && stored !== null)
    for (const [language, label] of Object.entries(stored as Record<string, unknown>))
      if (typeof label === 'string' && label.trim() !== '') labels[language] = label.trim()
  return { bucket: estimate.bucket, labels }
}

/**
 * The words a respondent reads (rule 5): the label written for this language,
 * or nothing at all. Never another language's phrase, never a computed number.
 */
export function estimateLabel(estimate: TimeEstimate | null, language: string): string | null {
  if (!estimate) return null
  const key = (language || 'en').toLowerCase()
  const exact = estimate.labels[key]
  if (exact) return exact
  // A regional tag ("ar-EG") reads the language's label ("ar") and nothing else.
  const base = key.split('-')[0]
  return estimate.labels[base] ?? null
}

/**
 * Whether the estimate is shown on the welcome screen. It is not shown
 * mid-form (rule 3), and a closing date wins when only one line fits (rule 4):
 * the deadline changes behaviour, the estimate only informs it.
 */
export function estimateForWelcome(
  estimate: TimeEstimate | null,
  opts: { language: string; closesAt: string | null; roomForBoth?: boolean },
): string | null {
  if (!estimate) return null
  const label = estimateLabel(estimate, opts.language)
  if (!label) return null
  if (opts.closesAt && opts.roomForBoth !== true) return null
  return label
}

/** The estimate's own line, with the word that keeps it honest (rule 6). */
export function estimateSentence(label: string): string {
  return label
}
