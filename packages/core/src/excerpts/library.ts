/**
 * The excerpt library on /quotes (unit T7): excerpts cut from a source, each with a citation,
 * a comment, tags and a stale check, grouped into collections and exported. A composition of
 * the excerpt rules over one plain state value that the panel keeps in storage.
 */
import { createAnchor } from '../anchors'
import { citationLine, type CitationLine, type SourceMeta } from './citation'
import {
  addToCollection,
  collectionCounts,
  deleteCollection,
  moveInCollection,
  renameCollection,
  type Collection,
} from './collections'
import { setComment, matchesNote, type ExcerptNote } from './comment'
import { createExcerpt, excerptLink, type CreateResult, type Excerpt } from './create'
import { exportCollection, exportFileName, type ExportExcerpt, type ExportOptions } from './export'
import { lengthNote, type LengthNote } from './length'
import { searchExcerpts, type ExcerptFilter, type SearchableExcerpt } from './search'
import { checkStale, type StaleCheck } from './stale'

export interface SourceDoc {
  id: string
  meta: SourceMeta
  text: string
}

export interface StoredExcerpt {
  excerpt: Excerpt
  comment: string
  tags: string[]
  dayKey: string
}

export interface ExcerptLibrary {
  sources: SourceDoc[]
  excerpts: StoredExcerpt[]
  collections: Collection[]
}

export const EMPTY_LIBRARY: ExcerptLibrary = { sources: [], excerpts: [], collections: [] }

export function readLibrary(raw: unknown): ExcerptLibrary {
  if (typeof raw !== 'object' || raw === null) return { ...EMPTY_LIBRARY }
  const r = raw as Partial<ExcerptLibrary>
  return {
    sources: Array.isArray(r.sources) ? r.sources : [],
    excerpts: Array.isArray(r.excerpts) ? r.excerpts : [],
    collections: Array.isArray(r.collections) ? r.collections : [],
  }
}

export function upsertSource(lib: ExcerptLibrary, source: SourceDoc): ExcerptLibrary {
  const others = lib.sources.filter((s) => s.id !== source.id)
  return { ...lib, sources: [...others, source] }
}

export type AddResult =
  | { ok: true; library: ExcerptLibrary; length: LengthNote; citation: CitationLine }
  | {
      ok: false
      reason: Exclude<CreateResult['kind'], 'ok'>
      detail?: { chars: number; max: number }
    }

/** Cuts an excerpt from a source by its selection and stores it with the day it was made. */
export function addExcerpt(
  lib: ExcerptLibrary,
  input: {
    id: string
    sourceId: string
    start: number
    end: number
    pageLabel?: string | null
    now: number
    dayKey: string
  },
): AddResult {
  const source = lib.sources.find((s) => s.id === input.sourceId)
  if (!source) return { ok: false, reason: 'badRange' }
  const made = createExcerpt({
    id: input.id,
    docId: source.id,
    doc: source.text,
    start: input.start,
    end: input.end,
    pageLabel: input.pageLabel ?? null,
    createdAt: input.now,
  })
  if (made.kind !== 'ok') {
    return made.kind === 'tooLong'
      ? { ok: false, reason: 'tooLong', detail: { chars: made.chars, max: made.max } }
      : { ok: false, reason: made.kind }
  }
  const stored: StoredExcerpt = {
    excerpt: made.excerpt,
    comment: '',
    tags: [],
    dayKey: input.dayKey,
  }
  return {
    ok: true,
    library: { ...lib, excerpts: [...lib.excerpts, stored] },
    length: lengthNote(made.excerpt.text),
    citation: citationLine({
      ...source.meta,
      pageLabel: made.excerpt.pageLabel ?? source.meta.pageLabel,
    }),
  }
}

export function commentOn(lib: ExcerptLibrary, id: string, comment: string): ExcerptLibrary {
  return {
    ...lib,
    excerpts: lib.excerpts.map((e) => {
      if (e.excerpt.id !== id) return e
      const note: ExcerptNote = setComment(
        { excerptId: id, text: e.excerpt.text, comment: e.comment },
        comment,
      )
      return { ...e, comment: note.comment }
    }),
  }
}

