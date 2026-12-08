/**
 * Text runs and language (VTB-131). Rich text is a list of runs, each with a
 * language tag, so mixed Arabic and English renders with the right direction
 * and font. Links are an internal page or https only.
 */

export const TEXT_LIMITS = { maxRunChars: 20000, maxRunsPerNode: 100 } as const

export const MARK_TYPES = ['bold', 'italic', 'code', 'highlight', 'link'] as const

export type MarkType = (typeof MARK_TYPES)[number]

/** A mark on a run. Only `link` carries a target. */
export type TextMark =
  | { type: 'bold' | 'italic' | 'code' | 'highlight' }
  | { type: 'link'; href: string }

export interface TextRun {
  text: string
  /** BCP 47 tag. Missing means the template language. */
  lang?: string
  marks: TextMark[]
}

/** One validation problem, shaped like a zod issue so callers keep rendering paths. */
export interface TextRunIssue {
  path: (string | number)[]
  message: string
}

const LANG_RE = /^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/
const MARK_HREF_MAX = 2000
const MAX_MARKS_PER_RUN = 8

const RUN_KEYS = ['text', 'lang', 'marks'] as const
const PLAIN_MARK_KEYS = ['type'] as const
const LINK_MARK_KEYS = ['type', 'href'] as const

const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

const describe = (v: unknown): string => {
  if (v === null) return 'null'
  if (Array.isArray(v)) return 'array'
  if (typeof v === 'number' && Number.isNaN(v)) return 'NaN'
  return typeof v
}

const expected = (kind: 'array' | 'object' | 'string', v: unknown): string =>
  `Invalid input: expected ${kind}, received ${describe(v)}`

const tooBigArray = (max: number): string => `Too big: expected array to have <=${max} items`

const tooBigString = (max: number): string =>
  `Too big: expected string to have <=${max} characters`

const tooSmallString = (min: number): string =>
  `Too small: expected string to have >=${min} characters`

const unrecognizedKeys = (keys: readonly string[]): string =>
  keys.length === 1
    ? `Unrecognized key: "${keys[0]}"`
    : `Unrecognized keys: ${keys.map((k) => `"${k}"`).join(', ')}`

const DISCRIMINATOR_MESSAGE = `Invalid discriminator value. Expected ${MARK_TYPES.map(
  (t) => `'${t}'`,
).join(' | ')}`

const unknownKeysOf = (raw: Record<string, unknown>, allowed: readonly string[]): string[] =>
  Object.keys(raw).filter((key) => !allowed.includes(key))

/** One mark. Was the `markSchema` branch of the discriminated union. */
function validateMark(
  raw: unknown,
  path: (string | number)[],
  issues: TextRunIssue[],
): TextMark | undefined {
  if (!isPlainObject(raw)) {
    issues.push({ path, message: expected('object', raw) })
    return undefined
  }
  const type = raw.type
  if (typeof type !== 'string' || !(MARK_TYPES as readonly string[]).includes(type)) {
    // The union picks its branch by `type`, so anything else is one error at `type`.
    issues.push({ path: [...path, 'type'], message: DISCRIMINATOR_MESSAGE })
    return undefined
  }
  const before = issues.length
  let mark: TextMark | undefined
  if (type === 'link') {
    const href = raw.href
    if (typeof href !== 'string') {
      issues.push({ path: [...path, 'href'], message: expected('string', href) })
    } else if (href.length < 1) {
      issues.push({ path: [...path, 'href'], message: tooSmallString(1) })
    } else if (href.length > MARK_HREF_MAX) {
      issues.push({ path: [...path, 'href'], message: tooBigString(MARK_HREF_MAX) })
    } else {
      mark = { type: 'link', href }
    }
  } else {
    mark = { type: type as 'bold' | 'italic' | 'code' | 'highlight' }
  }
  const allowedKeys: readonly string[] = type === 'link' ? LINK_MARK_KEYS : PLAIN_MARK_KEYS
  const extra = unknownKeysOf(raw, allowedKeys)
  if (extra.length > 0) issues.push({ path, message: unrecognizedKeys(extra) })
  return issues.length === before ? mark : undefined
}

/**
 * One run. The schema was `.strict()` and defaulted `marks` to `[]`, so an
 * unknown key rejects the run and an absent `marks` becomes an empty list.
 */
export function validateTextRun(
  raw: unknown,
  path: (string | number)[] = [],
): { data: TextRun } | { issues: TextRunIssue[] } {
  const issues: TextRunIssue[] = []
  const run = readRun(raw, path, issues)
  return run ? { data: run } : { issues }
}

