/**
 * Reading a stored `text` column into `Runs`, without zod.
 *
 * tree.ts used a zod schema to read every stored row. That put zod in the eager graph of every
 * route that reaches `parseBlock` (the blocks barrel), which is why `blocks/text-schema.schema.ts`
 * was one of the two doors `check-zod-doors` counted on 147 routes (#2089). The read path narrows
 * by hand, and this file is the one place that decides what a stored run is: the zod half had no
 * production reader and was deleted, so these rules no longer have a second copy to drift from.
 *
 * The rules the schema had, exactly:
 * - a run is an object whose `t` is a string; `m` and `ref` are optional;
 * - `m` is strict: an unknown mark key rejects the run rather than being dropped, `b`/`i`/`u`/`s`/
 *   `code`/`sup`/`sub` must be literally `true`, and `color`/`bg`/`href`/`lang` are strings with the
 *   same length ceilings (64, 64, 4096, 35);
 * - `ref` is a discriminated union on `kind`, eight kinds, with the same required and optional
 *   fields per kind;
 * - unknown keys anywhere else are dropped, because zod's object schema strips them by default and
 *   `serializeBlock` writes back what it read.
 *
 * Anything that does not fit returns `null`, which the caller treats as "no text": the same outcome
 * as `safeParse` failing, and the reason a malformed row still renders as a block with no body.
 */
import type { InlineRef, Marks, Run, Runs } from './text'

const MAX_COLOR = 64
const MAX_HREF = 4096
const MAX_LANG = 35

const BOOLEAN_MARKS = ['b', 'i', 'u', 's', 'code', 'sup', 'sub'] as const
const STRING_MARKS: Record<string, number> = {
  color: MAX_COLOR,
  bg: MAX_COLOR,
  href: MAX_HREF,
  lang: MAX_LANG,
}
const MARK_KEYS = new Set<string>([...BOOLEAN_MARKS, ...Object.keys(STRING_MARKS)])

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** A string field of an optional-keys object: absent stays absent, present must be a string. */
function optionalString(source: Record<string, unknown>, key: string): string | undefined | false {
  if (!(key in source)) return undefined
  const value = source[key]
  return typeof value === 'string' ? value : false
}

function parseMarks(value: unknown): Marks | null | false {
  if (!isRecord(value)) return false
  for (const key of Object.keys(value)) {
    if (!MARK_KEYS.has(key)) return false
  }
  const out: Record<string, unknown> = {}
  for (const key of BOOLEAN_MARKS) {
    if (!(key in value)) continue
    if (value[key] !== true) return false
    out[key] = true
  }
  for (const [key, max] of Object.entries(STRING_MARKS)) {
    const parsed = optionalString(value, key)
    if (parsed === false) return false
    if (parsed === undefined) continue
    if (parsed.length > max) return false
    out[key] = parsed
  }
  return out as Marks
}

/** The eight kinds, each with its required fields and its optional ones. */
const REF_KINDS: Record<string, { required: string[]; optional: string[]; trueFields?: string[] }> =
  {
    page: {
      required: [],
      optional: ['pageId', 'title', 'alias', 'heading', 'blockId', 'embed'],
      trueFields: ['embed'],
    },
    block: { required: ['blockId'], optional: ['pageId'] },
    date: { required: ['iso'], optional: ['end'] },
    person: { required: ['userId'], optional: ['name'] },
    equation: { required: ['tex'], optional: [] },
    reminder: { required: ['iso'], optional: [] },
    emoji: { required: ['char'], optional: ['shortcode'] },
    footnote: { required: ['id'], optional: [] },
  }

function parseRef(value: unknown): InlineRef | null | false {
  if (!isRecord(value)) return false
  const kind = value.kind
  if (typeof kind !== 'string') return false
  const spec = REF_KINDS[kind]
  if (!spec) return false
  const out: Record<string, unknown> = { kind }
  for (const key of spec.required) {
    const field = value[key]
    if (typeof field !== 'string') return false
    out[key] = field
  }
  for (const key of spec.optional) {
    if (!(key in value)) continue
    if (spec.trueFields?.includes(key)) {
      if (value[key] !== true) return false
      out[key] = true
      continue
    }
    const parsed = optionalString(value, key)
    if (parsed === false) return false
    if (parsed === undefined) continue
    out[key] = parsed
  }
  return out as InlineRef
}

/** The runs a stored `text` column holds, or `null` when it does not hold any. */
export function parseStoredRuns(value: unknown): Runs | null {
  if (!Array.isArray(value)) return null
  const out: Runs = []
  for (const entry of value) {
    if (!isRecord(entry)) return null
    const t = entry.t
    if (typeof t !== 'string') return null
    const run: Run = { t }
    if ('m' in entry) {
      const marks = parseMarks(entry.m)
      if (marks === false || marks === null) return null
      run.m = marks
    }
    if ('ref' in entry) {
      const ref = parseRef(entry.ref)
      if (ref === false || ref === null) return null
      run.ref = ref
    }
    out.push(run)
  }
  return out
}
