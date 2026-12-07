/**
 * Literature notes and the card made from one (spec 18/06 RWF-006 and RWF-012).
 *
 * The Markdown template, the quote blocks and the card draft are built in
 * `@learning-hub/core/reading/literature-note` and `@learning-hub/core/reading/note-review`; this file
 * reads the source and its kept highlights, writes the note through the notes repo, and makes the one
 * card a note can carry.
 *
 * A literature note is a normal note (RWF-006 rule 5): it lives in `notes`, is editable and linkable
 * from anywhere, and records the source in its `fields` rather than in a table of its own. That is what
 * keeps it alive when the source is deleted (rule 4): the source id stops resolving, and the note says
 * the link is broken instead of disappearing with it.
 */
import { and, eq } from 'drizzle-orm'
import {
  citationChange,
  insertQuotes,
  literatureNoteFields,
  literatureNoteTemplate,
  LITERATURE_KIND,
  quotesFromHighlights,
  type CitationChange,
  type LiteratureQuote,
} from '@learning-hub/core/reading/literature-note'
import {
  noteCardDraft,
  type NoteCardDraft,
  type NoteCardRefusal,
} from '@learning-hub/core/reading/note-review'
import type { CiteFormat } from '@learning-hub/core/reading/cite'
import { getDb, type LearningHubDB } from '../client'
import { cards, decks, highlights, notes, sources } from '../schema'
import { createNote, getNoteDetail, updateNote } from './notes'

type Opts = { db?: LearningHubDB; now?: Date; workspaceId?: string }

export interface LiteratureNoteResult {
  noteId: number
  title: string
  fields: Record<string, string>
  /** Quotes written at creation, when the caller asked for them in the same action. */
  inserted: number
  skipped: number
  warnings: string[]
}

/** The highlights kept for a source, as the quotes a note inserts (kept = triaged 1). */
export function keptQuotesForSource(sourceId: number, opts: Opts = {}): LiteratureQuote[] {
  const db = opts.db ?? getDb()
  if (opts.workspaceId) {
    const source = db
      .select({ id: sources.id })
      .from(sources)
      .where(and(eq(sources.id, sourceId), eq(sources.workspaceId, opts.workspaceId)))
      .get()
    if (!source) return []
  }
  const rows = db
    .select()
    .from(highlights)
    .where(and(eq(highlights.sourceId, sourceId), eq(highlights.triaged, 1)))
    .all()
  return quotesFromHighlights(
    rows.map((row) => ({ highlightId: row.id, text: row.text, note: row.note })),
  )
}

/**
 * Create the one literature note for a source (RWF-006 rule 1). A source that already has one returns
 * that note instead of a second: "one note per source" is the feature, not a limit to warn about.
 * `insertHighlights` writes the kept quotes in the same action (rule 2).
 */
export function createLiteratureNoteForSource(
  sourceId: number,
  opts: Opts & { format?: CiteFormat; insertHighlights?: boolean } = {},
): LiteratureNoteResult | null {
  const db = opts.db ?? getDb()
  const sourceWhere = opts.workspaceId
    ? and(eq(sources.id, sourceId), eq(sources.workspaceId, opts.workspaceId))
    : eq(sources.id, sourceId)
  const source = db.select().from(sources).where(sourceWhere).all()[0]
  if (!source) return null

  const existing = literatureNoteForSource(sourceId, opts)
  if (existing) {
    return {
      noteId: existing.id,
      title: existing.title,
      fields: existing.fields ?? {},
      inserted: 0,
      skipped: 0,
      warnings: [],
    }
  }

  const draft = literatureNoteTemplate({
    source: { id: source.id, title: source.title, url: source.url, kind: source.kind },
    format: opts.format ?? 'plain',
    citedAt: opts.now ?? new Date(),
  })
  const fields = literatureNoteFields(draft)
  let content = draft.content
  let inserted = 0
  let skipped = 0
  if (opts.insertHighlights) {
    const quotes = keptQuotesForSource(sourceId, opts)
    const merged = insertQuotes(content, quotes, source.title)
    content = merged.content
    inserted = merged.inserted
    skipped = merged.skipped
  }
  const created = createNote(
    { workspaceId: opts.workspaceId ?? null },
    { title: draft.title, content, fields, status: 'resource' },
    { db },
  )
  return {
    noteId: created.note.id,
    title: created.note.title,
    fields,
    inserted,
    skipped,
    warnings: draft.warnings,
  }
}

/** The literature note a source already has, or null. One per source, found through `fields`. */
export function literatureNoteForSource(
  sourceId: number,
  opts: Opts = {},
): { id: number; title: string; fields: Record<string, string> | null } | null {
  const db = opts.db ?? getDb()
  if (opts.workspaceId) {
    const source = db
      .select({ id: sources.id })
      .from(sources)
      .where(and(eq(sources.id, sourceId), eq(sources.workspaceId, opts.workspaceId)))
      .get()
    if (!source) return null
  }
  const rows = db
    .select({ id: notes.id, title: notes.title, fields: notes.fields })
    .from(notes)
    .all()
  for (const row of rows) {
    const fields = (row.fields ?? null) as Record<string, string> | null
    if (!fields) continue
    if (fields.kind !== LITERATURE_KIND) continue
    if (fields.sourceId !== String(sourceId)) continue
    return { id: row.id, title: row.title, fields }
  }
  return null
}

/** The source id encoded in a literature note, without reading its content or children. */
export function literatureNoteSourceId(
  noteId: number,
  opts: { db?: LearningHubDB } = {},
): number | null {
  const db = opts.db ?? getDb()
  const row = db.select({ fields: notes.fields }).from(notes).where(eq(notes.id, noteId)).get()
  const fields = (row?.fields ?? {}) as Record<string, string>
  const sourceId = Number.parseInt(fields.sourceId ?? '', 10)
  return fields.kind === LITERATURE_KIND && Number.isInteger(sourceId) && sourceId > 0
    ? sourceId
    : null
}