export function tagExcerpt(lib: ExcerptLibrary, id: string, tags: string[]): ExcerptLibrary {
  return { ...lib, excerpts: lib.excerpts.map((e) => (e.excerpt.id === id ? { ...e, tags } : e)) }
}

export function find(lib: ExcerptLibrary, filter: ExcerptFilter): StoredExcerpt[] {
  const searchable: SearchableExcerpt[] = lib.excerpts.map((e) => ({
    id: e.excerpt.id,
    text: e.excerpt.text,
    comment: e.comment,
    sourceId: e.excerpt.docId,
    tags: e.tags,
    dayKey: e.dayKey,
  }))
  const hits = new Set(searchExcerpts(searchable, filter).map((h) => h.id))
  const noted = (e: StoredExcerpt) =>
    !filter.text ||
    matchesNote({ excerptId: e.excerpt.id, text: e.excerpt.text, comment: e.comment }, filter.text)
  return lib.excerpts.filter((e) => hits.has(e.excerpt.id) && noted(e))
}

export function stale(lib: ExcerptLibrary, id: string): StaleCheck | null {
  const stored = lib.excerpts.find((e) => e.excerpt.id === id)
  const source = stored && lib.sources.find((s) => s.id === stored.excerpt.docId)
  if (!stored || !source) return null
  return checkStale(source.text, stored.excerpt.text, stored.excerpt.anchor, (s, e) =>
    createAnchor(source.text, s, e),
  )
}

export function link(stored: StoredExcerpt): string {
  return excerptLink(stored.excerpt)
}

export function makeCollection(lib: ExcerptLibrary, id: string, name: string): ExcerptLibrary {
  const trimmed = name.trim()
  if (trimmed === '') return lib
  return { ...lib, collections: [...lib.collections, { id, name: trimmed, order: [] }] }
}

export function collect(
  lib: ExcerptLibrary,
  collectionId: string,
  excerptId: string,
): ExcerptLibrary {
  return { ...lib, collections: addToCollection(lib.collections, collectionId, excerptId) }
}

export function moveWithin(
  lib: ExcerptLibrary,
  collectionId: string,
  excerptId: string,
  to: number,
): ExcerptLibrary {
  return {
    ...lib,
    collections: lib.collections.map((c) =>
      c.id === collectionId ? moveInCollection(c, excerptId, to) : c,
    ),
  }
}

export function rename(lib: ExcerptLibrary, collectionId: string, name: string): ExcerptLibrary {
  return {
    ...lib,
    collections: lib.collections.map((c) =>
      c.id === collectionId ? renameCollection(c, name) : c,
    ),
  }
}

export function removeCollection(lib: ExcerptLibrary, collectionId: string): ExcerptLibrary {
  return { ...lib, collections: deleteCollection(lib.collections, collectionId) }
}

export function counts(lib: ExcerptLibrary): Record<string, number> {
  return collectionCounts(lib.collections)
}

/** The export text and file name for a collection, with comments when asked. */
export function exportAs(
  lib: ExcerptLibrary,
  collectionId: string,
  options: ExportOptions,
): { name: string; text: string } | null {
  const collection = lib.collections.find((c) => c.id === collectionId)
  if (!collection) return null
  const items: ExportExcerpt[] = lib.excerpts.map((e) => ({
    excerpt: e.excerpt,
    comment: e.comment,
    tags: e.tags,
  }))
  return {
    name: exportFileName(collection, options.format),
    text: exportCollection(collection, items, options),
  }
}

/** The citation line for a stored excerpt, from its source and its own page label. */
export function citationOf(lib: ExcerptLibrary, stored: StoredExcerpt): CitationLine {
  const source = lib.sources.find((s) => s.id === stored.excerpt.docId)
  return citationLine({
    ...(source?.meta ?? {}),
    pageLabel: stored.excerpt.pageLabel ?? source?.meta.pageLabel ?? null,
  })
}

/** The fair-use note for a stored excerpt (shown when it is long, unless the reader hid it). */
export function lengthOf(stored: StoredExcerpt, hidden: boolean): LengthNote {
  return lengthNote(stored.excerpt.text, { hidden })
}
