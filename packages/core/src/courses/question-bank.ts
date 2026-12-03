/**
 * Question banks shared between courses (spec 20.21, LMS-210). Pure logic: no I/O, no clock.
 *
 * A bank holds items under stable keys and moves a version forward on every edit. A course pins one
 * version and reads that frozen snapshot, so an edit reaches a pinned course only when its author
 * accepts the new version. Two rules need care and live here so the editor, the API and the exam
 * route agree:
 *  - an edit that would change a mark already awarded is refused for the attempts already taken
 *    (rule 3), and the pre-save reach list says which courses and how many live attempts it touches
 *    (rule 2);
 *  - an item cannot be removed while any pinned snapshot still holds it (rule 5).
 */

/** One item of a bank, in bank order. */
export interface BankItem {
  key: string
  exercise: Record<string, unknown>
  position: number
}

/** A course that reads this bank, with how many attempts it has already graded from it. */
export interface CoursePin {
  courseId: string
  courseTitle: string
  pinnedVersion: number
  /** Attempts taken against the pinned version: these marks are already awarded. */
  attempts: number
}

export type ReachState = 'current' | 'behind'

/** One line of the pre-save reach list (rule 2). */
export interface ReachLine {
  courseId: string
  courseTitle: string
  pinnedVersion: number
  state: ReachState
  attempts: number
}

/**
 * Fields that only say how an item reads. Everything else decides a mark: the options, the answer,
 * the accepted variants, a tolerance. Changing an option's wording changes what the right answer
 * means, so it counts as a mark change and not as wording.
 */
const WORDING_FIELDS = ['prompt', 'explanation', 'hint', 'why', 'skill', 'difficulty', 'id']

function stableJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(',')}]`
  if (value && typeof value === 'object') {
    const rec = value as Record<string, unknown>
    const keys = Object.keys(rec).sort()
    return `{${keys.map((k) => `${JSON.stringify(k)}:${stableJson(rec[k])}`).join(',')}}`
  }
  return JSON.stringify(value ?? null)
}

/** The part of an item that grading reads. */
export function markFields(exercise: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const key of Object.keys(exercise).sort()) {
    if (WORDING_FIELDS.includes(key)) continue
    out[key] = exercise[key]
  }
  return out
}

/** True when the edit changes anything a grader reads, so an awarded mark could move. */
export function changesMarks(
  before: Record<string, unknown>,
  after: Record<string, unknown>,
): boolean {
  return stableJson(markFields(before)) !== stableJson(markFields(after))
}

/** A version moves forward by one; it never repeats and never goes back. */
export function nextVersion(version: number): number {
  return Math.max(1, Math.trunc(version)) + 1
}

export function pinState(pinnedVersion: number, bankVersion: number): ReachState {
  return pinnedVersion >= bankVersion ? 'current' : 'behind'
}

/** Courses reading this bank, newest pin first, with the state each is in. */
export function reachList(pins: CoursePin[], bankVersion: number): ReachLine[] {
  return pins
    .map((p) => ({
      courseId: p.courseId,
      courseTitle: p.courseTitle,
      pinnedVersion: p.pinnedVersion,
      state: pinState(p.pinnedVersion, bankVersion),
      attempts: p.attempts,
    }))
    .sort((a, b) => a.courseTitle.localeCompare(b.courseTitle))
}

/** Live attempts across every course reading the bank: the number the editor states first. */
export function liveAttempts(lines: ReachLine[]): number {
  return lines.reduce((n, l) => n + l.attempts, 0)
}

export type ItemEditRefusal = {
  code: 'marks_awarded'
  /** The courses whose awarded marks the edit would rewrite. */
  courses: { courseId: string; courseTitle: string; attempts: number }[]
}

export interface ItemEditDecision {
  /** Null when the edit may be saved. */
  refusal: ItemEditRefusal | null
  /** Always the list shown before saving, whether or not the edit is refused. */
  reach: ReachLine[]
  changesMarks: boolean
}

/**
 * Decides whether an item edit may be saved. A wording-only edit always may: it cannot move a mark.
 * An edit that touches the answer is refused while any course has already graded attempts from the
 * version it pinned, because those marks are awarded (rule 3); a course with no attempts yet simply
 * sees the change at its next pin.
 */
export function itemEditDecision(input: {
  before: Record<string, unknown>
  after: Record<string, unknown>
  pins: CoursePin[]
  bankVersion: number
}): ItemEditDecision {
  const reach = reachList(input.pins, input.bankVersion)
  const touched = changesMarks(input.before, input.after)
  if (!touched) return { refusal: null, reach, changesMarks: false }
  const awarded = reach.filter((l) => l.attempts > 0)
  if (awarded.length === 0) return { refusal: null, reach, changesMarks: true }
  return {
    refusal: {
      code: 'marks_awarded',
      courses: awarded.map((l) => ({
        courseId: l.courseId,
        courseTitle: l.courseTitle,
        attempts: l.attempts,
      })),
    },
    reach,
    changesMarks: true,
  }
}

export type ItemRemovalRefusal = {
  code: 'referenced'
  courses: { courseId: string; courseTitle: string }[]
}

/**
 * Removal is refused while any pinned snapshot still holds the item (rule 5). The refusal lists the
 * courses, so the author can unpin or replace the item first. A removed item is archived, never
 * deleted, so learners who studied it keep their history.
 */
export function itemRemovalDecision(
  pins: { courseId: string; courseTitle: string; snapshot: BankItem[] }[],
  key: string,
): { refusal: ItemRemovalRefusal | null } {
  const holding = pins.filter((p) => p.snapshot.some((i) => i.key === key))
  if (holding.length === 0) return { refusal: null }
  return {
    refusal: {
      code: 'referenced',
      courses: holding.map((p) => ({ courseId: p.courseId, courseTitle: p.courseTitle })),
    },
  }
}

/** The item as one pinned snapshot holds it, or null when that version never had it. */
export function itemAtVersion(snapshot: BankItem[], key: string): BankItem | null {
  return snapshot.find((i) => i.key === key) ?? null
}

/**
 * The next free key in a bank: "q-001", "q-002", … The highest numeric key wins, so a key freed by
 * an archived item is not handed out again: a pin may still hold the old item under that key.
 */
export function nextItemKey(existing: string[]): string {
  let max = 0
  for (const key of existing) {
    const hit = /^q-(\d+)$/.exec(key)
    if (hit) max = Math.max(max, Number(hit[1]))
  }
  return `q-${String(max + 1).padStart(3, '0')}`
}
