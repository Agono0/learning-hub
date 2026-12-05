/**
 * Course to course prerequisites (spec LMS-208, LMS-209). Pure logic: no I/O, no clock.
 * A prerequisite is a required course id plus a condition, `completed` or `passed`.
 * Cycle checks, learner state per prerequisite, the pre-save impact count and the
 * delete guard live here so the editor and the enrolment gate read one source.
 */

import { deckLanguageLine } from './content-language'

export const PREREQUISITE_CONDITIONS = ['completed', 'passed'] as const
export type PrerequisiteCondition = (typeof PREREQUISITE_CONDITIONS)[number]

export interface CoursePrerequisite {
  courseId: string
  requiresCourseId: string
  condition: PrerequisiteCondition
}

export type PrerequisiteError =
  | { code: 'bad_condition'; condition: string }
  | { code: 'self'; courseId: string }
  | { code: 'cycle'; path: string[] }
  | { code: 'duplicate'; courseId: string; requiresCourseId: string }

export function isPrerequisiteCondition(value: string): value is PrerequisiteCondition {
  return (PREREQUISITE_CONDITIONS as readonly string[]).includes(value)
}

/** Finds a path from `from` to `to` following required-course edges, or null. */
function findPath(edges: CoursePrerequisite[], from: string, to: string): string[] | null {
  const next = new Map<string, string[]>()
  for (const e of edges) {
    const list = next.get(e.courseId) ?? []
    list.push(e.requiresCourseId)
    next.set(e.courseId, list)
  }
  const seen = new Set<string>()
  const walk = (node: string, trail: string[]): string[] | null => {
    if (node === to) return [...trail, node]
    if (seen.has(node)) return null
    seen.add(node)
    for (const n of next.get(node) ?? []) {
      const hit = walk(n, [...trail, node])
      if (hit) return hit
    }
    return null
  }
  return walk(from, [])
}

/**
 * Validates adding one prerequisite to an existing set. A cycle error carries the path so the
 * editor can show it: adding A requires B when B already reaches A gives [A, B, ..., A].
 */
export function validateNewPrerequisite(
  existing: CoursePrerequisite[],
  candidate: { courseId: string; requiresCourseId: string; condition: string },
): PrerequisiteError | null {
  if (!isPrerequisiteCondition(candidate.condition)) {
    return { code: 'bad_condition', condition: candidate.condition }
  }
  if (candidate.courseId === candidate.requiresCourseId) {
    return { code: 'self', courseId: candidate.courseId }
  }
  if (
    existing.some(
      (e) => e.courseId === candidate.courseId && e.requiresCourseId === candidate.requiresCourseId,
    )
  ) {
    return {
      code: 'duplicate',
      courseId: candidate.courseId,
      requiresCourseId: candidate.requiresCourseId,
    }
  }
  const back = findPath(existing, candidate.requiresCourseId, candidate.courseId)
  if (back) return { code: 'cycle', path: [candidate.courseId, ...back] }
  return null
}

/** One learner's stored record for a course. Read from completion records, not a cached flag. */
export interface LearnerCourseRecord {
  completed: boolean
  passed: boolean
  /** True when a retirement skip record (LMS-178) covers this course for the learner. */
  skipped?: boolean
}

export type PrerequisiteState = 'met' | 'missing' | 'skipped_retired' | 'unavailable'

export interface PrerequisiteStatus {
  requiresCourseId: string
  condition: PrerequisiteCondition
  state: PrerequisiteState
}

export interface CourseFacts {
  retired: boolean
  /** False when the learner cannot enrol in the required course. */
  enrollable: boolean
}

/** Learner state per prerequisite of one course, so the page can say what is missing. */
export function prerequisiteStatuses(
  courseId: string,
  prerequisites: CoursePrerequisite[],
  records: Record<string, LearnerCourseRecord | undefined>,
  facts: Record<string, CourseFacts | undefined>,
): PrerequisiteStatus[] {
  return prerequisites
    .filter((p) => p.courseId === courseId)
    .map((p) => {
      const rec = records[p.requiresCourseId]
      const fact = facts[p.requiresCourseId]
      const met = rec ? (p.condition === 'passed' ? rec.passed : rec.completed) : false
      let state: PrerequisiteState
      if (met) state = 'met'
      else if (fact?.retired && rec?.skipped) state = 'skipped_retired'
      else if (fact && !fact.retired && !fact.enrollable) state = 'unavailable'
      else state = 'missing'
      return { requiresCourseId: p.requiresCourseId, condition: p.condition, state }
    })
}

export type OpenDecision =
  | { open: true }
  | { open: false; missing: { requiresCourseId: string; condition: PrerequisiteCondition }[] }

