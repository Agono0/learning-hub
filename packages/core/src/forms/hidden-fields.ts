/**
 * Hidden fields on a public form (HDF-001, spec 14.84).
 *
 * A form owner declares a few named hidden fields. A link such as
 * `?source=newsletter` then stores `source: newsletter` with the response, in a
 * section of its own. Three rules shape this module:
 *
 * 1. Only declared names are captured. Every other URL parameter is dropped and
 *    counted, never stored, because a shared link often carries tracking
 *    parameters that nobody asked the form to keep.
 * 2. Captured values never enter the answers. They sit in their own `hidden`
 *    section, so the inbox, the summary and the export cannot show them as if
 *    the respondent had answered a question.
 * 3. Values are plain text with a stated length cap. A longer value is cut, and
 *    its name is reported as truncated so the owner can see that it happened.
 *
 * What this module does not do yet: it is not wired into the public submit
 * path or the form settings screen, and it does not enforce the "no steering"
 * half of HDF-001 acceptance (hidden values feeding prefill, logic or required
 * checks). The caller must keep that contract until the wiring lands.
 */

/** Stated limits. They are checked where names are declared and values captured. */
export const HIDDEN_FIELD_LIMITS = {
  /** Most hidden fields one form may declare. */
  maxDeclared: 10,
  /** Longest declared name, in characters. */
  maxNameChars: 40,
  /** Longest captured value, in characters (code points, so an emoji counts once). */
  maxValueChars: 200,
} as const

/** Lowercase letters, digits, `-` and `_`, starting with a letter: a stable URL key. */
const NAME_PATTERN = /^[a-z][a-z0-9_-]*$/

export type HiddenFieldErrorCode = 'too_many' | 'invalid_name' | 'duplicate_name'

export class HiddenFieldError extends Error {
  readonly code: HiddenFieldErrorCode

  constructor(code: HiddenFieldErrorCode, message: string) {
    super(message)
    this.name = 'HiddenFieldError'
    this.code = code
  }
}

/**
 * Checks the owner's list of hidden field names and returns it trimmed, in the
 * order given. Refuses too many names, a name outside the URL-key shape, and a
 * name declared twice (the link would have two meanings).
 */
export function declareHiddenFields(names: readonly string[]): string[] {
  if (names.length > HIDDEN_FIELD_LIMITS.maxDeclared)
    throw new HiddenFieldError(
      'too_many',
      `A form can declare at most ${HIDDEN_FIELD_LIMITS.maxDeclared} hidden fields`,
    )
  const seen = new Set<string>()
  return names.map((raw) => {
    const name = raw.trim()
    if (name.length > HIDDEN_FIELD_LIMITS.maxNameChars || !NAME_PATTERN.test(name))
      throw new HiddenFieldError(
        'invalid_name',
        'A hidden field name uses lowercase letters, digits, "-" or "_" and starts with a letter',
      )
    if (seen.has(name))
      throw new HiddenFieldError('duplicate_name', 'Each hidden field name can be declared once')
    seen.add(name)
    return name
  })
}

export interface HiddenCapture {
  /** Captured values by declared name, in the order the link carried them. */
  values: Record<string, string>
  /** Declared names whose value was cut to the cap (rule 3). */
  truncated: string[]
  /** Parameters dropped because they were undeclared, or repeated (rule 1). */
  dropped: number
}

/** Plain text: control characters removed and surrounding space trimmed. */
function plainText(raw: string): string {
  return raw.replace(/\p{Cc}/gu, '').trim()
}

/**
 * Reads the declared names out of a link's query parameters. The first value of
 * a declared name wins; a repeat is dropped and counted. An empty value is not
 * captured at all.
 */
export function captureHiddenFields(
  declared: readonly string[],
  params: Iterable<[string, string]>,
): HiddenCapture {
  const wanted = new Set(declared)
  const seen = new Set<string>()
  const values = new Map<string, string>()
  const truncated: string[] = []
  let dropped = 0
  for (const [key, raw] of params) {
    if (!wanted.has(key) || seen.has(key)) {
      dropped++
      continue
    }
    seen.add(key)
    const text = plainText(raw)
    if (text === '') continue
    const chars = [...text]
    if (chars.length > HIDDEN_FIELD_LIMITS.maxValueChars) {
      values.set(key, chars.slice(0, HIDDEN_FIELD_LIMITS.maxValueChars).join(''))
      truncated.push(key)
    } else {
      values.set(key, text)
    }
  }
  return { values: Object.fromEntries(values), truncated, dropped }
}

export interface ResponsePayload {
  /** The respondent's answers, exactly as given. */
  answers: Record<string, unknown>
  /** The captured hidden values, in their own section (rule 2). */
  hidden: Record<string, string>
}

/**
 * Builds the stored payload. Hidden values go only into `hidden`; the answers
 * object is copied, never extended, so no captured value can read as a question.
 */
export function splitResponsePayload(
  answers: Record<string, unknown>,
  capture: HiddenCapture,
): ResponsePayload {
  return { answers: { ...answers }, hidden: { ...capture.values } }
}
