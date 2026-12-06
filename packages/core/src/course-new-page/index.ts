/**
 * The rules behind the New course page (`/courses/new`, spec 51, CCI-101..105).
 *
 * The page used to carry these inline, which left four defects nobody could test:
 *
 * 1. An estimate under 30 minutes read "0 h" (`Math.round(minutes / 60)`), and 30 to 89 minutes read
 *    "1 h". {@link estimateDisplay} says minutes under an hour and hours above it.
 * 2. A 400 from the prompt route carries `{ error, detail: string[] }` and the page showed only the
 *    generic `error`, so "Tell us what you want to learn." never reached the reader.
 *    {@link promptProblems} finds the same problems before the request, and
 *    {@link serverDetailMessages} reads the detail list when the server is the one that objects.
 * 3. A file dropped on the box skipped the file input's `accept` filter, so a PNG was read as text and
 *    pasted into the box. {@link isCourseFileName} is the one check both paths use.
 * 4. A successful import that came back without a report left the reader on a form that had already
 *    done its work. {@link importDestination} names that case so the page can say so.
 *
 * Pure functions, no I/O, no React. The limits mirror the routes
 * (`apps/web/src/server/handlers/curriculum/prompt/route.ts` and `import/route.ts`); a limit changed
 * there is changed here, and `packages/core/tests/course-new-page.test.ts` pins both ends.
 */

/** Which of the two tabs is showing. */
export type NewCourseMode = 'create' | 'import'

/**
 * The initial tab from `?mode=`. `import` opens the import tab; anything else, including a missing
 * value or a different case, opens create (CCI-101 rule 1).
 */
export function parseNewCourseMode(raw: string | null | undefined): NewCourseMode {
  return raw === 'import' ? 'import' : 'create'
}

/** Extensions the import box reads, lowercase, with the dot. */
export const COURSE_FILE_EXTENSIONS = [
  '.json',
  '.yaml',
  '.yml',
  '.md',
  '.markdown',
  '.txt',
] as const

/** The `accept` attribute for the file input, derived from {@link COURSE_FILE_EXTENSIONS}. */
export const COURSE_FILE_ACCEPT = COURSE_FILE_EXTENSIONS.join(',')

/**
 * Whether a file name is one the import box reads. The file input filters by `accept`, a drop does
 * not, so this is the check that holds for both. Case-insensitive; a name with no dot, or only a
 * leading dot (`.json`), is not a course file.
 */
export function isCourseFileName(name: string): boolean {
  const dot = name.lastIndexOf('.')
  if (dot <= 0) return false
  const ext = name.slice(dot).toLowerCase()
  return (COURSE_FILE_EXTENSIONS as readonly string[]).includes(ext)
}

/** Mirror of `LHCF_MAX_SOURCE_CHARS` in `curriculum/lhcf/parse.ts`; the route answers 400 beyond it. */
export const COURSE_SOURCE_MAX_CHARS = 5_000_000

/**
 * Why the pasted text cannot be checked yet, or null when it can. Blank text has nothing to check;
 * text over the cap would be refused by the route after a full upload, so it is refused here first.
 */
export function importSourceProblem(text: string): 'empty' | 'tooLarge' | null {
  if (text.trim() === '') return 'empty'
  if (text.length > COURSE_SOURCE_MAX_CHARS) return 'tooLarge'
  return null
}

/** The prompt route's field limits (CCI-102 rule 4). */
export const PROMPT_LIMITS = {
  topicMin: 2,
  topicMax: 300,
  currentLevelMax: 300,
  goalMax: 500,
  languageMax: 60,
  styleMax: 300,
  hoursMin: 0.5,
  hoursMax: 80,
  weeksMin: 1,
  weeksMax: 104,
} as const

/** The form as the page holds it. Optional fields are absent or empty until the learner fills them. */
export interface PromptFormValues {
  topic: string
  currentLevel?: string
  goal?: string
  hoursPerWeek?: number
  weeks?: number
  language?: string
  style?: string
  projects?: boolean
  format?: 'json' | 'yaml' | 'markdown'
}

/** A field the form cannot send as it stands, and the kind of problem, for the page to word. */
export interface PromptProblem {
  field: keyof PromptFormValues
  code: 'required' | 'tooShort' | 'tooLong' | 'outOfRange' | 'notWhole'
  /** The limit the value broke, for the sentence ("at most 300"). Absent for `required`. */
  limit?: number
}

const TEXT_LIMITS: ReadonlyArray<readonly [Exclude<keyof PromptFormValues, 'topic'>, number]> = [
  ['currentLevel', PROMPT_LIMITS.currentLevelMax],
  ['goal', PROMPT_LIMITS.goalMax],
  ['language', PROMPT_LIMITS.languageMax],
  ['style', PROMPT_LIMITS.styleMax],
]

/**
 * Every problem the route would raise, found before the request. The route trims text before it
 * measures it, so trimmed length is what is compared here. A cleared number is not a problem: the
 * route applies its own default when the param is absent (CCI-102 rule 6).
 */
