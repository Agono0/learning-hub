/**
 * Glossary of terms taken from highlights (spec 18/24 CIT-004).
 *
 * A term is a word or phrase someone highlighted plus the definition they wrote for it, and it keeps the link to
 * that highlight. Uniqueness is per document on folded text: Arabic folds diacritics and tatweel for the comparison
 * only, and the stored term keeps exactly what the reader wrote, because folding is a matching rule, not an edit.
 * Deleting the highlight does not delete the term; it comes back as a question, since a definition someone wrote is
 * their work and losing it to a delete elsewhere in the document is a loss nobody notices until later.
 */
import { normalizeArabic } from '../i18n/arabic-text'

export interface GlossaryTerm {
  id: string
  documentId: string
  /** Exactly as the reader wrote it. */
  term: string
  definition: string
  highlightId: string
  addedAt: string
}

export interface AddTermResult {
  terms: GlossaryTerm[]
  /** The term that already held this key, when the add was folded into it. */
  duplicateOf: string | null
}

/** The comparison key: Arabic folds diacritics, everything lowercases and collapses spaces. */
export function termKey(term: string): string {
  return normalizeArabic(term).replace(/\s+/g, ' ').trim().toLowerCase()
}

function isArabic(text: string): boolean {
  return /[\u0600-\u06ff]/.test(text)
}

export function findTerm(
  terms: readonly GlossaryTerm[],
  documentId: string,
  term: string,
): GlossaryTerm | null {
  const key = termKey(term)
  return terms.find((t) => t.documentId === documentId && termKey(t.term) === key) ?? null
}

/** A second highlight of the same term in the same document folds into the existing entry. */
export function addTerm(terms: readonly GlossaryTerm[], entry: GlossaryTerm): AddTermResult {
  const existing = findTerm(terms, entry.documentId, entry.term)
  if (existing !== null) return { terms: [...terms], duplicateOf: existing.id }
  return { terms: [...terms, entry], duplicateOf: null }
}

/** Alphabetical in the language of the term; Arabic and Latin are ordered separately. */
export function sortedTerms(terms: readonly GlossaryTerm[]): GlossaryTerm[] {
  return [...terms].sort((a, b) => {
    const aAr = isArabic(a.term)
    const bAr = isArabic(b.term)
    if (aAr !== bAr) return aAr ? 1 : -1
    return termKey(a.term).localeCompare(termKey(b.term)) || a.id.localeCompare(b.id)
  })
}

/** What deleting a highlight leaves behind: the terms to ask about, never a silent delete. */
export function onHighlightDeleted(
  terms: readonly GlossaryTerm[],
  highlightId: string,
): { kept: GlossaryTerm[]; askAbout: GlossaryTerm[] } {
  return {
    kept: [...terms],
    askAbout: terms.filter((t) => t.highlightId === highlightId),
  }
}

/** Terms and definitions as review pairs, on request (RPI-001). */
export function reviewPairs(
  terms: readonly GlossaryTerm[],
  limit = 20,
): Array<{ front: string; back: string }> {
  return sortedTerms(terms)
    .slice(0, limit)
    .map((t) => ({ front: t.term, back: t.definition }))
}

function csvCell(value: string): string {
  return /[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value
}

export function glossaryCsv(terms: readonly GlossaryTerm[]): string {
  const rows = [['term', 'definition', 'highlight', 'document'].join(',')]
  for (const t of sortedTerms(terms)) {
    rows.push([t.term, t.definition, t.highlightId, t.documentId].map(csvCell).join(','))
  }
  return `${rows.join('\n')}\n`
}

export function glossaryMarkdown(terms: readonly GlossaryTerm[]): string {
  const rows = sortedTerms(terms)
  if (rows.length === 0) return '# Glossary\n\n_No terms yet._\n'
  return `# Glossary\n\n${rows.map((t) => `- **${t.term}** - ${t.definition}`).join('\n')}\n`
}
