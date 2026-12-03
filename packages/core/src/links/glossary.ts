/**
 * Glossary entries and term links (spec 05.30 KNW-342).
 *
 * An entry has a term up to 80 characters, a definition up to 400, an
 * optional longer page body and up to 10 alternate forms. Forms and terms are
 * compared by the normalized form and must be unique inside the entry's
 * scope (workspace, space or course). The definition is plain text with links
 * allowed and no headings. Deleting an entry leaves its term links as plain
 * text with the definition cached for 30 days.
 *
 * Pure: the caller supplies the entries in scope.
 */
import { normalizePageTarget } from '../pages/links'

export const TERM_LIMIT = 80
export const DEFINITION_LIMIT = 400
export const FORM_LIMIT = 10
export const DEFINITION_CACHE_MS = 30 * 24 * 60 * 60 * 1000

export type GlossaryScope = 'workspace' | 'space' | 'course'

export interface GlossaryEntry {
  id: string
  term: string
  definition: string
  scope: GlossaryScope
  scopeId: string
  forms: readonly string[]
  cardId?: string
}

export type EntryCheck =
  | { ok: true; term: string; normalized: string; forms: string[] }
  | {
      ok: false
      refused:
        | 'empty-term'
        | 'term-too-long'
        | 'definition-too-long'
        | 'too-many-forms'
        | 'heading-in-definition'
        | 'clash'
    }

const scopeKey = (e: { scope: GlossaryScope; scopeId: string }) => `${e.scope}\u0000${e.scopeId}`

/** Adds or updates an entry, refusing a term or form already owned in the same scope. */
export function checkEntry(input: {
  term: string
  definition: string
  forms: readonly string[]
  scope: GlossaryScope
  scopeId: string
  existing: readonly GlossaryEntry[]
  selfId?: string
}): EntryCheck {
  const term = input.term.trim()
  if (term === '') return { ok: false, refused: 'empty-term' }
  if ([...term].length > TERM_LIMIT) return { ok: false, refused: 'term-too-long' }
  if ([...input.definition].length > DEFINITION_LIMIT)
    return { ok: false, refused: 'definition-too-long' }
  if (/^\s*#{1,6}\s/m.test(input.definition)) return { ok: false, refused: 'heading-in-definition' }
  const forms = input.forms.map((f) => f.trim()).filter((f) => f !== '')
  if (forms.length > FORM_LIMIT) return { ok: false, refused: 'too-many-forms' }

  const normalized = normalizePageTarget(term)
  const wanted = new Set([normalized, ...forms.map(normalizePageTarget)])
  const clash = input.existing.some(
    (e) =>
      e.id !== input.selfId &&
      scopeKey(e) === scopeKey(input) &&
      [normalizePageTarget(e.term), ...e.forms.map(normalizePageTarget)].some((n) => wanted.has(n)),
  )
  if (clash) return { ok: false, refused: 'clash' }
  return { ok: true, term, normalized, forms }
}

export interface TermMatch {
  entryId: string
  matched: string
  normalized: string
}

/** Finds the entries a run of text names, by term or form, longest match first. */
export function findTerms(text: string, entries: readonly GlossaryEntry[]): TermMatch[] {
  const hay = ` ${normalizePageTarget(text)
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()} `
  const out: TermMatch[] = []
  for (const e of entries) {
    const names = [e.term, ...e.forms]
    for (const name of names) {
      const n = normalizePageTarget(name)
      if (n !== '' && hay.includes(` ${n} `))
        out.push({ entryId: e.id, matched: name, normalized: n })
    }
  }
  return out.sort((a, b) => b.normalized.length - a.normalized.length)
}

export type TermLinkState =
  | { state: 'linked'; entryId: string; definition: string }
  | { state: 'plain'; text: string; definition?: string; cacheExpired?: boolean }

/** Deleting an entry turns its term links into plain text and caches the definition for 30 days. */
export function afterDelete(input: {
  deletedAt: number
  nowMs: number
  definition: string
  text: string
}): TermLinkState {
  const expired = input.nowMs - input.deletedAt >= DEFINITION_CACHE_MS
  return expired
    ? { state: 'plain', text: input.text, cacheExpired: true }
    : { state: 'plain', text: input.text, definition: input.definition }
}

/** Usage count is the number of links to the entry. */
export function usageCount(entryId: string, links: readonly { entryId: string }[]): number {
  return links.filter((l) => l.entryId === entryId).length
}