export function promptProblems(form: PromptFormValues): PromptProblem[] {
  const problems: PromptProblem[] = []
  const topic = form.topic.trim()
  if (topic.length === 0) problems.push({ field: 'topic', code: 'required' })
  else if (topic.length < PROMPT_LIMITS.topicMin)
    problems.push({ field: 'topic', code: 'tooShort', limit: PROMPT_LIMITS.topicMin })
  else if (topic.length > PROMPT_LIMITS.topicMax)
    problems.push({ field: 'topic', code: 'tooLong', limit: PROMPT_LIMITS.topicMax })

  for (const [field, max] of TEXT_LIMITS) {
    const value = form[field]
    if (typeof value === 'string' && value.trim().length > max)
      problems.push({ field, code: 'tooLong', limit: max })
  }

  const { hoursPerWeek: hours, weeks } = form
  if (hours !== undefined) {
    if (!Number.isFinite(hours) || hours < PROMPT_LIMITS.hoursMin || hours > PROMPT_LIMITS.hoursMax)
      problems.push({ field: 'hoursPerWeek', code: 'outOfRange', limit: PROMPT_LIMITS.hoursMax })
  }
  if (weeks !== undefined) {
    if (!Number.isInteger(weeks)) problems.push({ field: 'weeks', code: 'notWhole' })
    else if (weeks < PROMPT_LIMITS.weeksMin || weeks > PROMPT_LIMITS.weeksMax)
      problems.push({ field: 'weeks', code: 'outOfRange', limit: PROMPT_LIMITS.weeksMax })
  }
  return problems
}

/** Whether "Build my prompt" is enabled: the topic, trimmed, is at least two characters (CCI-102 rule 2). */
export function canBuildPrompt(topic: string): boolean {
  return topic.trim().length >= PROMPT_LIMITS.topicMin
}

/**
 * The query the prompt route reads. Blank text and cleared numbers are left out so the route's
 * defaults apply; `projects` goes as the string `0` or `1`, and anything but an explicit `false` is
 * `1` (the route's own default). Text is sent as typed: the route trims it.
 */
export function promptQuery(form: PromptFormValues): Record<string, string | number> {
  const query: Record<string, string | number> = {
    topic: form.topic,
    projects: form.projects === false ? '0' : '1',
  }
  for (const key of ['currentLevel', 'goal', 'language', 'style'] as const) {
    const value = form[key]
    if (typeof value === 'string' && value.trim() !== '') query[key] = value
  }
  if (form.hoursPerWeek !== undefined && Number.isFinite(form.hoursPerWeek))
    query.hoursPerWeek = form.hoursPerWeek
  if (form.weeks !== undefined && Number.isFinite(form.weeks)) query.weeks = form.weeks
  if (form.format) query.format = form.format
  return query
}

/**
 * The messages inside a route's `{ error, detail }` envelope, whatever shape `detail` took: a list of
 * strings (the prompt route), a single string, or nothing. Anything that is not a non-blank string is
 * dropped, so a stray object never reaches the screen as "[object Object]". Duplicates collapse.
 */
export function serverDetailMessages(detail: unknown): string[] {
  const raw = Array.isArray(detail) ? detail : [detail]
  const seen = new Set<string>()
  for (const item of raw) {
    if (typeof item !== 'string') continue
    const text = item.trim()
    if (text) seen.add(text)
  }
  return [...seen]
}

/** How many failures the review list shows before it says "and N more" (CCI-105 rule 1). */
export const IMPORT_ERRORS_SHOWN = 12

/** How many repaired-automatically entries the preview lists (CCI-105 rule 4). */
export const IMPORT_FIXES_SHOWN = 40

/** The first `cap` items and how many were left out, so the list can say so instead of ending silently. */
export function windowed<T>(items: readonly T[], cap: number): { shown: T[]; hidden: number } {
  const size = Math.max(0, Math.trunc(cap))
  return { shown: items.slice(0, size), hidden: Math.max(0, items.length - size) }
}

/** An estimated time as a unit and a whole number, or null when the course has no estimate. */
export interface EstimateDisplay {
  unit: 'minutes' | 'hours'
  value: number
}

/**
 * The estimate for the stat card. Under an hour it is minutes (rounded up, so a 20-minute course is
 * never "0 h"); from an hour up it is whole hours, rounded to nearest. Zero, negative and non-finite
 * values mean no estimate.
 */
export function estimateDisplay(minutes: number | null | undefined): EstimateDisplay | null {
  if (minutes === null || minutes === undefined || !Number.isFinite(minutes) || minutes <= 0)
    return null
  if (minutes < 60) return { unit: 'minutes', value: Math.max(1, Math.ceil(minutes)) }
  return { unit: 'hours', value: Math.round(minutes / 60) }
}

/** How many exercise types a course mixes, counting only types that have an exercise. */
export function exerciseTypeCount(types: Readonly<Record<string, number | undefined>>): number {
  return Object.values(types).filter((n) => typeof n === 'number' && n > 0).length
}

/** Where a finished import sends the reader. */
export type ImportDestination =
  { kind: 'open'; path: string } | { kind: 'no-report' } | { kind: 'not-imported' }

/**
 * What to do with the answer to a real (non-dry-run) import. A report means the course exists and
 * its page opens. An `ok` answer with no report means the import did not say what it wrote, so the
 * page stays and says so. A not-ok answer means nothing was written.
 */
export function importDestination(response: {
  ok: boolean
  report?: { courseId: number | string } | null
}): ImportDestination {
  if (!response.ok) return { kind: 'not-imported' }
  const id = response.report?.courseId
  if (id === undefined || id === null || id === '') return { kind: 'no-report' }
  return { kind: 'open', path: `/courses/course?id=${encodeURIComponent(String(id))}` }
}
