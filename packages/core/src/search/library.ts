/**
 * What a library search covers and how results are grouped (spec 18/17 LSR-001).
 *
 * One box finds documents by title, author or body text, and finds highlights, annotations and recognized ink by
 * their own text. Each result says which kind it is and, for a document, which field matched - a reader who searched
 * for a word in a title needs to see why a document they have never opened came back. Reachability is a filter, not a
 * hope: a hit on a deleted or removed page never reaches the screen, because a result the reader cannot open is a
 * dead end dressed up as an answer. A drawing with no text is never matched by a text search; only its note is.
 */

export type ResultKind = 'document' | 'highlight' | 'annotation' | 'ink'

/** The order the groups appear in. */
export const RESULT_KINDS: readonly ResultKind[] = ['document', 'highlight', 'annotation', 'ink']

export type MatchedField = 'title' | 'author' | 'body'

export interface SearchHit {
  kind: ResultKind
  id: string
  documentId: string
  /** The document title, kept even when the document was removed. */
  title: string
  text: string
  matchedField?: MatchedField
  page?: number | null
  /** Set on ink hits: the text came from handwriting recognition. */
  recognized?: boolean
  /** True when the document or page was deleted or removed after indexing. */
  unreachable?: boolean
}

export function matchedFieldLabel(hit: SearchHit): string | null {
  if (hit.kind !== 'document' || hit.matchedField === undefined) return null
  return `l6.search.matched.${hit.matchedField}`
}

/** A text search matches an annotation only when it has text; a drawing's note is text, its strokes are not. */
export function annotationHasSearchableText(annotation: { text?: string | null }): boolean {
  return (annotation.text ?? '').trim() !== ''
}

export function reachableHits(hits: readonly SearchHit[]): SearchHit[] {
  return hits.filter((hit) => hit.unreachable !== true)
}

export interface ResultGroup {
  kind: ResultKind
  hits: SearchHit[]
}

/** Grouped by kind in a fixed order; empty groups are left out rather than shown as headings with nothing under them. */
export function groupResults(
  hits: readonly SearchHit[],
  opts: { kinds?: readonly ResultKind[] } = {},
): ResultGroup[] {
  const wanted = opts.kinds ?? RESULT_KINDS
  const reachable = reachableHits(hits)
  const groups: ResultGroup[] = []
  for (const kind of RESULT_KINDS) {
    if (!wanted.includes(kind)) continue
    const inKind = reachable.filter((hit) => hit.kind === kind)
    if (inKind.length > 0) groups.push({ kind, hits: inKind })
  }
  return groups
}

/** The kind label shown on each result row. */
export function kindLabel(kind: ResultKind): string {
  return `l6.search.kind.${kind}`
}

function escape(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/**
 * Whole-word matching by default, prefix matching only when the word ends in a wildcard. `neural` does not match
 * `neuralgia`, and `neur*` does.
 */
export function wordMatches(haystack: string, word: string): boolean {
  const prefix = word.endsWith('*')
  const body = prefix ? word.slice(0, -1) : word
  if (body === '') return false
  const pattern = prefix ? `${escape(body)}\\p{L}*` : `${escape(body)}`
  return new RegExp(`(?<!\\p{L})${pattern}(?!\\p{L})`, 'iu').test(haystack)
}
