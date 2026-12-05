/**
 * Learner values of the input widgets (VTB-310 rule 5). Pure: a stored value is checked against the
 * widget's current props, so a template update that shortens a limit or drops an option never
 * leaves a value the widget cannot show. Values are learner owned (VTB-510 rule 5).
 */
import { propValue } from './catalog'

export const INPUT_KINDS = [
  'noteField',
  'checklist',
  'choice',
  'reflectionPrompt',
  'confidenceRating',
] as const
export type InputKind = (typeof INPUT_KINDS)[number]

export const isInputKind = (kind: string): kind is InputKind =>
  (INPUT_KINDS as readonly string[]).includes(kind)

/** One entry per non empty line, trimmed, first occurrence wins, at most `cap` entries. */
export function parseLines(text: string, cap = 20): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const line of text.split('\n')) {
    const t = line.trim()
    if (!t || seen.has(t)) continue
    seen.add(t)
    out.push(t)
    if (out.length >= cap) break
  }
  return out
}

/**
 * Normalizes a raw stored value for a widget, or returns `undefined` when it has the wrong shape.
 * Text is clipped to the limit, a checklist and a choice keep only entries that still exist, and a
 * rating must be a whole number from 1 to the scale.
 */
export function normalizeInput(
  kind: InputKind,
  props: Record<string, unknown>,
  raw: unknown,
): string | string[] | number | undefined {
  switch (kind) {
    case 'noteField':
    case 'reflectionPrompt': {
      if (typeof raw !== 'string') return undefined
      return raw.slice(0, propValue(kind, props, 'maxLength') as number)
    }
    case 'checklist': {
      if (!Array.isArray(raw) || raw.some((x) => typeof x !== 'string')) return undefined
      const items = parseLines(propValue(kind, props, 'items') as string)
      return items.filter((i) => (raw as string[]).includes(i))
    }
    case 'choice': {
      const options = parseLines(propValue(kind, props, 'options') as string)
      const multiple = propValue(kind, props, 'multiple') as boolean
      const list = typeof raw === 'string' ? [raw] : raw
      if (!Array.isArray(list) || list.some((x) => typeof x !== 'string')) return undefined
      const kept = options.filter((o) => (list as string[]).includes(o))
      return multiple ? kept : kept.slice(0, 1)
    }
    case 'confidenceRating': {
      const max = propValue(kind, props, 'max') as number
      if (typeof raw !== 'number' || !Number.isInteger(raw) || raw < 1 || raw > max)
        return undefined
      return raw
    }
  }
}

/** True when there is nothing worth showing as an answer: the empty state, never a zero. */
export function isInputEmpty(value: unknown): boolean {
  if (value === undefined || value === null) return true
  if (typeof value === 'string') return value.trim() === ''
  if (Array.isArray(value)) return value.length === 0
  return false
}

/** Toggles one entry of a checklist or a choice and returns the next stored value. */
export function toggleEntry(current: unknown, entry: string, multiple: boolean): string[] {
  const list = Array.isArray(current) ? (current as string[]) : []
  if (!multiple) return list.includes(entry) ? [] : [entry]
  return list.includes(entry) ? list.filter((x) => x !== entry) : [...list, entry]
}
