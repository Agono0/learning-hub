/**
 * Copying a course to run it again (spec LMS-177, and the slug rule in LMS-179). A copy brings the
 * structure as it stood and never brings learner records. It gets its own deck, starts as a draft
 * with no learners, and records which course it came from.
 */
export const COPY_BRINGS = [
  'units',
  'lessons',
  'objectives',
  'exerciseCards',
  'markSchemes',
  'certificateTemplate',
] as const

export const COPY_LEAVES = [
  'learnerProgress',
  'submissions',
  'marks',
  'examAttempts',
  'certificates',
  'announcements',
] as const

export interface CopySource {
  courseId: string
  title: string
  slug: string | null
  deckId: number | null
  retired: boolean
  lessonCount: number
  cardCount: number
  learnerCount: number
  submissionCount: number
  copyCount: number
}

export interface CopyPlan {
  sourceId: string
  title: string
  slug: string
  state: 'draft'
  learnerCount: 0
  deck: 'new'
  copiedFromId: string
  brings: readonly string[]
  leaves: readonly string[]
  /** The one line the copy screen shows about learner records. */
  line: string
}

/** The copy screen states, in one line, that learner records never come across. */
export function copyLine(): string {
  return 'Structure and cards come across as they stood. Learner progress, submissions, marks, attempts and certificates never do.'
}

/**
 * A slug is unique across all courses, so a copy gets its own from its title plus a stated suffix
 * (-2, -3, and so on) rather than the source's, and the teacher can edit it before publishing.
 */
export function copySlug(sourceSlug: string | null, existing: string[], fallback: string): string {
  const base = (sourceSlug ?? fallback)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  const stem = base.length > 0 ? base : 'course'
  let index = 2
  while (existing.includes(`${stem}-${index}`)) index += 1
  return `${stem}-${index}`
}

/** Copying a retired course is allowed and produces an active draft, which is how a course runs again. */
export function planCopy(source: CopySource, existingSlugs: string[]): CopyPlan {
  return {
    sourceId: source.courseId,
    title: `${source.title} (copy)`,
    slug: copySlug(source.slug, existingSlugs, source.title),
    state: 'draft',
    learnerCount: 0,
    deck: 'new',
    copiedFromId: source.courseId,
    brings: COPY_BRINGS,
    leaves: COPY_LEAVES,
    line: copyLine(),
  }
}

/** What the copy carries over, as counts, so the screen can show it before anything is created. */
export function copyManifest(source: CopySource): {
  lessons: number
  cards: number
  learners: number
  submissions: number
} {
  return {
    lessons: source.lessonCount,
    cards: source.cardCount,
    learners: 0,
    submissions: 0,
  }
}

/** The source course shows how many copies exist, so a repeated run is visible on the original. */
export function copiesOfSource(source: CopySource): number {
  return source.copyCount
}
