/**
 * The index is local and says so (spec 18/17 LSR-008).
 *
 * The search index is built from the reader's own content and lives in their own database. It is a copy of text, so
 * it carries the same retention as the documents it came from: deleting a document removes its index rows in the
 * same operation, and an ink page's recognized text goes with the page. Query text is never logged - a log of what
 * someone searched for is a record of what they were thinking about - so only a count and a duration are kept.
 * Turning search off deletes the index and leaves the documents intact, with a line saying what that means.
 */

export const INDEX_LOCATION = 'user-database' as const

export interface IndexRow {
  kind: 'document' | 'highlight' | 'annotation' | 'ink'
  id: string
  documentId: string
  text: string
}

export interface SearchIndex {
  location: typeof INDEX_LOCATION
  rows: IndexRow[]
}

export function emptyIndex(): SearchIndex {
  return { location: INDEX_LOCATION, rows: [] }
}

/** Deleting a document removes its rows in the same operation, including its highlights and pages. */
export function deleteDocumentRows(index: SearchIndex, documentId: string): SearchIndex {
  return {
    location: INDEX_LOCATION,
    rows: index.rows.filter((row) => row.documentId !== documentId),
  }
}

/** An ink page's recognized text is a row like any other, and goes with the page. */
export function deleteInkPageRows(index: SearchIndex, pageId: string): SearchIndex {
  return {
    location: INDEX_LOCATION,
    rows: index.rows.filter((row) => !(row.kind === 'ink' && row.id === pageId)),
  }
}

export interface QueryLogEntry {
  count: number
  durationMs: number
}

/** What a search records about itself: a count and a duration, never the words. */
export function queryLogEntry(durationMs: number): QueryLogEntry {
  return { count: 1, durationMs: Math.max(0, Math.round(durationMs)) }
}

export interface DisableResult {
  index: SearchIndex
  /** Documents are untouched; only the index is gone. */
  documents: 'unchanged'
  note: string
}

/** Turning search off deletes the index and nothing else. */
export function disableSearch(index: SearchIndex): DisableResult {
  void index
  return { index: emptyIndex(), documents: 'unchanged', note: 'l6.search.privacy.disabled' }
}

/** Included in a full export, excluded from a single document's export. */
export function includedInExport(scope: 'everything' | 'document'): boolean {
  return scope === 'everything'
}

/** The privacy panel's row for the index: a copy of content, same retention as the document. */
export function privacyRow(): { label: string; retention: 'same-as-document' } {
  return { label: 'l6.search.privacy.row', retention: 'same-as-document' }
}
