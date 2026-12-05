/**
 * Hand overrides for the alignment and Bloom readings (LMS-295, LMS-297, LMS-300).
 *
 * The computed readings in `alignment.ts` and `bloom.ts` are lexical and verb-based. They are
 * guesses. An author who knows better can overrule three of them:
 *  - an exercise's match to its lesson objective (LMS-295),
 *  - a lesson objective's Bloom level (LMS-297),
 *  - which lessons cover a course outcome (LMS-300).
 *
 * Rules that hold everywhere in this file:
 *  1. The computed value is never thrown away. Every effective row carries both the computed and
 *     the hand value, and says which one is in force.
 *  2. A hand override that points at something that no longer exists is reported as stale and is
 *     ignored, never applied to a different thing by position.
 *  3. A hand override that equals the computed value is reported as redundant, so the list does not
 *     grow with entries that change nothing.
 *  4. Nothing here edits the course. The overrides are a separate document the caller stores.
 */
import type { LhcfCourse } from '../lhcf/schema'
import {
  alignCourse,
  type AlignmentCell,
  type AlignmentMatrix,
  type ObjectiveRow,
  type OutcomeRow,
} from './alignment'
import { BLOOM_LEVELS, bloomRank, formatCanReach, readObjective, type BloomLevel } from './bloom'
import { indexCourse, type CourseIndex } from './course-index'

/** Longest note an author may attach to one override. */
export const HAND_NOTE_MAX = 280
/** Most overrides one course may carry in each of the three lists. */
export const HAND_OVERRIDE_CAP = 500

export interface HandMatch {
  /** `true` forces a match, `false` forces "does not match". */
  matched: boolean
  note?: string
}

export interface HandLevel {
  level: BloomLevel
  note?: string
}

export interface HandOutcomeLinks {
  /** Lesson slugs the author says cover this outcome. May be empty: "no lesson covers it". */
  lessons: string[]
  note?: string
}

export interface HandOverrides {
  /** Keyed by the exercise path used in the alignment matrix, such as `modules[0].lessons[1].exercises[0]`. */
  matches: Record<string, HandMatch>
  /** Keyed by lesson slug. */
  levels: Record<string, HandLevel>
  /** Keyed by the outcome's exact text, so reordering the outcomes does not move the override. */
  outcomes: Record<string, HandOutcomeLinks>
}

export function emptyHandOverrides(): HandOverrides {
  return { matches: {}, levels: {}, outcomes: {} }
}

export type HandIssueKind =
  | 'stale-exercise'
  | 'stale-lesson'
  | 'stale-outcome'
  | 'unknown-level'
  | 'unknown-linked-lesson'
  | 'redundant'
  | 'note-too-long'
  | 'too-many'

export interface HandIssue {
  kind: HandIssueKind
  list: 'matches' | 'levels' | 'outcomes'
  key: string
  message: string
  /** A stale or invalid entry is ignored when the overrides are applied. A redundant one still applies. */
  ignored: boolean
}

export interface HandReport {
  issues: HandIssue[]
  /** Overrides that survive validation, ready to apply. */
  usable: HandOverrides
}

function isPlainObject(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null && !Array.isArray(x)
}

/**
 * Read an unknown value (a stored JSON document) into `HandOverrides`. Unknown shapes become empty
 * lists, because a corrupted override file must not stop the course from loading.
 */
export function parseHandOverrides(raw: unknown): HandOverrides {
  const out = emptyHandOverrides()
  if (!isPlainObject(raw)) return out
  if (isPlainObject(raw.matches))
    for (const [k, v] of Object.entries(raw.matches))
      if (isPlainObject(v) && typeof v.matched === 'boolean')
        out.matches[k] = {
          matched: v.matched,
          ...(typeof v.note === 'string' ? { note: v.note } : {}),
        }
  if (isPlainObject(raw.levels))
    for (const [k, v] of Object.entries(raw.levels))
      if (isPlainObject(v) && typeof v.level === 'string')
        out.levels[k] = {
          level: v.level as BloomLevel,
          ...(typeof v.note === 'string' ? { note: v.note } : {}),
        }
  if (isPlainObject(raw.outcomes))
    for (const [k, v] of Object.entries(raw.outcomes))
      if (isPlainObject(v) && Array.isArray(v.lessons))
        out.outcomes[k] = {
          lessons: v.lessons.filter((s): s is string => typeof s === 'string'),
          ...(typeof v.note === 'string' ? { note: v.note } : {}),
        }
  return out
}

