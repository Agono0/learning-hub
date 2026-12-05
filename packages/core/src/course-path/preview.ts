/**
 * The course preview before enrolling (spec 20 LMS-141): what the course contains, restated from the
 * course's own records, readable with no account and storing nothing. Pure rules, no I/O.
 *
 * The preview carries no enrolment count, no learner names and no reviews, and the type has no field
 * for any of them. Lesson bodies appear only where the course marks a lesson as a preview; the rest are
 * titles, which is also the copyright-safe default.
 */
export interface PreviewLesson {
  title: string
  /** The body, only when the course marks this lesson as a preview. */
  body: string | null
  isPreview: boolean
}

export interface PreviewUnit {
  title: string
  lessonCount: number
  lessons: PreviewLesson[]
}

export interface CoursePreview {
  slug: string
  title: string
  subtitle: string | null
  description: string | null
  level: string | null
  language: string | null
  estHours: number | null
  units: PreviewUnit[]
  /** The completion rule restated from the course, or null with `completionRuleStated: false`. */
  completionRule: string | null
  completionRuleStated: boolean
  certificateIssued: boolean
  certificateRule: string | null
  /** The course's own last update time, as it stores it. */
  updatedAt: string
}

export interface PreviewInput {
  slug: string
  title: string
  subtitle?: string | null
  description?: string | null
  level?: string | null
  language?: string | null
  estHours?: number | null
  updatedAt: string
  units: {
    title: string
    lessons: { title: string; body?: string | null; isPreview?: boolean }[]
  }[]
  completionRule?: string | null
  certificateIssued?: boolean
  certificateRule?: string | null
  /** The validation error the owner sees when the course's spec does not pass. */
  specError?: string | null
}

export type PreviewResult =
  | { ok: true; preview: CoursePreview }
  | { ok: false; error: { code: 'invalid_spec'; detail: string } }

/**
 * Builds the preview. A course whose spec fails validation produces no preview at all: the catalogue
 * hides it and the owner is shown the validation error instead (rule 5).
 */
export function buildCoursePreview(input: PreviewInput): PreviewResult {
  if (input.specError) {
    return { ok: false, error: { code: 'invalid_spec', detail: input.specError } }
  }
  return {
    ok: true,
    preview: {
      slug: input.slug,
      title: input.title,
      subtitle: input.subtitle ?? null,
      description: input.description ?? null,
      level: input.level ?? null,
      language: input.language ?? null,
      estHours: input.estHours ?? null,
      units: input.units.map((unit) => ({
        title: unit.title,
        lessonCount: unit.lessons.length,
        lessons: unit.lessons.map((lesson) => ({
          title: lesson.title,
          body: lesson.isPreview ? (lesson.body ?? '') : null,
          isPreview: lesson.isPreview === true,
        })),
      })),
      completionRule: input.completionRule ?? null,
      completionRuleStated: !!input.completionRule,
      certificateIssued: input.certificateIssued === true,
      certificateRule: input.certificateRule ?? null,
      updatedAt: input.updatedAt,
    },
  }
}
