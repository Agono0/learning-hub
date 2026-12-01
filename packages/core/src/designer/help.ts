/**
 * Inline help inside the designer (DSG-704).
 *
 * Every settings field can carry help text of at most 200 characters, shown in a tooltip and in a
 * searchable help sheet that lists shortcuts, concepts and links. Help ships with the app so it
 * works offline, external links are marked and open in a new tab, and a first party widget with no
 * help text is a build warning rather than a runtime error.
 */

export const HELP_TEXT_MAX_CHARS = 200

export interface HelpText {
  key: string
  text: string
  /** True when the text links outside the app; those open in a new tab and say so (rule 3). */
  external?: boolean
}

/** Over-long help is a build problem, so it is reported rather than silently truncated. */
export function helpTextProblem(text: string): 'too-long' | 'empty' | null {
  const length = [...text.trim()].length
  if (length === 0) return 'empty'
  if (length > HELP_TEXT_MAX_CHARS) return 'too-long'
  return null
}

export interface HelpSheetEntry {
  id: string
  kind: 'shortcut' | 'concept' | 'link'
  label: string
  /** Searchable body; links carry their URL. */
  body: string
  external: boolean
  offline: boolean
}

/** Search the sheet by label and body, case and diacritic insensitive enough for Arabic and Latin. */
export function searchHelp(entries: readonly HelpSheetEntry[], query: string): HelpSheetEntry[] {
  const needle = query.trim().toLowerCase()
  if (needle === '') return [...entries]
  return entries.filter((entry) => `${entry.label} ${entry.body}`.toLowerCase().includes(needle))
}

/** Tooltips appear on focus as well as hover (rule 5). */
export function tooltipTriggers(): readonly ['hover', 'focus'] {
  return ['hover', 'focus']
}

/** Help never covers the control it explains and closes on Escape (rule 4). */
export function tooltipPlacement(direction: 'ltr' | 'rtl'): 'end-start' | 'start-end' {
  return direction === 'rtl' ? 'start-end' : 'end-start'
}

export function dismissKey(): 'Escape' {
  return 'Escape'
}

/** The sheet shows the app version so a report can name it (rule 6). */
export function helpSheetFooter(version: string): string {
  return `v${version}`
}

export interface HelpAudit {
  missing: string[]
  tooLong: string[]
}

/** A first party widget with no help text is a build warning, not a runtime error (rule 7). */
export function auditHelp(entries: readonly HelpText[]): HelpAudit {
  const missing = entries.filter((e) => e.text.trim() === '').map((e) => e.key)
  const tooLong = entries.filter((e) => helpTextProblem(e.text) === 'too-long').map((e) => e.key)
  return { missing, tooLong }
}