/** Check overrides against the course and the computed matrix. Never throws. */
export function validateHandOverrides(
  course: LhcfCourse,
  overrides: HandOverrides,
  matrix: AlignmentMatrix = alignCourse(course),
  index: CourseIndex = indexCourse(course),
): HandReport {
  const issues: HandIssue[] = []
  const usable = emptyHandOverrides()
  const exercisePaths = new Map<string, AlignmentCell>()
  for (const r of matrix.rows) for (const c of r.cells) exercisePaths.set(c.exercisePath, c)
  const lessonSlugs = new Set(index.lessons.map((l) => l.lesson.slug))
  const outcomeTexts = new Set(course.outcomes)
  const levelOfLesson = new Map(matrix.rows.map((r) => [r.lessonSlug, r.level]))

  const capped = <T>(list: 'matches' | 'levels' | 'outcomes', entries: [string, T][]) => {
    if (entries.length <= HAND_OVERRIDE_CAP) return entries
    issues.push({
      kind: 'too-many',
      list,
      key: '',
      message: `${entries.length} ${list} overrides; only the first ${HAND_OVERRIDE_CAP} are used.`,
      ignored: false,
    })
    return entries.slice(0, HAND_OVERRIDE_CAP)
  }
  const noteOk = (
    list: HandIssue['list'],
    key: string,
    note: string | undefined,
  ): string | undefined => {
    if (note === undefined) return undefined
    if (note.length <= HAND_NOTE_MAX) return note
    issues.push({
      kind: 'note-too-long',
      list,
      key,
      message: `The note is ${note.length} characters; it is cut to ${HAND_NOTE_MAX}.`,
      ignored: false,
    })
    return note.slice(0, HAND_NOTE_MAX)
  }

  for (const [key, v] of capped('matches', Object.entries(overrides.matches))) {
    const cell = exercisePaths.get(key)
    if (!cell) {
      issues.push({
        kind: 'stale-exercise',
        list: 'matches',
        key,
        message: `No exercise at "${key}" any more. The override is ignored.`,
        ignored: true,
      })
      continue
    }
    if (cell.matched === v.matched)
      issues.push({
        kind: 'redundant',
        list: 'matches',
        key,
        message: `The computed reading already says ${v.matched ? 'matched' : 'not matched'}.`,
        ignored: false,
      })
    const note = noteOk('matches', key, v.note)
    usable.matches[key] = { matched: v.matched, ...(note ? { note } : {}) }
  }

  for (const [key, v] of capped('levels', Object.entries(overrides.levels))) {
    if (!lessonSlugs.has(key)) {
      issues.push({
        kind: 'stale-lesson',
        list: 'levels',
        key,
        message: `No lesson "${key}" any more. The override is ignored.`,
        ignored: true,
      })
      continue
    }
    if (!(BLOOM_LEVELS as readonly string[]).includes(v.level)) {
      issues.push({
        kind: 'unknown-level',
        list: 'levels',
        key,
        message: `"${String(v.level)}" is not one of ${BLOOM_LEVELS.join(', ')}. The override is ignored.`,
        ignored: true,
      })
      continue
    }
    if (levelOfLesson.get(key) === v.level)
      issues.push({
        kind: 'redundant',
        list: 'levels',
        key,
        message: `The objective verb already reads as ${v.level}.`,
        ignored: false,
      })
    const note = noteOk('levels', key, v.note)
    usable.levels[key] = { level: v.level, ...(note ? { note } : {}) }
  }

  const computedByText = new Map(matrix.outcomes.map((o) => [o.outcome, o]))
  for (const [key, v] of capped('outcomes', Object.entries(overrides.outcomes))) {
    if (!outcomeTexts.has(key)) {
      issues.push({
        kind: 'stale-outcome',
        list: 'outcomes',
        key,
        message: 'No outcome with this exact text any more. The override is ignored.',
        ignored: true,
      })
      continue
    }
    const unknown = v.lessons.filter((s) => !lessonSlugs.has(s))
    for (const s of unknown)
      issues.push({
        kind: 'unknown-linked-lesson',
        list: 'outcomes',
        key,
        message: `Lesson "${s}" does not exist. That link is dropped.`,
        ignored: true,
      })
    const lessons = [...new Set(v.lessons.filter((s) => lessonSlugs.has(s)))]
    const computed = computedByText.get(key)?.lessons.map((l) => l.slug) ?? []
    if (lessons.length === computed.length && lessons.every((s) => computed.includes(s)))
      issues.push({
        kind: 'redundant',
        list: 'outcomes',
        key,
        message: 'The computed lessons already match this list.',
        ignored: false,
      })
    const note = noteOk('outcomes', key, v.note)
    usable.outcomes[key] = { lessons, ...(note ? { note } : {}) }
  }
  return { issues, usable }
}

export type Source = 'computed' | 'hand'

export interface EffectiveCell extends AlignmentCell {
  computedMatched: boolean
  source: Source
  note?: string
}

export interface EffectiveRow extends Omit<ObjectiveRow, 'cells' | 'level'> {
  cells: EffectiveCell[]
  /** The level in force. */
  level: BloomLevel | null
  computedLevel: BloomLevel | null
  levelSource: Source
  levelNote?: string
}

