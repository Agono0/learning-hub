/**
 * What every design-system component has to document (MNT-001).
 *
 * A component without a written accessibility contract gets re-guessed by whoever touches it next. So
 * each one carries a document with the same sections, the RTL example is not an afterthought, and the
 * rules it must keep are the ones review enforces.
 *
 * What it does not do: it does not render or lint a component. It checks a document.
 */

/** The sections a component document has (rules 1 and 3). */
export const DOC_SECTIONS = [
  'purpose',
  'anatomy',
  'keyboard',
  'screen-reader',
  'states',
  'rtl',
  'examples',
  'version-notes',
  'owner',
] as const

/** A section name from the template. */
export type DocSection = (typeof DOC_SECTIONS)[number]

/** A component document, as its sections and their text. */
export interface ComponentDoc {
  component: string
  sections: Partial<Record<DocSection, string>>
  /** The version this document describes (rule 4). */
  version: string
}

/** The problems with a document, empty when it is complete (rules 1, 3 and 5). */
export function docProblems(doc: ComponentDoc): DocSection[] {
  const problems: DocSection[] = []
  for (const section of DOC_SECTIONS) {
    const text = doc.sections[section]
    if (text === undefined || text.trim() === '') problems.push(section)
  }
  return problems
}

/** True when the document names who owns the component (rule 5). */
export function hasOwner(doc: ComponentDoc): boolean {
  const owner = doc.sections.owner
  return owner !== undefined && owner.trim().split(/\s+/).length >= 1 && owner.trim() !== ''
}

/** True when the RTL example is more than a direction attribute (rule 3). */
export function rtlExampleIsReal(doc: ComponentDoc): boolean {
  const rtl = doc.sections.rtl
  if (rtl === undefined) return false
  return /rtl|right-to-left|mirror/i.test(rtl) && rtl.trim().length >= 20
}

/** The rules the review enforces, which are the document's own claims (rule 2). */
export function enforcedRules(doc: ComponentDoc): string[] {
  const keyboard = doc.sections.keyboard ?? ''
  return keyboard
    .split('\n')
    .map((line) => line.replace(/^[-*]\s*/, '').trim())
    .filter((line) => line !== '')
}

/** The template a new component document starts from. */
export function docTemplate(component: string): string {
  const lines = [`# ${component}`, '']
  for (const section of DOC_SECTIONS) lines.push(`## ${section}`, '')
  return lines.join('\n')
}
