/** The catalogue: stored-field filters, a stated order, and an empty result that names the filter (LMS-140). */
import { describe, expect, it } from 'vitest'
import {
  CATALOGUE_ORDER,
  COURSE_LEVELS,
  HOURS_BANDS,
  bandOf,
  catalogueQuery,
  filterCatalogue,
  languagesIn,
  parseCatalogueQuery,
  type CatalogueCourse,
} from '@learning-hub/core/course-path'

const courses: CatalogueCourse[] = [
  {
    id: 1,
    slug: 'basics',
    title: 'Bridge basics',
    level: 'beginner',
    language: 'en',
    estHours: 3,
    trackOrder: 1,
    order: 1,
  },
  {
    id: 2,
    slug: 'defence',
    title: 'Defence',
    level: 'intermediate',
    language: 'ar',
    estHours: 12,
    trackOrder: 1,
    order: 2,
  },
  {
    id: 3,
    slug: 'squeezes',
    title: 'Squeezes',
    level: 'advanced',
    language: null,
    estHours: null,
    trackOrder: 2,
    order: 1,
  },
  {
    id: 4,
    slug: 'long',
    title: 'A long course',
    level: 'beginner',
    language: 'en',
    estHours: 40,
    trackOrder: 2,
    order: 2,
  },
]

describe('the filters are stored fields', () => {
  it('filters by level', () => {
    const result = filterCatalogue(courses, { level: 'beginner' })
    expect(result.rows.map((row) => row.slug)).toEqual(['basics', 'long'])
  })

  it('filters by language, and leaves out a course that states none', () => {
    const result = filterCatalogue(courses, { language: 'en' })
    expect(result.rows.map((row) => row.slug)).toEqual(['basics', 'long'])
    expect(result.rows.every((row) => !row.languageNotStated)).toBe(true)
  })

  it('filters by an hours band derived from estHours', () => {
    // A course with no estimate appears in every band, so it is here too (rule 4).
    expect(filterCatalogue(courses, { hours: 'under5' }).rows.map((r) => r.slug)).toEqual([
      'basics',
      'squeezes',
    ])
    expect(filterCatalogue(courses, { hours: 'under20' }).rows.map((r) => r.slug)).toEqual([
      'defence',
      'squeezes',
    ])
    // Course order first: track 2 holds both, and its own order puts squeezes before long.
    expect(filterCatalogue(courses, { hours: 'over20' }).rows.map((r) => r.slug)).toEqual([
      'squeezes',
      'long',
    ])
  })

  it('puts a course with no estimate in every band and labels it', () => {
    for (const band of HOURS_BANDS) {
      const rows = filterCatalogue(courses, { hours: band.id }).rows
      expect(rows.some((row) => row.slug === 'squeezes')).toBe(true)
    }
    const noEstimate = filterCatalogue(courses, { hours: 'under5' }).rows.find(
      (r) => r.slug === 'squeezes',
    )
    expect(noEstimate?.noEstimate).toBe(true)
  })

  it('shows a course with no language as not stated when no language filter is applied', () => {
    const rows = filterCatalogue(courses, { level: 'advanced' }).rows
    expect(rows[0]?.languageNotStated).toBe(true)
  })

  it('only knows the three levels the schema stores', () => {
    expect(COURSE_LEVELS).toEqual(['beginner', 'intermediate', 'advanced'])
    expect(bandOf(5)).toEqual(['under20'])
    expect(bandOf(20)).toEqual(['over20'])
  })
})

describe('the order', () => {
  it('is course order, and it says so', () => {
    const result = filterCatalogue(courses)
    expect(result.order).toBe(CATALOGUE_ORDER)
    expect(result.rows.map((row) => row.id)).toEqual([1, 2, 3, 4])
  })

  it('has no popularity, rating or enrolment sort to choose from', () => {
    const result = filterCatalogue(courses) as unknown as Record<string, unknown>
    expect(Object.keys(result)).not.toContain('sort')
    expect(JSON.stringify(result)).not.toMatch(/popularity|rating|enrolments/)
  })
})

describe('an empty result', () => {
  it('names the single filter that removed the last result', () => {
    expect(filterCatalogue(courses, { level: 'advanced', language: 'en' }).emptyReason).toEqual({
      kind: 'combination',
    })
    expect(filterCatalogue(courses, { language: 'fr' }).emptyReason).toEqual({
      kind: 'language',
      language: 'fr',
    })
    // One filter brings rows back, so it is named; where two would, the answer is the combination.
    expect(filterCatalogue(courses, { hours: 'over20', language: 'zz' }).emptyReason).toEqual({
      kind: 'language',
      language: 'zz',
    })
    expect(
      filterCatalogue(courses, { hours: 'over20', level: 'intermediate' }).emptyReason,
    ).toEqual({ kind: 'combination' })
  })

  it('says nothing about a reason when there are rows', () => {
    expect(filterCatalogue(courses, { level: 'beginner' }).emptyReason).toBeNull()
  })
})

describe('the URL', () => {
  it('round-trips the filters and carries no learner id', () => {
    const filters = { level: 'beginner' as const, language: 'en', hours: 'under5' as const }
    const query = catalogueQuery(filters)
    expect(query).toBe('level=beginner&language=en&hours=under5')
    expect(query).not.toMatch(/learner|user|account/i)
    expect(parseCatalogueQuery(`?${query}`)).toEqual(filters)
  })

  it('ignores a level or band that is not a stored value', () => {
    expect(parseCatalogueQuery('?level=expert&hours=forever&language=ar')).toEqual({
      language: 'ar',
    })
  })

  it('lists the languages the catalogue actually offers', () => {
    expect(languagesIn(courses)).toEqual(['ar', 'en'])
  })
})