/** A course opens when every prerequisite is met or covered by a retirement skip. */
export function canOpenCourse(statuses: PrerequisiteStatus[]): OpenDecision {
  const missing = statuses
    .filter((s) => s.state !== 'met' && s.state !== 'skipped_retired')
    .map((s) => ({ requiresCourseId: s.requiresCourseId, condition: s.condition }))
  return missing.length === 0 ? { open: true } : { open: false, missing }
}

/** Refusal text that names each missing course, never a generic lock. */
export function refusalMessage(
  missing: { requiresCourseId: string; condition: PrerequisiteCondition }[],
  titleOf: (courseId: string) => string,
): string {
  return missing
    .map((m) =>
      m.condition === 'passed'
        ? `Pass "${titleOf(m.requiresCourseId)}" first.`
        : `Complete "${titleOf(m.requiresCourseId)}" first.`,
    )
    .join(' ')
}

export interface EnrolledLearner {
  userId: string
  record: LearnerCourseRecord | undefined
}

export interface ConditionChangeImpact {
  /** Learners who met the old condition and fail the new one. They keep access as exceptions. */
  keepAsException: string[]
  /** Learners who already failed the old condition. They are not affected. */
  alreadyBlocked: string[]
  /** Learners who would lose access, which is 0 by rule when exceptions are recorded. */
  willLose: number
}

function meets(c: PrerequisiteCondition, r: LearnerCourseRecord | undefined): boolean {
  if (!r) return false
  return c === 'passed' ? r.passed : r.completed
}

/**
 * Pre-save count for raising or lowering a condition (LMS-209). Learners who met the old
 * condition and fail the new one keep access through a recorded exception.
 */
export function conditionChangeImpact(
  from: PrerequisiteCondition,
  to: PrerequisiteCondition,
  learners: EnrolledLearner[],
): ConditionChangeImpact {
  const keepAsException: string[] = []
  const alreadyBlocked: string[] = []
  for (const l of learners) {
    const before = meets(from, l.record)
    const after = meets(to, l.record)
    if (before && !after) keepAsException.push(l.userId)
    else if (!before && !after) alreadyBlocked.push(l.userId)
  }
  return { keepAsException, alreadyBlocked, willLose: 0 }
}

/** Courses that require `courseId`, for the delete guard. */
export function dependentCourses(courseId: string, prerequisites: CoursePrerequisite[]): string[] {
  return [
    ...new Set(prerequisites.filter((p) => p.requiresCourseId === courseId).map((p) => p.courseId)),
  ].sort()
}

export type DeleteDecision = { allowed: true } | { allowed: false; dependents: string[] }

export function canDeleteCourse(
  courseId: string,
  prerequisites: CoursePrerequisite[],
): DeleteDecision {
  const dependents = dependentCourses(courseId, prerequisites)
  return dependents.length === 0 ? { allowed: true } : { allowed: false, dependents }
}

// ── LMS-211: a deck that two courses use ─────────────────────────────────────
// A course links a deck by `courses.deckId` and two courses can point at the same deck. The
// reach list says who an edit reaches before it is saved, a copy stays the default when a
// course is created from another (LMS-177), and a removed card is archived so learners who
// studied it keep their review history (PLN-101).

export interface DeckCourseUse {
  courseId: string
  title: string
  /** The course's language, when it names one. */
  language: string | null
  /** Learners enrolled on that course. */
  learnerCount: number
}

export interface DeckReach {
  deckId: number
  /** The courses that use the deck, by title so the list reads the same in both directions. */
  courses: DeckCourseUse[]
  shared: boolean
  totalLearners: number
  /** LMS-187's language statement, as a message key the panel translates. */
  languageKey: string
}

/**
 * The reach list shown on the deck editor before saving (rule 3), plus the language line a
 * deck shared across languages carries (rule 5, LMS-187).
 */
export function deckReach(deckId: number, uses: DeckCourseUse[]): DeckReach {
  const courses = [...uses].sort((a, b) => a.title.localeCompare(b.title))
  return {
    deckId,
    courses,
    shared: uses.length > 1,
    totalLearners: uses.reduce((n, u) => n + Math.max(0, u.learnerCount), 0),
    languageKey: deckLanguageLine(uses.map((u) => u.language)),
  }
}

export interface CardRemoval {
  /** Rule 4: the card is archived, never deleted, so review history survives. */
  archived: true
  deleted: false
  /** Learners who studied the card and keep their history for it (PLN-101). */
  keepsHistoryFor: string[]
}

export function cardRemovalOutcome(studiedBy: string[]): CardRemoval {
  return { archived: true, deleted: false, keepsHistoryFor: [...new Set(studiedBy)].sort() }
}