export interface EffectiveOutcome extends Omit<OutcomeRow, 'lessons' | 'covered'> {
  /** Lesson slugs in force. For a computed row these are the scored lessons; for a hand row, the author's list. */
  lessons: { slug: string; score: number | null; shared: string[]; source: Source }[]
  covered: boolean
  computedCovered: boolean
  source: Source
  note?: string
}

export interface EffectiveMatrix {
  rows: EffectiveRow[]
  outcomes: EffectiveOutcome[]
  levelCounts: Record<BloomLevel | 'unknown', number>
  /** How many readings the hand overrides changed, by list. */
  changed: { matches: number; levels: number; outcomes: number }
}

/**
 * Put the validated overrides over the computed matrix. Pass the `usable` part of a `HandReport`.
 * Unvalidated overrides are tolerated: an entry that points at nothing simply finds no row.
 */
export function applyHandOverrides(
  course: LhcfCourse,
  matrix: AlignmentMatrix,
  overrides: HandOverrides,
  index: CourseIndex = indexCourse(course),
): EffectiveMatrix {
  const typeOf = new Map(index.exercises.map((e) => [e.path, e.exercise.type]))
  const changed = { matches: 0, levels: 0, outcomes: 0 }
  const levelCounts = Object.fromEntries([...BLOOM_LEVELS, 'unknown'].map((l) => [l, 0])) as Record<
    BloomLevel | 'unknown',
    number
  >

  const rows: EffectiveRow[] = matrix.rows.map((row) => {
    const hl = overrides.levels[row.lessonSlug]
    const level =
      hl && (BLOOM_LEVELS as readonly string[]).includes(hl.level) ? hl.level : row.level
    const usedHand = !!hl && (BLOOM_LEVELS as readonly string[]).includes(hl.level)
    if (hl && level !== row.level) changed.levels += 1
    levelCounts[level ?? 'unknown'] += 1
    const cells: EffectiveCell[] = row.cells.map((c) => {
      const hm = overrides.matches[c.exercisePath]
      if (!hm) return { ...c, computedMatched: c.matched, source: 'computed' }
      if (hm.matched !== c.matched) changed.matches += 1
      return {
        ...c,
        matched: hm.matched,
        computedMatched: c.matched,
        source: 'hand',
        ...(hm.note ? { note: hm.note } : {}),
      }
    })
    const matchedCount = cells.filter((c) => c.matched).length
    const reachingCount = level
      ? cells.filter((c) => c.matched && formatCanReach(typeOf.get(c.exercisePath) ?? 'mcq', level))
          .length
      : matchedCount
    return {
      ...row,
      cells,
      matchedCount,
      reachingCount,
      level,
      computedLevel: row.level,
      levelSource: usedHand ? 'hand' : 'computed',
      ...(hl?.note ? { levelNote: hl.note } : {}),
    }
  })

  const outcomes: EffectiveOutcome[] = matrix.outcomes.map((o) => {
    const ho = overrides.outcomes[o.outcome]
    if (!ho)
      return {
        ...o,
        lessons: o.lessons.map((l) => ({ ...l, source: 'computed' as const })),
        computedCovered: o.covered,
        source: 'computed' as const,
      }
    const computedSlugs = o.lessons.map((l) => l.slug)
    const same =
      ho.lessons.length === computedSlugs.length &&
      ho.lessons.every((s) => computedSlugs.includes(s))
    if (!same) changed.outcomes += 1
    const scoreOf = new Map(o.lessons.map((l) => [l.slug, l]))
    return {
      ...o,
      lessons: ho.lessons.map((slug) => ({
        slug,
        score: scoreOf.get(slug)?.score ?? null,
        shared: scoreOf.get(slug)?.shared ?? [],
        source: 'hand' as const,
      })),
      covered: ho.lessons.length > 0,
      computedCovered: o.covered,
      source: 'hand' as const,
      ...(ho.note ? { note: ho.note } : {}),
    }
  })
  return { rows, outcomes, levelCounts, changed }
}

/**
 * One call for the screen: compute, validate, apply. Returns the effective matrix and the issues.
 */
export function effectiveAlignment(
  course: LhcfCourse,
  overrides: HandOverrides,
): { matrix: EffectiveMatrix; computed: AlignmentMatrix; report: HandReport } {
  const index = indexCourse(course)
  const computed = alignCourse(course, index)
  const report = validateHandOverrides(course, overrides, computed, index)
  return { matrix: applyHandOverrides(course, computed, report.usable, index), computed, report }
}

/** What an author may pick as a hand level, lowest first, for the select control. */
export function handLevelChoices(): { level: BloomLevel; rank: number }[] {
  return BLOOM_LEVELS.map((level) => ({ level, rank: bloomRank(level) }))
}

/** The level a verb reads as, for the "computed" half of the control. `null` when the verb is unknown. */
export function computedLevelOf(objective: string): BloomLevel | null {
  return readObjective(objective).level
}
