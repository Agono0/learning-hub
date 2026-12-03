/**
 * Terms and glossary (spec area 57, TXM-001 to TXM-008). A term belongs to a
 * document and may belong to a course; its id is derived from the document and
 * the folded spelling, so the same term added twice from the same place is one
 * term rather than two with different ids.
 */
import { normalizeArabic } from '../i18n/arabic-text'

export interface TermAnchor {
  start: number
  end: number
  quote?: string
}

export interface Term {
  id: string
  term: string
  definition: string
  documentId: string | null
  courseId: string | null
  tags: string[]
  anchor: TermAnchor | null
  /** Two way links to other term ids (TXM-006). */
  links: string[]
  createdAt: string
  updatedAt: string
}

export interface TermInput {
  term: string
  definition?: string
  documentId?: string | null
  courseId?: string | null
  tags?: string[]
  anchor?: TermAnchor | null
}

/** The key two spellings of the same term share: Arabic diacritics and case folded away. */
export function termKey(term: string): string {
  return normalizeArabic(term, {
    stripMarks: true,
    foldAlef: true,
    foldYa: true,
    foldTaMarbuta: true,
  })
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

function fnv1a(text: string): string {
  let hash = 0x811c9dc5
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193) >>> 0
  }
  return hash.toString(36)
}

export function termId(documentId: string | null, term: string): string {
  return `txm_${fnv1a(`${documentId ?? ''}\u0000${termKey(term)}`)}`
}

export function makeTerm(input: TermInput, now: string): Term {
  const documentId = input.documentId ?? null
  return {
    id: termId(documentId, input.term),
    term: input.term.trim(),
    definition: (input.definition ?? '').trim(),
    documentId,
    courseId: input.courseId ?? null,
    tags: [...new Set((input.tags ?? []).map((t) => t.trim()).filter(Boolean))],
    anchor: input.anchor ?? null,
    links: [],
    createdAt: now,
    updatedAt: now,
  }
}