export type SharedDeckEdit =
  | { allowed: true; as: 'owner' | 'co-author' }
  | { allowed: false; code: 'needs_permission'; message: string }

/**
 * Rule 6: the deck belongs to the course owner who created it; a co-author edits it only with
 * the deck permission (LMS-067). The caller resolves both facts before asking.
 */
export function canEditSharedDeck(input: {
  actorId: string
  deckOwnerId: string
  holdsDeckPermission: boolean
}): SharedDeckEdit {
  if (input.actorId === input.deckOwnerId) return { allowed: true, as: 'owner' }
  if (input.holdsDeckPermission) return { allowed: true, as: 'co-author' }
  return {
    allowed: false,
    code: 'needs_permission',
    message: 'This deck belongs to another author. Ask them for permission to edit it.',
  }
}

// ── LMS-212: a track that orders courses with dependencies ───────────────────
// A track's order is `courses.order` inside `courses.trackId`. When the order contradicts a
// prerequisite the track says so instead of hiding a course, and the learner sees the
// prerequisite first. Progress comes from stored records (LMS-041), never from the order.

export interface TrackMember {
  courseId: string
  title: string
  /** The course's `order` in the track. */
  position: number
}

export interface TrackOrderMismatch {
  courseId: string
  courseTitle: string
  requiresCourseId: string
  requiresTitle: string
  message: string
}

/**
 * Rule 2: every prerequisite that sits later in the track than the course that needs it, in
 * the track's own order, so the page can state each mismatch by name.
 */
export function trackOrderMismatches(
  members: TrackMember[],
  prerequisites: CoursePrerequisite[],
): TrackOrderMismatch[] {
  const byId = new Map(members.map((m) => [m.courseId, m]))
  const found: TrackOrderMismatch[] = []
  for (const p of prerequisites) {
    const course = byId.get(p.courseId)
    const requires = byId.get(p.requiresCourseId)
    if (!course || !requires) continue
    if (requires.position <= course.position) continue
    found.push({
      courseId: course.courseId,
      courseTitle: course.title,
      requiresCourseId: requires.courseId,
      requiresTitle: requires.title,
      message: `"${course.title}" comes before "${requires.title}", which it requires. Learners see "${requires.title}" first.`,
    })
  }
  return found.sort(
    (a, b) =>
      a.courseTitle.localeCompare(b.courseTitle) || a.requiresTitle.localeCompare(b.requiresTitle),
  )
}

/**
 * The order a learner walks: prerequisites inside the track come before the courses that need
 * them, and the track's own order decides everything else. A cycle falls back to the track's
 * order for the courses left over, so no course is ever dropped from the list.
 */
export function learnerTrackOrder(
  members: TrackMember[],
  prerequisites: CoursePrerequisite[],
): TrackMember[] {
  const inTrack = new Set(members.map((m) => m.courseId))
  const needs = new Map<string, Set<string>>()
  for (const m of members) needs.set(m.courseId, new Set())
  for (const p of prerequisites) {
    if (!inTrack.has(p.courseId) || !inTrack.has(p.requiresCourseId)) continue
    needs.get(p.courseId)!.add(p.requiresCourseId)
  }
  const ordered: TrackMember[] = []
  const done = new Set<string>()
  const remaining = [...members].sort((a, b) => a.position - b.position)
  let progressed = true
  while (remaining.length > 0 && progressed) {
    progressed = false
    for (let i = 0; i < remaining.length; i++) {
      const m = remaining[i]!
      const blocked = [...(needs.get(m.courseId) ?? [])].some((id) => !done.has(id))
      if (blocked) continue
      ordered.push(m)
      done.add(m.courseId)
      remaining.splice(i, 1)
      progressed = true
      break
    }
  }
  return [...ordered, ...remaining]
}

export type TrackMembershipError = {
  code: 'duplicate'
  courseId: string
  title: string
  message: string
}

/**
 * Rule 4: a track cannot hold the same course twice, and the refusal names it.
 */
export function validateTrackMembership(
  members: { courseId: string; title: string }[],
): TrackMembershipError | null {
  const seen = new Set<string>()
  for (const m of members) {
    if (seen.has(m.courseId)) {
      return {
        code: 'duplicate',
        courseId: m.courseId,
        title: m.title,
        message: `"${m.title}" is already in this track.`,
      }
    }
    seen.add(m.courseId)
  }
  return null
}

export interface PrerequisiteLists {
  /** The track's own prerequisites, which gate the track itself. */
  track: CoursePrerequisite[]
  /** Prerequisites between the track's courses. */
  courses: CoursePrerequisite[]
}

