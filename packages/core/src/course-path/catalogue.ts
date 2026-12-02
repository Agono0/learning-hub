/**
 * The course catalogue (spec 20 LMS-140): filters that are stored fields, an order that is stated
 * rather than implied, and an empty result that names the filter which emptied it. Pure rules, no I/O.
 *
 * There is no popularity, rating, enrolment-count or completion-rate sort here, and none can be added
 * without changing this type: `CATALOGUE_ORDER` has one value. A learner's own progress never reorders
 * the catalogue for anyone else, so it is not an input to this file at all.
 */
export const COURSE_LEVELS = ['beginner', 'intermediate', 'advanced'] as const
export type CourseLevel = (typeof COURSE_LEVELS)[number]

/** The order the catalogue is always in: track order, then the course's own order. */
export const CATALOGUE_ORDER = 'course_order' as const

/** Estimated-hours bands, derived from `estHours`. A course with no estimate is in every band. */
export const HOURS_BANDS = [
  { id: 'under5', label: 'Under 5 hours', max: 5 },
  { id: 'under20', label: '5 to 20 hours', min: 5, max: 20 },
  { id: 'over20', label: 'Over 20 hours', min: 20 },
] as const
export type HoursBandId = (typeof HOURS_BANDS)[number]['id']

export interface CatalogueCourse {
  id: number
  slug: string
  title: string
  level: CourseLevel | null
  language: string | null
  estHours: number | null
  /** The track's order, then the course's order within it. */
  trackOrder: number
  order: number
}

export interface CatalogueFilters {
  level?: CourseLevel | null
  language?: string | null
  hours?: HoursBandId | null
}

export interface CatalogueRow extends CatalogueCourse {
  /** True when the course states no estimated hours, so the row can say so rather than guess. */
  noEstimate: boolean
  /** True when the course states no language, so the row says "language not stated". */
  languageNotStated: boolean
}

export type EmptyReason =
  | { kind: 'level'; level: CourseLevel }
  | { kind: 'language'; language: string }
  | { kind: 'hours'; hours: HoursBandId }
  | { kind: 'combination' }

export interface CatalogueResult {
  rows: CatalogueRow[]
  count: number
  order: typeof CATALOGUE_ORDER
  /** Set only when the result is empty, naming the filter that removed the last result. */
  emptyReason: EmptyReason | null
  /** The filters as they were applied, with the ones that were not set left out. */
  applied: CatalogueFilters
}

export function bandOf(hours: number | null): HoursBandId[] {
  if (hours === null || !Number.isFinite(hours)) return HOURS_BANDS.map((band) => band.id)
  return HOURS_BANDS.filter(
    (band) =>
      ('min' in band ? hours >= band.min : true) && ('max' in band ? hours < band.max : true),
  ).map((band) => band.id)
}

function matches(
  course: CatalogueCourse,
  filters: CatalogueFilters,
  skip?: keyof CatalogueFilters,
): boolean {
  if (filters.level && skip !== 'level' && course.level !== filters.level) return false
  if (filters.language && skip !== 'language') {
    // A course with no language is included only when no language filter is applied (rule 5).
    if (course.language !== filters.language) return false
  }
  if (filters.hours && skip !== 'hours' && !bandOf(course.estHours).includes(filters.hours))
    return false
  return true
}

/** Track order, then course order. Ties keep their input order, which is the database's. */
function ordered(courses: CatalogueCourse[]): CatalogueCourse[] {
  return [...courses].sort(
    (a, b) => a.trackOrder - b.trackOrder || a.order - b.order || a.id - b.id,
  )
}

/**
 * Applies the filters and states the order. When nothing matches, it removes one filter at a time to
 * find the one that emptied the grid, so the screen can say "no advanced courses in Arabic" instead of
 * showing an empty page.
 */
export function filterCatalogue(
  courses: CatalogueCourse[],
  filters: CatalogueFilters = {},
): CatalogueResult {
  const applied: CatalogueFilters = {}
  if (filters.level) applied.level = filters.level
  if (filters.language) applied.language = filters.language
  if (filters.hours) applied.hours = filters.hours

  const kept = ordered(courses.filter((course) => matches(course, filters)))
  const rows: CatalogueRow[] = kept.map((course) => ({
    ...course,
    noEstimate: course.estHours === null,
    languageNotStated: course.language === null,
  }))

  return {
    rows,
    count: rows.length,
    order: CATALOGUE_ORDER,
    emptyReason: rows.length > 0 ? null : emptyReasonFor(courses, applied),
    applied,
  }
}

function emptyReasonFor(courses: CatalogueCourse[], filters: CatalogueFilters): EmptyReason | null {
  const keys = Object.keys(filters) as (keyof CatalogueFilters)[]
  if (keys.length === 0) return null
  const withoutEach = keys.filter((key) => courses.some((course) => matches(course, filters, key)))
  if (withoutEach.length === 1) {
    const key = withoutEach[0]!
    if (key === 'level' && filters.level) return { kind: 'level', level: filters.level }
    if (key === 'language' && filters.language)
      return { kind: 'language', language: filters.language }
    if (key === 'hours' && filters.hours) return { kind: 'hours', hours: filters.hours }
  }
  return { kind: 'combination' }
}

/** The filters as a query string, so a filtered view can be shared. It never carries a learner id. */
export function catalogueQuery(filters: CatalogueFilters): string {
  const params = new URLSearchParams()
  if (filters.level) params.set('level', filters.level)
  if (filters.language) params.set('language', filters.language)
  if (filters.hours) params.set('hours', filters.hours)
  return params.toString()
}

/** Reads the filters back from a query string, ignoring anything that is not one of the stored values. */
export function parseCatalogueQuery(search: string): CatalogueFilters {
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search)
  const level = params.get('level')
  const hours = params.get('hours')
  const language = params.get('language')
  const filters: CatalogueFilters = {}
  if (level && (COURSE_LEVELS as readonly string[]).includes(level))
    filters.level = level as CourseLevel
  if (hours && HOURS_BANDS.some((band) => band.id === hours)) filters.hours = hours as HoursBandId
  if (language) filters.language = language
  return filters
}

/** The languages the catalogue actually offers, so the filter bar never lists an empty option. */
export function languagesIn(courses: CatalogueCourse[]): string[] {
  return [
    ...new Set(
      courses.map((course) => course.language).filter((value): value is string => !!value),
    ),
  ].sort()
}