function readRun(
  raw: unknown,
  path: (string | number)[],
  issues: TextRunIssue[],
): TextRun | undefined {
  if (!isPlainObject(raw)) {
    issues.push({ path, message: expected('object', raw) })
    return undefined
  }
  const before = issues.length
  const text = raw.text
  if (typeof text !== 'string') {
    issues.push({ path: [...path, 'text'], message: expected('string', text) })
  } else if (text.length > TEXT_LIMITS.maxRunChars) {
    issues.push({ path: [...path, 'text'], message: tooBigString(TEXT_LIMITS.maxRunChars) })
  }
  const lang = raw.lang
  if (lang !== undefined) {
    if (typeof lang !== 'string') {
      issues.push({ path: [...path, 'lang'], message: expected('string', lang) })
    } else if (!LANG_RE.test(lang)) {
      issues.push({
        path: [...path, 'lang'],
        message: `Invalid string: must match pattern ${LANG_RE.toString()}`,
      })
    }
  }
  const marks: TextMark[] = []
  const rawMarks = raw.marks
  if (rawMarks !== undefined) {
    if (!Array.isArray(rawMarks)) {
      issues.push({ path: [...path, 'marks'], message: expected('array', rawMarks) })
    } else if (rawMarks.length > MAX_MARKS_PER_RUN) {
      // The length check runs before the items, as the schema's `.max(8)` did.
      issues.push({ path: [...path, 'marks'], message: tooBigArray(MAX_MARKS_PER_RUN) })
    } else {
      rawMarks.forEach((rawMark, index) => {
        const mark = validateMark(rawMark, [...path, 'marks', index], issues)
        if (mark) marks.push(mark)
      })
    }
  }
  const extra = unknownKeysOf(raw, RUN_KEYS)
  if (extra.length > 0) issues.push({ path, message: unrecognizedKeys(extra) })
  if (issues.length !== before) return undefined
  const run: TextRun = { text: text as string, marks }
  if (typeof lang === 'string') run.lang = lang
  return run
}

/** Validate a list of runs, capped at `TEXT_LIMITS.maxRunsPerNode`. */
export function validateTextRuns(
  raw: unknown,
): { data: TextRun[] } | { issues: TextRunIssue[] } {
  if (!Array.isArray(raw)) {
    return { issues: [{ path: [], message: expected('array', raw) }] }
  }
  if (raw.length > TEXT_LIMITS.maxRunsPerNode) {
    return {
      issues: [{ path: [], message: tooBigArray(TEXT_LIMITS.maxRunsPerNode) }],
    }
  }
  const issues: TextRunIssue[] = []
  const runs: TextRun[] = []
  raw.forEach((item, index) => {
    const run = readRun(item, [index], issues)
    if (run) runs.push(run)
  })
  return issues.length > 0 ? { issues } : { data: runs }
}

/** Throwing form of `validateTextRuns`, for callers that want the runs or an error. */
export function parseTextRuns(raw: unknown): TextRun[] {
  const result = validateTextRuns(raw)
  if ('issues' in result) {
    const detail = result.issues
      .map((i) => `${i.path.length > 0 ? i.path.join('.') : '(root)'}: ${i.message}`)
      .join('; ')
    throw new Error(`Invalid text runs: ${detail}`)
  }
  return result.data
}

/** Internal link form: `page:<pageId>`. */
const INTERNAL = /^page:[A-Za-z0-9_-]{1,40}$/

/** Is a link target allowed? Internal page or https. Everything else is not. */
export function isSafeLink(href: string): boolean {
  if (INTERNAL.test(href)) return true
  let url: URL
  try {
    url = new URL(href)
  } catch {
    return false
  }
  return url.protocol === 'https:' && url.hostname.length > 0
}

export interface RunProblem {
  index: number
  message: string
}

/** Validate runs: limits and link schemes. Returns problems, empty when fine. */
export function checkRuns(runs: readonly TextRun[]): RunProblem[] {
  const out: RunProblem[] = []
  if (runs.length > TEXT_LIMITS.maxRunsPerNode) {
    out.push({ index: -1, message: `at most ${TEXT_LIMITS.maxRunsPerNode} runs per node` })
  }
  runs.forEach((r, index) => {
    if (r.text.length > TEXT_LIMITS.maxRunChars) {
      out.push({ index, message: `run is over ${TEXT_LIMITS.maxRunChars} characters` })
    }
    for (const m of r.marks) {
      if (m.type === 'link' && !isSafeLink(m.href)) {
        out.push({ index, message: `unsafe link target "${m.href.slice(0, 40)}"` })
      }
    }
  })
  return out
}

export type Direction = 'ltr' | 'rtl'

const RTL_RANGES: [number, number][] = [
  [0x0590, 0x08ff],
  [0xfb1d, 0xfdff],
  [0xfe70, 0xfeff],
  [0x10800, 0x10fff],
  [0x1e800, 0x1efff],
]

function isRtlChar(cp: number): boolean {
  return RTL_RANGES.some(([a, b]) => cp >= a && cp <= b)
}

function isLetter(ch: string): boolean {
  return /\p{L}/u.test(ch)
}

/**
 * Direction of a text from its first strong character (the Unicode bidi
 * "first strong" rule). Text with no letters takes the fallback.
 */
export function detectDirection(text: string, fallback: Direction = 'ltr'): Direction {
  for (const ch of text) {
    if (!isLetter(ch)) continue
    return isRtlChar(ch.codePointAt(0) as number) ? 'rtl' : 'ltr'
  }
  return fallback
}

/** Direction of a run: its language when known, else the first strong character. */
export function runDirection(run: TextRun, templateDirection: Direction = 'ltr'): Direction {
  if (run.lang) {
    const primary = run.lang.split('-')[0].toLowerCase()
    if (['ar', 'fa', 'he', 'ur', 'ps', 'sd', 'ug', 'yi', 'dv'].includes(primary)) return 'rtl'
    return detectDirection(run.text, 'ltr')
  }
  return detectDirection(run.text, templateDirection)
}

/** Plain text of a run list, for search and accessibility names. */
export function runsToPlainText(runs: readonly TextRun[]): string {
  return runs.map((r) => r.text).join('')
}
