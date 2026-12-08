/**
 * Publishing checklist (spec 20.06 LMS-062).
 *
 * Before a lesson can publish, a fixed checklist runs and blocks on anything
 * missing. The items are named, not summarised: a title, at least one
 * learning objective, at least one item or exercise, an estimated duration, a
 * language tag and no unresolved placeholder text. Every item is checked by
 * code rather than by an author ticking a box, except the placeholder check,
 * which is a text scan for the marker. The result lists each item as pass or
 * fail with its reason and the publish action is disabled while any fails.
 * The duration is between 1 and 240 minutes, the language tag is one the app
 * supports and a mixed-language lesson says so in the tag rather than picking
 * one silently, and an exercise needs at least one correct answer unless it is
 * free text, which says so.
 *
 * Pure: the caller supplies the lesson.
 */

export const DURATION_MIN_MINUTES = 1
export const DURATION_MAX_MINUTES = 240
export const PLACEHOLDER_MARKER = 'TODO:'

export const SUPPORTED_LANGUAGES = [
  'en',
  'ar',
  'fr',
  'es',
  'de',
  'he',
  'tr',
  'ur',
  'hi',
  'pt',
] as const

export type ChecklistItem =
  'title' | 'objective' | 'item' | 'duration' | 'language' | 'placeholder' | 'answers'

export const CHECKLIST_ORDER: readonly ChecklistItem[] = [
  'title',
  'objective',
  'item',
  'duration',
  'language',
  'placeholder',
  'answers',
]

export interface Exercise {
  id: string
  kind: 'choice' | 'free-text' | 'ordering' | 'match'
  correctAnswers: readonly string[]
}

export interface LessonDraft {
  title: string
  objectives: readonly string[]
  exercises: readonly Exercise[]
  /** Estimated duration in minutes. */
  durationMinutes: number | null
  /** The language tag, or `mixed` for a lesson that says so. */
  language: string | null
  /** Every text field the placeholder scan reads. */
  texts: readonly string[]
}

/**
 * Why a checklist item passed or failed, as a code the reader's own catalog can word (#7903).
 *
 * `reason` stays beside it: the API body and the log line are English, and a client with no
 * catalog for the code keeps the sentence rather than showing a dotted key.
 */
export type ChecklistOutcome =
  | 'titleMissing'
  | 'titleSet'
  | 'objectiveMissing'
  | 'objectives'
  | 'itemMissing'
  | 'items'
  | 'durationOutOfRange'
  | 'duration'
  | 'languageMissing'
  | 'languageMixed'
  | 'languageTag'
  | 'placeholders'
  | 'placeholdersNone'
  | 'answersMissing'
  | 'answersNotNeeded'
  | 'answersComplete'

export interface CheckResult {
  item: ChecklistItem
  pass: boolean
  outcome: ChecklistOutcome
  /** The number the outcome is about, when it has one: objectives, items, minutes, placeholders. */
  count?: number
  /** The language tag the outcome is about, for `languageTag`. */
  tag?: string
  reason: string
}

/** True when a supported tag or the explicit `mixed` tag is used. */
export function languageSupported(tag: string | null): boolean {
  if (!tag) return false
  const base = tag.split('-')[0]!.toLowerCase()
  return tag.toLowerCase() === 'mixed' || (SUPPORTED_LANGUAGES as readonly string[]).includes(base)
}

function checkAnswers(exercises: readonly Exercise[]): CheckResult {
  const needing = exercises.filter((e) => e.kind !== 'free-text')
  const missing = needing.filter(
    (e) => e.correctAnswers.filter((a) => a.trim() !== '').length === 0,
  )
  if (missing.length > 0)
    return {
      item: 'answers',
      pass: false,
      outcome: 'answersMissing',
      count: missing.length,
      reason: `no correct answer on ${missing.length} exercise(s)`,
    }
  if (needing.length === 0 && exercises.length > 0)
    return {
      item: 'answers',
      pass: true,
      outcome: 'answersNotNeeded',
      reason: 'free text only, no answer key needed',
    }
  return {
    item: 'answers',
    pass: true,
    outcome: 'answersComplete',
    reason: 'every exercise has an answer',
  }
}

/** Runs the whole checklist in its fixed order. */
export function runChecklist(lesson: LessonDraft): CheckResult[] {
  const results: CheckResult[] = []
  results.push(
    lesson.title.trim() === ''
      ? {
          item: 'title',
          pass: false,
          outcome: 'titleMissing',
          reason: 'no title',
        }
      : {
          item: 'title',
          pass: true,
          outcome: 'titleSet',
          reason: 'title set',
        },
  )
  results.push(
    lesson.objectives.filter((o) => o.trim() !== '').length === 0
      ? {
          item: 'objective',
          pass: false,
          outcome: 'objectiveMissing',
          reason: 'no learning objective',
        }
      : {
          item: 'objective',
          pass: true,
          outcome: 'objectives',
          count: lesson.objectives.length,
          reason: `${lesson.objectives.length} objective(s)`,
        },
  )
  results.push(
    lesson.exercises.length === 0
      ? {
          item: 'item',
          pass: false,
          outcome: 'itemMissing',
          reason: 'no item or exercise',
        }
      : {
          item: 'item',
          pass: true,
          outcome: 'items',
          count: lesson.exercises.length,
          reason: `${lesson.exercises.length} item(s)`,
        },
  )
  const d = lesson.durationMinutes
  results.push(
    d === null || d < DURATION_MIN_MINUTES || d > DURATION_MAX_MINUTES
      ? {
          item: 'duration',
          pass: false,
          outcome: 'durationOutOfRange',
          reason: `duration must be ${DURATION_MIN_MINUTES} to ${DURATION_MAX_MINUTES} minutes`,
        }
      : {
          item: 'duration',
          pass: true,
          outcome: 'duration',
          count: d,
          reason: `${d} minutes`,
        },
  )
  results.push(
    languageSupported(lesson.language)
      ? {
          item: 'language',
          pass: true,
          outcome: lesson.language === 'mixed' ? 'languageMixed' : 'languageTag',
          tag: lesson.language ?? undefined,
          reason: lesson.language === 'mixed' ? 'declared mixed' : `tag ${lesson.language}`,
        }
      : {
          item: 'language',
          pass: false,
          outcome: 'languageMissing',
          reason: 'unsupported or missing language tag',
        },
  )
  const placeholders = lesson.texts.filter((t) => t.includes(PLACEHOLDER_MARKER)).length
  results.push(
    placeholders > 0
      ? {
          item: 'placeholder',
          pass: false,
          outcome: 'placeholders',
          count: placeholders,
          reason: `${placeholders} unresolved placeholder(s)`,
        }
      : {
          item: 'placeholder',
          pass: true,
          outcome: 'placeholdersNone',
          reason: 'no placeholder text',
        },
  )
  results.push(checkAnswers(lesson.exercises))
  return results
}

/** Publishing is allowed only when every item passes. */
export function canPublish(lesson: LessonDraft): { allowed: boolean; failures: CheckResult[] } {
  const failures = runChecklist(lesson).filter((r) => !r.pass)
  return { allowed: failures.length === 0, failures }
}
