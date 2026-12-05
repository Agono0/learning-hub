/**
 * Template placeholders (DBS-078).
 *
 * Interpolation runs once, when a template is applied, and the result is plain
 * content: there is no live binding back to the property (rule 2). Two things
 * follow from that and are easy to get wrong:
 *
 * - a placeholder that names nothing is left exactly as typed, and a property
 *   that does not exist is *also* left as typed but reported in `missing`, so the
 *   caller can show the one-time notice rule 5 asks for;
 * - `{today}` and `{now}` resolve in the applying user's time zone and format in
 *   their locale (rule 3), because this is a value being written, not a display.
 */
import type { CellValue } from './types'

export interface InterpolationContext {
  /** Property values by name, for `{property}`. */
  properties: Record<string, string>
  /** Milliseconds since the epoch, injected so the result is testable. */
  now: number
  timeZone: string
  locale: string
  /** Display name of the user applying the template, for `{me}`. */
  me: string
  /** Values of the parent row when the row is created from a relation context. */
  parent?: Record<string, string>
}

export interface InterpolationResult {
  text: string
  /** Property names a placeholder referred to that do not exist (rule 5). */
  missing: string[]
}

const PLACEHOLDER = /\{([^{}\n]{1,80})\}/g

function dayIn(now: number, timeZone: string): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(now))
}

function momentIn(now: number, timeZone: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    timeZone,
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(now))
}

function lookup(values: Record<string, string>, name: string): string | undefined {
  if (Object.hasOwn(values, name)) return values[name]
  const key = name.trim().toLowerCase()
  for (const [candidate, value] of Object.entries(values)) {
    if (candidate.trim().toLowerCase() === key) return value
  }
  return undefined
}

/**
 * Resolves every placeholder in one pass. Unknown names are left as typed
 * (rule 4): braces are ordinary text often enough that erroring on them would
 * make a template unusable for anyone writing about code.
 */
export function interpolate(text: string, ctx: InterpolationContext): InterpolationResult {
  const missing: string[] = []
  const out = text.replace(PLACEHOLDER, (whole, rawName: string) => {
    const name = rawName.trim()
    if (name === 'today') return dayIn(ctx.now, ctx.timeZone)
    if (name === 'now') return momentIn(ctx.now, ctx.timeZone, ctx.locale)
    if (name === 'me') return ctx.me
    if (name.startsWith('parent.')) {
      const property = name.slice('parent.'.length)
      const value = lookup(ctx.parent ?? {}, property)
      if (value === undefined) {
        if (!missing.includes(property)) missing.push(property)
        return whole
      }
      return value
    }
    const value = lookup(ctx.properties, name)
    if (value === undefined) {
      if (!missing.includes(name)) missing.push(name)
      return whole
    }
    return value
  })
  return { text: out, missing }
}

export interface InterpolatedValues {
  values: Record<string, CellValue>
  /** Placeholders whose property does not exist, deduplicated across every value. */
  missing: string[]
}

/**
 * Interpolates every string in a template's value map (rule 1). Non-text values
 * pass through untouched: a number is not a template.
 */
export function interpolateValues(
  values: Record<string, CellValue>,
  ctx: InterpolationContext,
): InterpolatedValues {
  const missing: string[] = []
  const out: Record<string, CellValue> = {}
  for (const [propertyId, value] of Object.entries(values)) {
    if (typeof value !== 'string') {
      out[propertyId] = value
      continue
    }
    const result = interpolate(value, ctx)
    out[propertyId] = result.text
    for (const name of result.missing) if (!missing.includes(name)) missing.push(name)
  }
  return { values: out, missing }
}

/** The one-time notice text rule 5 asks for, or null when nothing was missing. */
export function missingPropertyNotice(
  missing: readonly string[],
  copy: { one: string; many: string },
): string | null {
  if (missing.length === 0) return null
  const names = missing.join(', ')
  return missing.length === 1
    ? copy.one.replace('{name}', names)
    : copy.many.replace('{names}', names)
}
