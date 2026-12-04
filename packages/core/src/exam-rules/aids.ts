/**
 * Learning HUB: exam accessibility aids and accommodations (ARE-122 to
 * ARE-125, ARE-035). Aids change presentation only. A profile can lock aids
 * off for a sitting, and the lock is shown before the exam starts.
 */

export const READING_AIDS = ['text-spacing', 'large-font', 'line-focus', 'tashkeel'] as const
export type ReadingAid = (typeof READING_AIDS)[number]

export const COGNITIVE_AIDS = ['hide-timer', 'one-per-screen', 'simple-results'] as const
export type CognitiveAid = (typeof COGNITIVE_AIDS)[number]

export type Aid = ReadingAid | CognitiveAid

export interface AidProfile {
  /** Aids the profile turns off for the sitting. */
  lockedOff: readonly Aid[]
  /** The exam assesses reading without diacritics, so tashkeel stays off. */
  readingWithoutDiacritics?: boolean
}

export interface AidResolution {
  applied: Aid[]
  /** Aids the learner asked for that the profile refuses. Shown before start. */
  refused: Aid[]
  /** Plain notices for the pre-start screen. */
  notices: AidNotice[]
}

export type AidNotice =
  | { kind: 'locked'; aid: Aid }
  | { kind: 'timer-hidden-but-enforced' }
  | { kind: 'tashkeel-unavailable' }

function isAid(x: string): x is Aid {
  return (
    (READING_AIDS as readonly string[]).includes(x) ||
    (COGNITIVE_AIDS as readonly string[]).includes(x)
  )
}

/** Works out which of the learner's chosen aids apply to this sitting. */
export function resolveAids(requested: readonly string[], profile: AidProfile): AidResolution {
  const locked = new Set<Aid>(profile.lockedOff)
  if (profile.readingWithoutDiacritics) locked.add('tashkeel')
  const applied: Aid[] = []
  const refused: Aid[] = []
  for (const r of new Set(requested)) {
    if (!isAid(r)) continue
    if (locked.has(r)) refused.push(r)
    else applied.push(r)
  }
  const notices: AidNotice[] = []
  for (const a of refused) {
    notices.push(a === 'tashkeel' ? { kind: 'tashkeel-unavailable' } : { kind: 'locked', aid: a })
  }
  if (applied.includes('hide-timer')) notices.push({ kind: 'timer-hidden-but-enforced' })
  return { applied, refused, notices }
}

/** Aids never change content or grading. */
export function aidAffectsGrading(_aid: Aid): false {
  return false
}

export const MAX_TIME_FACTOR = 3

/**
 * Extended-time factors stack by multiplication and are capped at 3x. Factors
 * below 1 and non-finite values are ignored.
 */
export function combineTimeFactors(factors: readonly number[]): number {
  let product = 1
  for (const f of factors) {
    if (Number.isFinite(f) && f >= 1) product *= f
  }
  return Math.min(MAX_TIME_FACTOR, Math.round(product * 1000) / 1000)
}

export function extendedDurationMs(baseMs: number, factors: readonly number[]): number {
  if (!Number.isFinite(baseMs) || baseMs <= 0) return 0
  return Math.round(baseMs * combineTimeFactors(factors))
}

export interface TimerDisplay {
  visible: boolean
  /** The clock keeps running and the deadline stays enforced either way. */
  enforced: true
  /** With the timer hidden, only the end-of-time warning is shown. */
  warnOnlyAtEnd: boolean
}

export function timerDisplay(applied: readonly Aid[]): TimerDisplay {
  const hidden = applied.includes('hide-timer')
  return { visible: !hidden, enforced: true, warnOnlyAtEnd: hidden }
}

export type WarningChannel = 'visual-banner' | 'haptic' | 'sound'

/** Time warnings and completions never rely on sound alone (ARE-125). */
export function warningChannels(opts: {
  soundOn: boolean
  hapticsAvailable: boolean
}): WarningChannel[] {
  const out: WarningChannel[] = ['visual-banner']
  if (opts.hapticsAvailable) out.push('haptic')
  if (opts.soundOn) out.push('sound')
  return out
}

export const MIN_TARGET_PX = 44

export function targetMeetsMinimum(widthPx: number, heightPx: number): boolean {
  return widthPx >= MIN_TARGET_PX && heightPx >= MIN_TARGET_PX
}

export type QuestionKind =
  | 'multiple-choice'
  | 'true-false'
  | 'typed'
  | 'matching'
  | 'ordering'
  | 'fill-blank'
  | 'numeric'
  | 'dictation'
  | 'oral'

/** Interaction styles a question needs. Ordering must offer a non-drag path. */
export function requiredInteractions(kind: QuestionKind): {
  drag: boolean
  tapAlternative: boolean
} {
  if (kind === 'ordering' || kind === 'matching') return { drag: true, tapAlternative: true }
  return { drag: false, tapAlternative: false }
}

/** Whether a question kind can be attempted without any drag gesture. */
export function completableWithoutDrag(
  kind: QuestionKind,
  tapAlternativeOffered: boolean,
): boolean {
  const need = requiredInteractions(kind)
  return !need.drag || tapAlternativeOffered
}

/** Dictation offers a transcript variant, marked as a different skill (ARE-125). */
export function dictationVariant(hearingAccommodation: boolean): {
  variant: 'audio' | 'transcript'
  skill: 'listening' | 'reading'
} {
  return hearingAccommodation
    ? { variant: 'transcript', skill: 'reading' }
    : { variant: 'audio', skill: 'listening' }
}

/**
 * A hover reveal has a focus and a tap twin (ARE-123 rule 4). Anything that
 * appears on hover alone is invisible to a touch screen and to a keyboard, so
 * the same label is reachable three ways and the answer says so.
 */
export function hoverReveal(label: string): {
  hover: string
  focus: string
  tap: string
  equivalent: true
} {
  return { hover: label, focus: label, tap: label, equivalent: true }
}

/**
 * Audio without a transcript fails the content health check (ARE-125 rule 3).
 * A learner who cannot hear must still be able to answer, so an audio prompt
 * with no text equivalent is a content defect, reported by id.
 */
export function audioHealthCheck(
  items: readonly { id: string; hasAudio: boolean; hasTranscript: boolean }[],
): { failures: string[]; passes: boolean } {
  const failures = items
    .filter((item) => item.hasAudio && !item.hasTranscript)
    .map((item) => item.id)
  return { failures, passes: failures.length === 0 }
}
