/**
 * A course's slug (spec 20 LMS-164): the stable address, set once when the course is first published
 * and read-only afterwards. Pure rules, no I/O.
 *
 * A change is refused while the course is published or has learners, and the refusal names why. A draft
 * with no learners may change it, and the old slug then returns not-found with no redirect in this
 * release - which is stated here so nobody adds a redirect and calls it the same rule.
 */
export const SLUG_MAX_LENGTH = 60

/** Paths a course slug may not take, because the app already answers on them. */
export const RESERVED_SLUGS = [
  'api',
  'app',
  'admin',
  'auth',
  'courses',
  'course',
  'learn',
  'lesson',
  'library',
  'login',
  'logout',
  'marketplace',
  'settings',
  'share',
  'signup',
  'verify',
] as const

export type SlugError =
  | { code: 'empty' }
  | { code: 'too_long'; max: number }
  | { code: 'bad_characters' }
  | { code: 'reserved'; slug: string }
  | { code: 'duplicate'; existingCourseId: number }
  | { code: 'published_read_only' }
  | { code: 'has_learners'; learners: number }

/** Lowercase, hyphenated, no leading or trailing hyphen, and within the stated length. */
export function validateSlug(
  raw: string,
): { ok: true; slug: string } | { ok: false; error: SlugError } {
  const slug = raw.trim().toLowerCase()
  if (slug === '') return { ok: false, error: { code: 'empty' } }
  if (slug.length > SLUG_MAX_LENGTH)
    return { ok: false, error: { code: 'too_long', max: SLUG_MAX_LENGTH } }
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))
    return { ok: false, error: { code: 'bad_characters' } }
  if ((RESERVED_SLUGS as readonly string[]).includes(slug))
    return { ok: false, error: { code: 'reserved', slug } }
  return { ok: true, slug }
}

/** A slug from a title: the same rule, applied to what a title gives you. */
export function slugFromTitle(title: string): string {
  return title
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\u0600-\u06ff]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, SLUG_MAX_LENGTH)
    .replace(/-+$/g, '')
}

export interface SlugChangeInput {
  nextSlug: string
  /** The course as it stands now. */
  course: { id: number; slug: string; published: boolean; learners: number }
  /** Slugs already taken, with the course that holds each. */
  taken: { slug: string; courseId: number }[]
}

export type SlugChangeResult =
  { ok: true; slug: string; changed: boolean } | { ok: false; error: SlugError }

/**
 * Whether a course may take a new slug, and why not. A published course's slug is read-only; a course
 * with learners is refused even when it is not published, because those learners hold a link to it.
 */
export function canChangeSlug(input: SlugChangeInput): SlugChangeResult {
  const validated = validateSlug(input.nextSlug)
  if (!validated.ok) return validated
  const slug = validated.slug
  if (slug === input.course.slug) return { ok: true, slug, changed: false }

  const holder = input.taken.find(
    (entry) => entry.slug === slug && entry.courseId !== input.course.id,
  )
  if (holder) return { ok: false, error: { code: 'duplicate', existingCourseId: holder.courseId } }
  if (input.course.published) return { ok: false, error: { code: 'published_read_only' } }
  if (input.course.learners > 0) {
    return { ok: false, error: { code: 'has_learners', learners: input.course.learners } }
  }
  return { ok: true, slug, changed: true }
}

/**
 * The import upsert key: re-importing a document with the same slug updates the same course rather
 * than creating a second one, which is what the schema's unique index already assumes.
 */
export function upsertTarget(
  documentSlug: string,
  courses: { id: number; slug: string }[],
): { action: 'create' } | { action: 'update'; courseId: number } {
  const existing = courses.find((course) => course.slug === documentSlug)
  return existing ? { action: 'update', courseId: existing.id } : { action: 'create' }
}
