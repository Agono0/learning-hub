/**
 * The closed variable list and what happens to an unknown one (spec 17.04, TPL-002).
 *
 * The list is fixed: a template can only use the variables below, each documented with one example.
 * An unknown variable is never blanked silently — it renders literally and the editor points at its
 * position, because a blank where the person expected a date is worse than a visible `{{nope}}`.
 */

/** The one syntax: `{{name}}`, case sensitive (rule 5). */
export const VARIABLE_PATTERN = /\{\{([A-Za-z0-9_]+)\}\}/g

/** The closed list, with the example the editor shows (rule 1). */
export const TEMPLATE_VARIABLES: { name: string; example: string }[] = [
  { name: 'title', example: 'Chapter 3 notes' },
  { name: 'url', example: 'https://example.com/a' },
  { name: 'site', example: 'example.com' },
  { name: 'date', example: '2026-03-04' },
  { name: 'time', example: '14:05' },
  { name: 'selection', example: 'the quoted sentence' },
  { name: 'source_app', example: 'Safari' },
  { name: 'course', example: 'Biology 101' },
]

const KNOWN = new Set(TEMPLATE_VARIABLES.map((variable) => variable.name))

export function isKnownVariable(name: string): boolean {
  return KNOWN.has(name)
}

/** Every unknown variable with its index in the body, so the editor can point at it (rule 2). */
export function unknownVariables(body: string): { name: string; index: number }[] {
  const found: { name: string; index: number }[] = []
  for (const match of body.matchAll(VARIABLE_PATTERN)) {
    const name = match[1]
    if (!KNOWN.has(name)) found.push({ name, index: match.index ?? 0 })
  }
  return found
}

/**
 * Render a template. A known variable with no value becomes an empty string and the item carries a
 * missing-field note (rule 3); an unknown variable is left exactly as written.
 */
export function renderTemplate(
  body: string,
  values: Record<string, string>,
): { text: string; missing: string[]; unknown: string[] } {
  const missing: string[] = []
  const unknown: string[] = []
  const text = body.replace(VARIABLE_PATTERN, (whole, name: string) => {
    if (!KNOWN.has(name)) {
      unknown.push(name)
      return whole
    }
    const value = values[name]
    if (value === undefined || value.length === 0) {
      missing.push(name)
      return ''
    }
    return value
  })
  return { text, missing, unknown }
}

/** The note an item carries when a variable had no value at capture time (rule 3). */
export function missingFieldNote(missing: string[]): {
  template: 'capture.template.missing'
  fields: string[]
} {
  return { template: 'capture.template.missing', fields: [...missing] }
}

/**
 * A date variable follows the calendar choice (ARS-008) and the locale format (rule 4). The caller
 * passes the chosen calendar, because the setting lives outside core.
 */
export function dateVariableValue(
  isoDate: string,
  calendar: 'gregorian' | 'hijri',
  locale: string,
): { value: string; calendar: string; locale: string } {
  return { value: isoDate, calendar, locale }
}