export interface InsertQuotesResult {
  inserted: number
  skipped: number
  content: string
}

/**
 * RWF-006 rule 2: insert the kept highlights into an existing literature note in one action, under the
 * quotes heading. The note's other sections are left exactly as the person wrote them.
 */
export function insertKeptQuotesIntoNote(
  noteId: number,
  opts: Opts & { sourceId?: number; highlightIds?: readonly number[] } = {},
): InsertQuotesResult | null {
  const db = opts.db ?? getDb()
  if (opts.workspaceId && opts.sourceId === undefined) return null
  const requestedSourceId = opts.sourceId
  if (opts.workspaceId && requestedSourceId !== undefined) {
    const scopedSource = db
      .select({ id: sources.id })
      .from(sources)
      .where(and(eq(sources.id, requestedSourceId), eq(sources.workspaceId, opts.workspaceId)))
      .get()
    if (!scopedSource || literatureNoteSourceId(noteId, { db }) !== requestedSourceId) return null
  }
  const detail = getNoteDetail(noteId, { db })
  if (!detail) return null
  const fields = (detail.note.fields ?? {}) as Record<string, string>
  const linkedSourceId = Number.parseInt(fields.sourceId ?? '', 10)
  const sourceId = requestedSourceId ?? linkedSourceId
  if (
    !Number.isInteger(sourceId) ||
    sourceId <= 0 ||
    fields.kind !== LITERATURE_KIND ||
    linkedSourceId !== sourceId
  ) {
    return null
  }
  const sourceWhere = opts.workspaceId
    ? and(eq(sources.id, sourceId), eq(sources.workspaceId, opts.workspaceId))
    : eq(sources.id, sourceId)
  const source = db.select().from(sources).where(sourceWhere).all()[0]
  if (!source) return null
  const quotes = keptQuotesForSource(sourceId, {
    db,
    ...(opts.workspaceId ? { workspaceId: opts.workspaceId } : {}),
  }).filter((quote) => (opts.highlightIds ? opts.highlightIds.includes(quote.highlightId) : true))
  const merged = insertQuotes(detail.note.content, quotes, source.title)
  if (merged.inserted === 0) {
    return { inserted: 0, skipped: merged.skipped, content: detail.note.content }
  }
  updateNote({ workspaceId: opts.workspaceId ?? null }, noteId, { content: merged.content }, { db })
  return { inserted: merged.inserted, skipped: merged.skipped, content: merged.content }
}

/** RWF-006 rule 3: does the source's citation still match the line the note recorded? */
export function literatureCitationChange(noteId: number, opts: Opts = {}): CitationChange | null {
  const db = opts.db ?? getDb()
  const detail = getNoteDetail(noteId, { db })
  if (!detail) return null
  const fields = (detail.note.fields ?? {}) as Record<string, string>
  const sourceId = Number.parseInt(fields.sourceId ?? '', 10)
  const sourceWhere =
    opts.workspaceId && Number.isFinite(sourceId)
      ? and(eq(sources.id, sourceId), eq(sources.workspaceId, opts.workspaceId))
      : eq(sources.id, sourceId)
  const source = Number.isFinite(sourceId)
    ? db.select().from(sources).where(sourceWhere).all()[0]
    : undefined
  if (!source) return null
  const format: CiteFormat =
    fields.citationFormat === 'apa' || fields.citationFormat === 'mla'
      ? fields.citationFormat
      : 'plain'
  return citationChange({ citation: fields.citation ?? '' }, source, format)
}

export interface NoteCardResult {
  cardId: number | null
  draft: NoteCardDraft | null
  refusal: NoteCardRefusal | null
}

/**
 * RWF-012 rule 1 and 2: make the one card a note can carry. The card keeps the note's id and the
 * bullet its answer came from, so a review can link back to the note and, through it, the source. A
 * note that already has a card returns that card instead of a second one.
 */
export function createCardFromNote(
  noteId: number,
  deckId: number,
  opts: Opts = {},
): NoteCardResult | null {
  const db = opts.db ?? getDb()
  const detail = getNoteDetail(noteId, { db })
  if (!detail) return null
  const fields = (detail.note.fields ?? {}) as Record<string, string>
  const sourceId = Number.parseInt(fields.sourceId ?? '', 10)
  const built = noteCardDraft({
    id: detail.note.id,
    title: detail.note.title,
    bullets: detail.bullets.map((bullet) => ({ id: bullet.id, content: bullet.content })),
    sourceId: Number.isFinite(sourceId) ? sourceId : null,
  })
  if (!built.draft) return { cardId: null, draft: null, refusal: built.refusal }

  const existing = db
    .select({ id: cards.id })
    .from(cards)
    .where(and(eq(cards.noteId, noteId), eq(cards.source, built.draft.source)))
    .all()[0]
  if (existing) return { cardId: existing.id, draft: built.draft, refusal: null }

  const deck = db
    .select({ workspaceId: decks.workspaceId })
    .from(decks)
    .where(eq(decks.id, deckId))
    .get()

  const card = db
    .insert(cards)
    .values({
      deckId,
      workspaceId: deck?.workspaceId ?? null,
      noteId,
      bulletId: built.draft.bulletId,
      type: 'basic',
      content: { basic: { front: built.draft.front, back: built.draft.back } },
      tags: built.draft.tags,
      source: built.draft.source,
      due: (opts.now ?? new Date()).toISOString(),
    })
    .returning({ id: cards.id })
    .all()[0]
  return { cardId: card?.id ?? null, draft: built.draft, refusal: null }
}