/**
 * Rule 5: a track's own prerequisites are stated separately from its courses' prerequisites.
 * A prerequisite whose `courseId` is the track id belongs to the track; the two lists are
 * returned apart and never merged for display.
 */
export function separatePrerequisiteLists(
  trackId: string,
  prerequisites: CoursePrerequisite[],
): PrerequisiteLists {
  return {
    track: prerequisites.filter((p) => p.courseId === trackId),
    courses: prerequisites.filter((p) => p.courseId !== trackId),
  }
}

// ── LMS-213: importing a course whose dependencies are missing ───────────────
// An imported course that names a prerequisite course or a question bank the app does not have
// still imports: the dependency is listed as unresolved by kind and name, the course stays a
// draft, publishing is refused with the missing dependency named, and a bank or deck reference
// becomes a copy instead of a broken link. The import never creates a placeholder course.

export type ImportDependencyKind = 'course' | 'bank'

export interface ImportDependencyRef {
  kind: ImportDependencyKind
  /** The slug for a course, the bank's name for a bank. */
  name: string
}

export interface UnresolvedDependency {
  kind: ImportDependencyKind
  name: string
  /** One line the import report shows, naming the kind and the thing. */
  message: string
}

/** Every dependency an imported document names, in report order: courses first, then banks. */
export function importDependencyRefs(course: {
  requiresCourses?: string[]
  questionBankRef?: string
}): ImportDependencyRef[] {
  const refs: ImportDependencyRef[] = []
  for (const slug of course.requiresCourses ?? []) refs.push({ kind: 'course', name: slug })
  if (course.questionBankRef) refs.push({ kind: 'bank', name: course.questionBankRef })
  return refs
}

/**
 * The dependencies the app cannot satisfy, each by kind and name (rule 1). `known` holds the
 * slugs and bank names the app has; anything absent from it is unresolved.
 */
export function unresolvedDependencies(
  refs: ImportDependencyRef[],
  known: { courses: string[]; banks: string[] },
): UnresolvedDependency[] {
  const courses = new Set(known.courses)
  const banks = new Set(known.banks)
  const out: UnresolvedDependency[] = []
  for (const ref of refs) {
    const have = ref.kind === 'course' ? courses.has(ref.name) : banks.has(ref.name)
    if (have) continue
    out.push({
      kind: ref.kind,
      name: ref.name,
      message:
        ref.kind === 'course'
          ? `This course needs "${ref.name}", which this app does not have.`
          : `The question bank "${ref.name}" is not in this app; the document's exercises were copied instead.`,
    })
  }
  return out
}

export interface ImportDraftState {
  /** Rule 2: a course with an unresolved prerequisite imports as a draft. */
  draft: boolean
  /** The refusal a publish attempt gets, naming the missing prerequisite, or null when clear. */
  publishRefusal: string | null
}

/**
 * Rule 2: the course stays a draft while a prerequisite is unresolved, and publishing is refused
 * with the missing dependency named. A missing bank never blocks publishing: its exercises were
 * copied, so the course is usable (rule 3).
 */
export function importDraftState(unresolved: UnresolvedDependency[]): ImportDraftState {
  const missingCourses = unresolved.filter((u) => u.kind === 'course')
  if (missingCourses.length === 0) return { draft: false, publishRefusal: null }
  const names = missingCourses.map((u) => `"${u.name}"`).join(', ')
  return {
    draft: true,
    publishRefusal: `This course cannot be published until it is linked to ${names}.`,
  }
}

/**
 * Rules 3 and 4: an unresolved reference is copied rather than left dangling. A bank copies the
 * document's exercises; a deck creates a new deck from the document's cards (LMS-177).
 */
export function unresolvedReferenceCopy(kind: 'bank' | 'deck'): 'copy_items' | 'new_deck' {
  return kind === 'bank' ? 'copy_items' : 'new_deck'
}

/** Rule 6: the import never invents a course to satisfy a prerequisite, and says so. */
export const IMPORT_NEVER_CREATES_PLACEHOLDER = {
  createsPlaceholderCourse: false,
  statementKey: 'l9.deps.import.noPlaceholder',
} as const

/**
 * The whole LMS-213 report for one imported document, given the course slugs the app already
 * has. The import path calls this once and shows the result; nothing here touches the database.
 */
export function importDependencyReport(
  course: { requiresCourses?: string[]; questionBankRef?: string },
  known: { courses: string[]; banks: string[] },
): { unresolved: UnresolvedDependency[]; draft: boolean; publishRefusal: string | null } {
  const unresolved = unresolvedDependencies(importDependencyRefs(course), known)
  const state = importDraftState(unresolved)
  return { unresolved, draft: state.draft, publishRefusal: state.publishRefusal }
}
