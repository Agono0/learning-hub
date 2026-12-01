/**
 * Dismissing a duplicate pair, and what the score cannot see (spec 20.31 LMS-272..274).
 *
 * A duplicate match is a question for the author, never a verdict: honest
 * repetition for spaced review matches, and a reworded duplicate can slip
 * through, so the finding is worded as a question. An author can dismiss a pair
 * for good. The dismissal is stored with the text hash of both sides, so an
 * edit to either one reopens the pair, and a dismissal belongs to one course. A
 * pair inside a review lesson is marked as likely intended rather than reported
 * as a problem. The help states the limits of the match: it is a lexical
 * measure, it says nothing about meaning, and it never reaches a learner. The
 * scores are shown to authors only, rounded to two places.
 *
 * Pure: the caller stores dismissals.
 */

/** Rounded to two places whenever a score is shown. */
export function shownScore(score: number): number {
  return Math.round(score * 100) / 100
}

/** A short, stable hash of the text, so a dismissal can tell whether a side changed. */
export function textHash(text: string): string {
  const flat = text.replace(/\s+/g, ' ').trim()
  let hash = 2166136261
  for (let i = 0; i < flat.length; i += 1) {
    hash ^= flat.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return (hash >>> 0).toString(16)
}

export interface PairKey {
  courseId: string
  leftKey: string
  rightKey: string
}

export interface Dismissal extends PairKey {
  leftHash: string
  rightHash: string
  at: number
}

const pairId = (pair: PairKey): string => `${pair.courseId}:${pair.leftKey}:${pair.rightKey}`

/** A dismissal holds until one side's text changes. */
export function isDismissed(
  pair: PairKey & { leftText: string; rightText: string },
  dismissals: readonly Dismissal[],
): boolean {
  const found = dismissals.find((d) => pairId(d) === pairId(pair))
  if (!found) return false
  return found.leftHash === textHash(pair.leftText) && found.rightHash === textHash(pair.rightText)
}

/** A dismissal is per course, so the same pair in another course is still asked about. */
export function dismiss(
  pair: PairKey & { leftText: string; rightText: string },
  at: number,
  dismissals: readonly Dismissal[],
): Dismissal[] {
  const kept = dismissals.filter((d) => pairId(d) !== pairId(pair))
  return [
    ...kept,
    {
      courseId: pair.courseId,
      leftKey: pair.leftKey,
      rightKey: pair.rightKey,
      leftHash: textHash(pair.leftText),
      rightHash: textHash(pair.rightText),
      at,
    },
  ]
}

/** A pair in a review lesson is likely intended, not a problem. */
export function likelyIntended(input: { inReviewLesson: boolean }): boolean {
  return input.inReviewLesson
}

/** A finding is a question for the author, in the reader's language. */
export function findingQuestion(locale: 'en' | 'ar'): string {
  return locale === 'ar'
    ? 'هل هذان التمرينان مكرران، أم أن التكرار مقصود للمراجعة؟'
    : 'Are these two exercises duplicates, or is the repetition meant for review?'
}

/** The limits, stated once beside the list and reopenable. */
export const MATCH_HELP: Record<'en' | 'ar', string> = {
  en: 'This compares wording, not meaning. A reworded duplicate can slip through, and two different questions that share words can match. No tool replaces reading them.',
  ar: 'هذه المقارنة تعتمد على الصياغة لا على المعنى. قد يفوت التكرار المعاد صياغته، وقد يتطابق سؤالان مختلفان يشتركان في الكلمات. لا تغني أي أداة عن قراءتهما.',
}

export function helpText(locale: 'en' | 'ar'): string {
  return MATCH_HELP[locale]
}

/** Dismissed pairs are counted for the author; a learner never sees a score. */
export function dismissedCount(dismissals: readonly Dismissal[], courseId: string): number {
  return dismissals.filter((d) => d.courseId === courseId).length
}

/** There is no learner-facing score; this returns null for every learner. */
export function scoreForLearner(): null {
  return null
}
