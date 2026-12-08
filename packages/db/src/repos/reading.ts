/**
 * Reading repository — incremental reading (SuperMemo / Wozniak 1999),
 * Readwise-style highlight resurfacing and spaced triage, and Robinson's SQ3R
 * active reading sessions (Robinson 1946).
 */
import { rowLimit } from '../limits'
import { and, asc, desc, eq, inArray, lte, sql, type SQL } from 'drizzle-orm'
import {
  extractHighlightReport,
  highlightSnoozeUntil,
  nextFragment,
  resurfaceHighlights,
  resurfaceSeen,
  triageUpdate,
  type HighlightRow as CoreHighlightRow,
} from '@learning-hub/core/reading'
import { extractSurveyHeadings } from '@learning-hub/core/ingest'
import { type HighlightTriage, type SourceKind } from '@learning-hub/core/types'
import {
  appendLogLine,
  buildLogLine,
  trimToCap,
  HISTORY_CAP_BYTES,
  type AnnotationLogField,
} from '@learning-hub/core/history/annotation-log'
import {
  decideRestore,
  highlightTombstoneKey,
  trashExpiry,
  type RestoreRefusal,
} from '@learning-hub/core/history/highlight-trash'
import { rankLibraryTitles } from '@learning-hub/core/reading/book-search'
import { pendingKeyChangeTombstone, pendingTombstone } from '../sync'
import { recordDeletionTombstone } from './sync-meta'
import { getDb, type LearningHubDB } from '../client'
import {
  annotationLog,
  cards,
  decks,
  highlights,
  highlightTrash,
  sources,
  sq3rSessions,
  type AnnotationLogRow,
  type HighlightTrashRow,
  type Sq3rQuestionItem,
} from '../schema'
import { withTransaction } from '../transaction'
import { countWords } from '@learning-hub/core/word-count'
import { LOCAL_WORKSPACE_ID } from './plans-usage'
import { installScopeMatches, installScopeValueMatches } from './install-scope'
import { trashSource } from './source-trash'

export type SourceRow = typeof sources.$inferSelect
export type HighlightRow = typeof highlights.$inferSelect
export type Sq3rSessionRow = typeof sq3rSessions.$inferSelect
export type { HighlightTriage, SourceKind }

/**
 * The workspace a source read or write acts in.
 *
 * Required, not optional, and that is the point: a source is read and written through the same
 * scope, so no caller can filter one call and forget the next. The compiler asks every call site
 * for the workspace, and the one rule that answers it is `sourcesWorkspace`
 * (apps/web/src/server/handlers/reading/_workspace.ts, 623's exam rule: a pin wins, the unpinned
 * install owner gets 'local', anyone else is refused). The local-first callers that have no
 * workspace of their own (the CLI and MCP learning-path commands) pass LOCAL_WORKSPACE_ID, which
 * is the workspace their rows are written to.
 */
export interface SourceWorkspaceOptions {
  workspaceId: string | null
  db?: LearningHubDB
}

export interface CreateSourceInput {
  title: string
  content: string
  kind?: SourceKind
  url?: string | null
  priority?: number
  position?: number
  status?: string
  addedAt?: string
  lastReadAt?: string | null
  /** The workspace the source belongs to. Omitted means the install's own, 'local'. */
  workspaceId?: string | null
}

export interface PatchSourceInput {
  title?: string
  content?: string
  url?: string | null
  position?: number
  /** Exact word offset the next chunk starts at (migration 514). */
  positionWord?: number | null
  priority?: number
  status?: string
  lastReadAt?: string | null
}

export interface SourceDetail {
  source: SourceRow
  highlights: HighlightRow[]
  fragment: ReturnType<typeof nextFragment>
}

export interface ResurfacedHighlight extends CoreHighlightRow {
  sourceTitle: string | null
}

export interface UpsertSq3rSessionInput {
  surveyHeadings?: string[]
  questions?: Sq3rQuestionItem[]
  reciteNotes?: string
  completedSteps?: string[]
}

export type ConvertSq3rCardsResult =
  | { success: true; createdCards: number; deckId: number; session: Sq3rSessionRow }
  | { success: false; error: 'source_not_found' | 'session_not_found' | 'deck_not_found' }

/**
 * List sources ordered by priority descending (SuperMemo 0-100 queue).
 */
export function listSources(
  opts: SourceWorkspaceOptions & { status?: 'queued' | 'reading' | 'done'; limit?: number },
): SourceRow[] {
  const db = opts.db ?? getDb()
  const limit = opts.limit ?? 200
  const filters: SQL[] = [installScopeMatches(sources.workspaceId, opts.workspaceId)]
  if (opts.status) filters.push(eq(sources.status, opts.status))
  return db
    .select()
    .from(sources)
    .where(and(...filters))
    .orderBy(desc(sources.priority))
    .limit(rowLimit(limit))
    .all()
}

/** Source-title-only paging. Offset pages are not a consistent snapshot. */
export interface SourceLibraryScope extends SourceWorkspaceOptions {
  query?: string
  kind?: string
  status?: string
  limit?: number
  offset?: number
}
export function listSourceLibrary(opts: SourceLibraryScope) {
  // A required scope, enforced at runtime as well as in the type: `{}` is the widest query, and no
  // workflow type-checks a head, so a caller that forgets the argument would read everything
  // (#4467, #4981, #5113).
  if (opts === undefined) {
    throw new TypeError('listSourceLibrary needs a scope: omitting it is the widest query')
  }
  const db = opts.db ?? getDb()
  const limit = Math.max(1, rowLimit(opts.limit ?? 24, 24, 100))
  const offset = rowLimit(opts.offset ?? 0, 0, 100000)
  const query = (opts.query ?? '').trim().slice(0, 200)
  const filters: SQL[] = [installScopeMatches(sources.workspaceId, opts.workspaceId)]
  if (opts.kind && opts.kind !== 'all') filters.push(eq(sources.kind, opts.kind as SourceKind))
  if (opts.status && opts.status !== 'all') filters.push(eq(sources.status, opts.status))
  if (query) {
    // A search is ranked, so the order cannot come from the table: titles are read (id, title, priority only),
    // ranked with the Arabic fold, and the page is cut from the ranked ids. Rows are then read by id, in that order.
    const titles = db
      .select({ id: sources.id, title: sources.title, priority: sources.priority })
      .from(sources)
      .where(and(...filters))
      .all()
    const ranked = rankLibraryTitles(titles, query)
    const pageIds = ranked.slice(offset, offset + limit).map((row) => row.id)
    const byId = new Map(
      (pageIds.length === 0
        ? []
        : db.select().from(sources).where(inArray(sources.id, pageIds)).all()
      ).map((row) => [row.id, row] as const),
    )
    const hasMore = ranked.length > offset + limit
    return {
      sources: pageIds.flatMap((id) => byId.get(id) ?? []),
      hasMore,
      nextOffset: hasMore ? offset + limit : null,
    }
  }
  const rows = db
    .select()
    .from(sources)
    .where(and(...filters))
    .orderBy(desc(sources.priority), desc(sources.id))
    .limit(limit + 1)
    .offset(offset)
    .all()
  const hasMore = rows.length > limit
  return { sources: rows.slice(0, limit), hasMore, nextOffset: hasMore ? offset + limit : null }
}

/**
 * The shelf's projection: the columns a list renders, plus the stored word count, and never the body.
 *
 * `listSourceLibrary` answers with whole rows because the reader needs the text; a shelf of a hundred
 * titles does not, and shipping a hundred document bodies to draw them is what #5806 measured. The
 * count comes from `sources.word_count` (migration 762), maintained where the body is written, so the
 * body is not read at all on this path.
 */
export interface SourceShelfRow {
  id: number
  kind: SourceKind
  title: string
  url: string | null
  priority: number
  position: number
  positionWord: number | null
  status: string
  addedAt: string
  lastReadAt: string | null
  wordCount: number | null
}

const shelfColumns = {
  id: sources.id,
  kind: sources.kind,
  title: sources.title,
  url: sources.url,
  priority: sources.priority,
  position: sources.position,
  positionWord: sources.positionWord,
  status: sources.status,
  addedAt: sources.addedAt,
  lastReadAt: sources.lastReadAt,
  wordCount: sources.wordCount,
} as const

export function listSourceShelf(opts: SourceLibraryScope): {
  sources: SourceShelfRow[]
  hasMore: boolean
  nextOffset: number | null
} {
  const db = opts.db ?? getDb()
  const limit = Math.max(1, rowLimit(opts.limit ?? 24, 24, 100))
  const offset = rowLimit(opts.offset ?? 0, 0, 100000)
  const query = (opts.query ?? '').trim().slice(0, 200)
  const filters: SQL[] = [installScopeMatches(sources.workspaceId, opts.workspaceId)]
  if (opts.kind && opts.kind !== 'all') filters.push(eq(sources.kind, opts.kind as SourceKind))
  if (opts.status && opts.status !== 'all') filters.push(eq(sources.status, opts.status))

  if (query) {
    const titles = db
      .select({ id: sources.id, title: sources.title, priority: sources.priority })
      .from(sources)
      .where(and(...filters))
      .all()
    const ranked = rankLibraryTitles(titles, query)
    const pageIds = ranked.slice(offset, offset + limit).map((row) => row.id)
    const byId = new Map(
      (pageIds.length === 0
        ? []
        : db.select(shelfColumns).from(sources).where(inArray(sources.id, pageIds)).all()
      ).map((row) => [row.id, row] as const),
    )
    const hasMore = ranked.length > offset + limit
    return {
      sources: pageIds.flatMap((id) => byId.get(id) ?? []),
      hasMore,
      nextOffset: hasMore ? offset + limit : null,
    }
  }

  const rows = db
    .select(shelfColumns)
    .from(sources)
    .where(and(...filters))
    .orderBy(desc(sources.priority), desc(sources.id))
    .limit(limit + 1)
    .offset(offset)
    .all()
  const hasMore = rows.length > limit
  return { sources: rows.slice(0, limit), hasMore, nextOffset: hasMore ? offset + limit : null }
}

/**
 * The workspace a source row belongs to, by id, and nothing else.
 *
 * The door needs to know which workspace a row is in before it can name a workspace to the scoped
 * reads: `getSource` takes the workspace as a required argument, so it cannot answer "which one is
 * this". This returns the id's workspace and never its content, and it is the one read here that is
 * not scoped - it exists so that every other read can be.
 */
export function sourceWorkspaceOf(id: number, opts: { db?: LearningHubDB } = {}): string | null {
  const db = opts.db ?? getDb()
  const row = db
    .select({ workspaceId: sources.workspaceId })
    .from(sources)
    .where(eq(sources.id, id))
    .limit(1)
    .get()
  return row?.workspaceId ?? null
}

/**
 * The workspace a highlight belongs to, read through its source (#8164).
 *
 * `highlights` carries no workspace column: the row's scope is the source it hangs off. This is the
 * sibling of {@link sourceWorkspaceOf} for a highlight id, so a by-id operation can be tied to the
 * caller's workspace instead of trusting the id.
 */
export function highlightSourceWorkspace(
  highlightId: number,
  opts: { db?: LearningHubDB } = {},
): string | null {
  const db = opts.db ?? getDb()
  const row = db
    .select({ sourceId: highlights.sourceId })
    .from(highlights)
    .where(eq(highlights.id, highlightId))
    .limit(1)
    .get()
  if (!row) return null
  return sourceWorkspaceOf(row.sourceId, { db })
}

export function getSource(id: number, opts: SourceWorkspaceOptions): SourceRow | null {
  const db = opts.db ?? getDb()
  const [row] = db
    .select()
    .from(sources)
    .where(and(eq(sources.id, id), installScopeMatches(sources.workspaceId, opts.workspaceId)))
    .limit(1)
    .all()
  return row ?? null
}

/**
 * Fetch source detail including child highlights and the next readable fragment.
 */
export function getSourceDetail(
  id: number,
  opts: SourceWorkspaceOptions & { fragmentLength?: number },
): SourceDetail | null {
  const db = opts.db ?? getDb()
  const source = getSource(id, opts)
  if (!source) return null

  const rows = db.select().from(highlights).where(eq(highlights.sourceId, id)).all()
  const fragment = nextFragment(source, opts.fragmentLength ?? 800)

  return {
    source,
    highlights: rows,
    fragment,
  }
}

/**
 * Insert a new reading source.
 */
export function createSource(
  input: CreateSourceInput,
  opts: { db?: LearningHubDB } = {},
): SourceRow {
  const db = opts.db ?? getDb()
  const [created] = db
    .insert(sources)
    .values({
      title: input.title,
      content: input.content,
      // The count the shelf reads, kept where the text arrives so a list read never needs the body.
      wordCount: countWords(input.content),
      kind: input.kind ?? 'paste',
      url: input.url ?? null,
      priority: input.priority ?? 50,
      position: input.position ?? 0,
      // A source that arrives at the end is finished, whoever put it there: the position save in
      // `updateSource` records the same state when a reader reaches 100, so an import and a
      // finished read agree in the data instead of the import reading as progress nobody made
      // (#3175). `lastReadAt` stays null, because nobody has opened it.
      status: input.status ?? ((input.position ?? 0) >= 100 ? 'done' : 'queued'),
      addedAt: input.addedAt ?? new Date().toISOString(),
      lastReadAt: input.lastReadAt ?? null,
      workspaceId: input.workspaceId ?? LOCAL_WORKSPACE_ID,
    })
    .returning()
    .all()

  return created!
}

/**
 * Update an existing source's reading position, priority, or status.
 * Position updates automatically update lastReadAt and transition status
 * ('queued' -> 'reading' when position > 0, or -> 'done' when position >= 100).
 */
export function updateSource(
  id: number,
  patch: PatchSourceInput,
  opts: SourceWorkspaceOptions & { now?: Date },
): SourceRow | null {
  const db = opts.db ?? getDb()
  const source = getSource(id, opts)
  if (!source) return null

  const now = (opts.now ?? new Date()).toISOString()
  const values: Partial<typeof sources.$inferInsert> = {}

  if (patch.title !== undefined) values.title = patch.title
  if (patch.content !== undefined) {
    values.content = patch.content
    // The body changed, so the stored length is stale until it is recounted here.
    values.wordCount = countWords(patch.content)
  }
  if (patch.url !== undefined) values.url = patch.url

  if (patch.position !== undefined) {
    values.position = Math.round(patch.position)
    // The exact offset beats the rounded percent on the next read; a save without one clears a
    // stale offset so the percent is not overridden by an older word position.
    values.positionWord =
      patch.positionWord != null && Number.isInteger(patch.positionWord) && patch.positionWord >= 0
        ? patch.positionWord
        : null
    values.lastReadAt = now
    if (values.position >= 100) {
      values.status = 'done'
    } else if (source.status === 'queued') {
      values.status = 'reading'
    }
  }

  // A save that carries only the exact offset (the reader autosaves it while scrolling, without
  // recomputing a percent) must still land; the percent stays as it was and the offset wins on the
  // next read anyway.
  if (patch.position === undefined && patch.positionWord !== undefined) {
    values.positionWord =
      patch.positionWord != null && Number.isInteger(patch.positionWord) && patch.positionWord >= 0
        ? patch.positionWord
        : null
    values.lastReadAt = now
  }

  if (patch.priority !== undefined) {
    values.priority = Math.round(patch.priority)
  }

  if (patch.status !== undefined) {
    values.status = patch.status
  }

  if (patch.lastReadAt !== undefined) {
    values.lastReadAt = patch.lastReadAt
  }

  const commitKeyChange = pendingKeyChangeTombstone('sources', id, db.$client)
  const [updated] = db
    .update(sources)
    .set(values)
    .where(and(eq(sources.id, id), installScopeMatches(sources.workspaceId, opts.workspaceId)))
    .returning()
    .all()
  if (updated) commitKeyChange()
  return updated ?? null
}

/**
 * Delete a reading source the way the app deletes it: the source and everything it held (highlights
 * with their card links, SQ3R sessions, book chapters and pages) go to the source trash for 30 days
 * (`restoreSource`), and the permanent sync tombstone is recorded. Returns false for an unknown id.
 */
export function deleteSource(id: number, opts: SourceWorkspaceOptions & { now?: Date }): boolean {
  return trashSource(id, opts) !== null
}

/**
 * List highlights with optional sourceId filter.
 */
export function listHighlights(
  opts: {
    sourceId?: number
    /** The caller's workspace (#8164): the rows are filtered through their source, in SQL. */
    workspaceId?: string | null
    db?: LearningHubDB
  } = {},
): HighlightRow[] {
  const db = opts.db ?? getDb()
  // A present scope is enforced, `null` included: `null` is the install's own rows, which
  // `installScopeMatches` already matches under either spelling. A truthiness test here would have
  // turned the install scope into no filter at all once the writers answer `null` (#8304).
  if (opts.workspaceId !== undefined) {
    const filters: SQL[] = [installScopeMatches(sources.workspaceId, opts.workspaceId)]
    if (opts.sourceId) filters.push(eq(highlights.sourceId, opts.sourceId))
    return db
      .select({ row: highlights })
      .from(highlights)
      .innerJoin(sources, eq(sources.id, highlights.sourceId))
      .where(and(...filters))
      .all()
      .map((joined) => joined.row)
  }
  if (opts.sourceId) {
    return db.select().from(highlights).where(eq(highlights.sourceId, opts.sourceId)).all()
  }
  return db.select().from(highlights).all()
}

/**
 * Resurface highlights using Readwise-style power decay without mutating strength.
 * Passive read: strength/lastReviewedAt are NOT touched (Rule: no hidden mutations).
 */
export function resurfaceHighlightsQuery(
  opts: SourceWorkspaceOptions & { limit?: number; now?: Date },
): ResurfacedHighlight[] {
  const db = opts.db ?? getDb()
  // A highlight has no workspace column of its own, so the join to its source is what keeps two
  // workspaces apart: here, and in the title lookup below.
  const rows = db
    .select({ highlight: highlights })
    .from(highlights)
    .innerJoin(sources, eq(sources.id, highlights.sourceId))
    .where(installScopeMatches(sources.workspaceId, opts.workspaceId))
    .all()
    .map((row) => row.highlight)
  const limit = opts.limit ?? 10
  const now = opts.now ?? new Date()

  const resurfaced = resurfaceHighlights(rows as CoreHighlightRow[], now, limit)
  return resurfaced.map((h) => {
    const [src] = db
      .select({ title: sources.title })
      .from(sources)
      .where(and(eq(sources.id, h.sourceId), installScopeMatches(sources.workspaceId, opts.workspaceId)))
      .limit(1)
      .all()
    return {
      ...h,
      sourceTitle: src?.title ?? null,
    }
  })
}

/**
 * Explicitly promote strength for resurfaced highlights marked as seen by the user.
 */
export function markHighlightsSeen(
  seenIds: number[],
  opts: { now?: Date; db?: LearningHubDB } = {},
): number[] {
  const db = opts.db ?? getDb()
  if (seenIds.length === 0) return []

  const rows = db.select().from(highlights).where(inArray(highlights.id, seenIds)).all()
  const now = opts.now ?? new Date()
  const updated: number[] = []

  for (const h of rows) {
    const update = resurfaceSeen(h as CoreHighlightRow, now)
    db.update(highlights).set(update).where(eq(highlights.id, h.id)).run()
    updated.push(h.id)
  }

  return updated
}

/**
 * Create highlight candidates extracted from a source text.
 */
export function createHighlightCandidates(
  sourceId: number,
  candidates: string[],
  opts: { db?: LearningHubDB } = {},
): HighlightRow[] {
  return withTransaction((tx) => {
    const created: HighlightRow[] = []
    for (const text of candidates) {
      const [row] = tx
        .insert(highlights)
        .values({
          sourceId,
          text,
          strength: 0.5,
          triaged: 0 as HighlightTriage,
        })
        .returning()
        .all()
      if (row) {
        created.push(row)
        writeLog(tx, row, 'created', new Date())
      }
    }
    return created
  }, opts.db)
}

/**
 * Extract candidates from a text and save the new ones. A candidate the source already has as a
 * highlight (same text, or containing it) is skipped, so a second extraction of the same source
 * creates no repeated rows (HRS-003 rule 13). Returns the counts the UI shows ("N new, M already
 * saved") and whether the language only got the basic suggestions.
 */
export function extractAndSaveHighlights(
  sourceId: number,
  text: string,
  max: number,
  opts: { db?: LearningHubDB } = {},
): { rows: HighlightRow[]; candidates: string[]; alreadySaved: number; basic: boolean } {
  const db = opts.db ?? getDb()
  const existing = db
    .select({ text: highlights.text })
    .from(highlights)
    .where(eq(highlights.sourceId, sourceId))
    .all()
    .map((r) => r.text)
  // Main's extractor picks the candidates (English and Arabic cues); a candidate the source already
  // has as a highlight, the same text or containing it, is skipped here (HRS-003 rule 13).
  const known = existing.map((e) => e.replace(/\s+/g, ' ').trim()).filter(Boolean)
  const picked = extractHighlightReport(text, max).candidates
  const fresh = picked.filter((c) => !known.some((k) => c === k || c.includes(k)))
  const rows = createHighlightCandidates(sourceId, fresh, { db })
  return {
    rows,
    candidates: fresh,
    alreadySaved: picked.length - fresh.length,
    basic: false,
  }
}

/**
 * Triage a highlight (keep or discard) and update its strength / review timestamp.
 */
export function triageHighlight(
  id: number,
  action: 'keep' | 'discard',
  opts: { now?: Date; db?: LearningHubDB } = {},
): { id: number; triaged: HighlightTriage; strength: number } | null {
  const db = opts.db ?? getDb()
  const [row] = db.select().from(highlights).where(eq(highlights.id, id)).limit(1).all()
  if (!row) return null

  const now = opts.now ?? new Date()
  const update = triageUpdate(row as CoreHighlightRow, action, now)
  db.update(highlights).set(update).where(eq(highlights.id, id)).run()

  return { id, triaged: update.triaged, strength: update.strength }
}

/**
 * Add one highlight by hand (the user typed or pasted it) with an optional
 * note and an optional link to an existing card. A manual highlight starts
 * kept (triaged = 1) because the user chose it. Returns null when the source
 * or the card does not exist. No migration: highlights.note and
 * highlights.card_id are existing columns.
 */
export function createManualHighlight(
  input: { sourceId: number; text: string; note?: string | null; cardId?: number | null },
  opts: SourceWorkspaceOptions,
): HighlightRow | null {
  const db = opts.db ?? getDb()
  const text = input.text.trim()
  if (!text) return null
  // The source is checked in the caller's workspace: a highlight is a write against it, and a
  // foreign source must be as absent here as it is on a read.
  const [source] = db
    .select()
    .from(sources)
    .where(and(eq(sources.id, input.sourceId), installScopeMatches(sources.workspaceId, opts.workspaceId)))
    .limit(1)
    .all()
  if (!source) return null
  if (input.cardId != null && !cardExists(db, input.cardId)) return null
  const [row] = db
    .insert(highlights)
    .values({
      sourceId: input.sourceId,
      text,
      note: input.note?.trim() || null,
      cardId: input.cardId ?? null,
      strength: 0.5,
      triaged: 1 as HighlightTriage,
    })
    .returning()
    .all()
  if (row) writeLog(db, row, 'created', new Date())
  return row ?? null
}

function cardExists(db: LearningHubDB, id: number): boolean {
  return db.select({ id: cards.id }).from(cards).where(eq(cards.id, id)).limit(1).all().length > 0
}

/**
 * Link a highlight to a card (or clear the link with cardId = null) and/or set
 * its note (null clears it). Fields left undefined are untouched.
 * Returns 'not-found' for an unknown highlight and 'no-card' for an unknown card.
 */
export function updateHighlightLink(
  id: number,
  patch: { cardId?: number | null; note?: string | null },
  opts: { db?: LearningHubDB } = {},
): HighlightRow | 'not-found' | 'no-card' {
  const db = opts.db ?? getDb()
  const [row] = db.select().from(highlights).where(eq(highlights.id, id)).limit(1).all()
  if (!row) return 'not-found'
  const set: { cardId?: number | null; note?: string | null } = {}
  if (patch.cardId !== undefined) {
    if (patch.cardId !== null && !cardExists(db, patch.cardId)) return 'no-card'
    set.cardId = patch.cardId
  }
  if (patch.note !== undefined) set.note = patch.note?.trim() || null
  if (Object.keys(set).length === 0) return row
  const [next] = db.update(highlights).set(set).where(eq(highlights.id, id)).returning().all()
  // A note edit writes one log line with the text before and after (VRS-001); a link change alone
  // writes nothing.
  if (next && patch.note !== undefined) {
    writeLog(db, next, 'note', new Date(), { before: row.note, after: next.note })
  }
  return next ?? row
}

/** Snooze a highlight for 7, 30 or 90 days. Null for any other length. 'not-found' for an unknown id. */
export function snoozeHighlight(
  id: number,
  days: number,
  opts: { now?: Date; db?: LearningHubDB } = {},
): HighlightRow | 'not-found' | 'bad-days' {
  const db = opts.db ?? getDb()
  const until = highlightSnoozeUntil(opts.now ?? new Date(), days)
  if (!until) return 'bad-days'
  const [next] = db
    .update(highlights)
    .set({ snoozedUntil: until })
    .where(eq(highlights.id, id))
    .returning()
    .all()
  return next ?? 'not-found'
}

// ─── Annotation history: change log and 30 day trash (spec 18.51) ───────────

type DbOrTx = Pick<LearningHubDB, 'select' | 'insert' | 'delete' | 'update'>

/**
 * Write one change log line for a highlight, drop the oldest beyond 50 for that highlight, then
 * apply the 5 MB cap for the source (oldest lines first). A note edit with the same text writes
 * nothing.
 */
function writeLog(
  db: DbOrTx,
  row: Pick<HighlightRow, 'id' | 'sourceId' | 'text'>,
  field: AnnotationLogField,
  at: Date,
  note?: { before: string | null; after: string | null },
): void {
  const line = buildLogLine({
    annotationId: row.id,
    at,
    field,
    textLength: row.text.length,
    before: note?.before,
    after: note?.after,
  })
  if (!line) return
  db.insert(annotationLog)
    .values({
      annotationId: line.annotationId,
      sourceId: row.sourceId,
      at: line.at,
      field: line.field,
      before: line.before,
      after: line.after,
      size: line.size,
    })
    .run()
  const mine = db
    .select()
    .from(annotationLog)
    .where(eq(annotationLog.annotationId, row.id))
    .orderBy(asc(annotationLog.id))
    .all()
  const { dropped } = appendLogLine(mine.slice(0, -1).map(toLine), toLine(mine[mine.length - 1]!))
  if (dropped > 0) {
    db.delete(annotationLog)
      .where(
        inArray(
          annotationLog.id,
          mine.slice(0, dropped).map((r) => r.id),
        ),
      )
      .run()
  }
  // Per source cap.
  const all = db
    .select()
    .from(annotationLog)
    .where(eq(annotationLog.sourceId, row.sourceId))
    .orderBy(asc(annotationLog.id))
    .all()
  const trimmed = trimToCap(all.map(toLine), HISTORY_CAP_BYTES)
  if (trimmed.removed > 0) {
    db.delete(annotationLog)
      .where(
        inArray(
          annotationLog.id,
          all.slice(0, trimmed.removed).map((r) => r.id),
        ),
      )
      .run()
  }
}

const toLine = (r: AnnotationLogRow) => ({
  annotationId: r.annotationId,
  at: r.at,
  field: r.field as AnnotationLogField,
  before: r.before,
  after: r.after,
  size: r.size,
})

/** The change log of one highlight, oldest first. */
export function listAnnotationLog(
  highlightId: number,
  opts: { workspaceId?: string | null; db?: LearningHubDB } = {},
): AnnotationLogRow[] {
  const db = opts.db ?? getDb()
  // A change log is about one highlight, so its scope is that highlight's source (#8164): a
  // highlight in another workspace answers nothing rather than its history.
  // A scope that is present is a scope that is enforced, `null` included: `null` is the install's
  // own rows, so a highlight in a tenant workspace answers nothing to it. Asking the value predicate
  // rather than `!==` is what keeps that true once the writers answer `null` (#8304).
  if (
    opts.workspaceId !== undefined &&
    !installScopeValueMatches(highlightSourceWorkspace(highlightId, { db }), opts.workspaceId)
  ) {
    return []
  }
  return db
    .select()
    .from(annotationLog)
    .where(eq(annotationLog.annotationId, highlightId))
    .orderBy(asc(annotationLog.id))
    .all()
}

/**
 * Delete a highlight the way the app deletes it: a permanent sync tombstone (so the merge keeps it
 * deleted), the whole row in the trash for 30 days, and a log line. Returns the trash row, or null
 * for an unknown highlight.
 */
export function deleteHighlight(
  id: number,
  opts: { now?: Date; db?: LearningHubDB } = {},
): HighlightTrashRow | null {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date()
  const [row] = db.select().from(highlights).where(eq(highlights.id, id)).limit(1).all()
  if (!row) return null
  const trash = withTransaction((tx) => {
    const [t] = tx
      .insert(highlightTrash)
      .values({
        sourceId: row.sourceId,
        rowJson: JSON.stringify(row),
        deletedAt: now.toISOString(),
        expiresAt: trashExpiry(now),
      })
      .returning()
      .all()
    writeLog(tx, row, 'deleted', now)
    tx.delete(highlights).where(eq(highlights.id, id)).run()
    return t ?? null
  }, opts.db)
  recordDeletionTombstone('highlights', highlightTombstoneKey(row.sourceId, row.text), db.$client)
  return trash
}

/** The trash, newest first. Expired rows are not listed. */
export function listHighlightTrash(
  opts: { now?: Date; workspaceId?: string | null; db?: LearningHubDB } = {},
): HighlightTrashRow[] {
  const db = opts.db ?? getDb()
  const now = (opts.now ?? new Date()).toISOString()
  const window = sql`${highlightTrash.expiresAt} > ${now}`
  // The trash keeps the whole row, notes included, so an unscoped listing is a read across
  // workspaces (#8164). The row's source is its scope, the same as a live highlight's.
  // A present scope is enforced, `null` included: `null` is the install's own rows, which
  // `installScopeMatches` already matches under either spelling. A truthiness test here would have
  // turned the install scope into no filter at all once the writers answer `null` (#8304).
  if (opts.workspaceId !== undefined) {
    return db
      .select({ row: highlightTrash })
      .from(highlightTrash)
      .innerJoin(sources, eq(sources.id, highlightTrash.sourceId))
      .where(and(window, installScopeMatches(sources.workspaceId, opts.workspaceId)))
      .orderBy(desc(highlightTrash.id))
      .all()
      .map((joined) => joined.row)
  }
  return db
    .select()
    .from(highlightTrash)
    .where(window)
    .orderBy(desc(highlightTrash.id))
    .all()
}

/**
 * Put a trashed highlight back. The sync tombstone is removed first, then the row is inserted with
 * its old id and values, so the next merge keeps it. Refused with a named reason when the entry is
 * gone or expired, the source is gone, or a highlight with the same text already exists.
 */
/**
 * The same restore, for a caller that has a workspace in hand: the trash entry names a highlight, the
 * highlight names a source, and the source names a workspace. When that workspace is not the caller's,
 * the answer is the refusal a missing entry gets, because an entry they cannot see and an entry that is
 * not there are the same thing to them (#7779).
 */
export function restoreHighlightInWorkspace(
  trashId: number,
  workspaceId: string | null,
  opts: { now?: Date; db?: LearningHubDB } = {},
): { ok: true; highlight: HighlightRow } | { ok: false; reason: RestoreRefusal } {
  const db = opts.db ?? getDb()
  const [entry] = db.select().from(highlightTrash).where(eq(highlightTrash.id, trashId)).all()
  if (!entry) return { ok: false, reason: 'not-found' }
  let parsed: HighlightRow | null = null
  try {
    parsed = JSON.parse(entry.rowJson) as HighlightRow
  } catch {
    parsed = null
  }
  const owner = parsed === null ? null : sourceWorkspaceOf(parsed.sourceId, { db })
  if (owner !== workspaceId) return { ok: false, reason: 'not-found' }
  return restoreHighlight(trashId, opts)
}

export function restoreHighlight(
  trashId: number,
  opts: { now?: Date; db?: LearningHubDB } = {},
): { ok: true; highlight: HighlightRow } | { ok: false; reason: RestoreRefusal } {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date()
  const [entry] = db.select().from(highlightTrash).where(eq(highlightTrash.id, trashId)).all()
  const parsed = entry ? (JSON.parse(entry.rowJson) as HighlightRow) : null
  const sourceExists = parsed
    ? db.select({ id: sources.id }).from(sources).where(eq(sources.id, parsed.sourceId)).all()
        .length > 0
    : false
  const duplicateExists = parsed
    ? db
        .select({ id: highlights.id })
        .from(highlights)
        .where(and(eq(highlights.sourceId, parsed.sourceId), eq(highlights.text, parsed.text)))
        .all().length > 0
    : false
  const decision = decideRestore({ entry: entry ?? null, now, sourceExists, duplicateExists })
  if (!decision.ok || !parsed || !entry) {
    return { ok: false, reason: decision.ok ? 'not-found' : decision.reason }
  }
  const restored = withTransaction((tx) => {
    // The tombstone goes first: a merge that still saw it would delete the row again.
    db.$client
      .prepare(`DELETE FROM "sync_tombstones" WHERE table_name = ? AND record_key = ?`)
      .run('highlights', highlightTombstoneKey(parsed.sourceId, parsed.text))
    const id = parsed.id
    const idFree = tx
      .select({ id: highlights.id })
      .from(highlights)
      .where(eq(highlights.id, id))
      .all()
    const [row] = tx
      .insert(highlights)
      .values({ ...parsed, id: idFree.length === 0 ? id : undefined })
      .returning()
      .all()
    tx.delete(highlightTrash).where(eq(highlightTrash.id, trashId)).run()
    if (row) writeLog(tx, row, 'restored', now)
    return row
  }, opts.db)
  if (!restored) return { ok: false, reason: 'not-found' }
  return { ok: true, highlight: restored }
}

/** Remove expired trash rows. Tombstones are never touched. Returns how many rows went. */
export function purgeHighlightTrash(opts: { now?: Date; db?: LearningHubDB } = {}): number {
  const db = opts.db ?? getDb()
  const now = (opts.now ?? new Date()).toISOString()
  const res = db.delete(highlightTrash).where(lte(highlightTrash.expiresAt, now)).run()
  return res.changes ?? 0
}

/**
 * Get or create an SQ3R guided study session for a source.
 * Automatically generates survey headings from Markdown/content if session is newly created.
 */
export function getOrCreateSq3rSession(
  sourceId: number,
  opts: SourceWorkspaceOptions & { now?: Date },
): Sq3rSessionRow | null {
  const db = opts.db ?? getDb()
  const source = getSource(sourceId, opts)
  if (!source) return null

  const [existing] = db
    .select()
    .from(sq3rSessions)
    .where(eq(sq3rSessions.sourceId, sourceId))
    .limit(1)
    .all()

  if (existing) return existing

  const now = (opts.now ?? new Date()).toISOString()
  const autoHeadings = extractSurveyHeadings(source.content, 15)

  const [created] = db
    .insert(sq3rSessions)
    .values({
      sourceId,
      surveyHeadings: autoHeadings,
      questions: [],
      reciteNotes: '',
      completedSteps: [],
      updatedAt: now,
    })
    .returning()
    .all()

  return created ?? null
}

/**
 * Upsert an SQ3R session with survey headings, questions, recite notes, or completed steps.
 */
export function upsertSq3rSession(
  sourceId: number,
  input: UpsertSq3rSessionInput,
  opts: SourceWorkspaceOptions & { now?: Date },
): Sq3rSessionRow | null {
  const db = opts.db ?? getDb()
  const source = getSource(sourceId, opts)
  if (!source) return null

  const now = (opts.now ?? new Date()).toISOString()

  return withTransaction((tx) => {
    const existing = tx.select().from(sq3rSessions).where(eq(sq3rSessions.sourceId, sourceId)).get()

    if (!existing) {
      const [created] = tx
        .insert(sq3rSessions)
        .values({
          sourceId,
          surveyHeadings: input.surveyHeadings ?? extractSurveyHeadings(source.content, 15),
          questions: input.questions ?? [],
          reciteNotes: input.reciteNotes ?? '',
          completedSteps: input.completedSteps ?? [],
          updatedAt: now,
        })
        .returning()
        .all()
      return created ?? null
    }

    const [updated] = tx
      .update(sq3rSessions)
      .set({
        ...(input.surveyHeadings !== undefined ? { surveyHeadings: input.surveyHeadings } : {}),
        ...(input.questions !== undefined ? { questions: input.questions } : {}),
        ...(input.reciteNotes !== undefined ? { reciteNotes: input.reciteNotes } : {}),
        ...(input.completedSteps !== undefined ? { completedSteps: input.completedSteps } : {}),
        updatedAt: now,
      })
      .where(eq(sq3rSessions.id, existing.id))
      .returning()
      .all()

    return updated ?? null
  }, db)
}

/**
 * Convert SQ3R session questions & answers into basic flashcards inside an existing or new deck.
 * Marks completedSteps with 'review'.
 */
export function convertSq3rToCards(
  input: {
    sourceId: number
    deckId?: number
    now?: Date
  },
  opts: SourceWorkspaceOptions,
): ConvertSq3rCardsResult {
  return withTransaction((tx) => {
    const source = tx
      .select()
      .from(sources)
      .where(and(eq(sources.id, input.sourceId), installScopeMatches(sources.workspaceId, opts.workspaceId)))
      .get()
    if (!source) return { success: false, error: 'source_not_found' }

    const session = tx
      .select()
      .from(sq3rSessions)
      .where(eq(sq3rSessions.sourceId, input.sourceId))
      .get()
    if (!session) return { success: false, error: 'session_not_found' }

    let targetDeckId = input.deckId ?? null
    if (targetDeckId !== null) {
      const exists = tx.select({ id: decks.id }).from(decks).where(eq(decks.id, targetDeckId)).get()
      if (!exists) return { success: false, error: 'deck_not_found' }
    } else {
      const deckName = `SQ3R — ${source.title.slice(0, 60)}`
      const existingDeck = tx
        .select({ id: decks.id })
        .from(decks)
        .where(eq(decks.name, deckName))
        .get()

      if (existingDeck) {
        targetDeckId = existingDeck.id
      } else {
        const [createdDeck] = tx
          .insert(decks)
          .values({
            name: deckName,
            description: `SQ3R active-reading questions from "${source.title}"`,
            emoji: '📖',
            workspaceId: opts.workspaceId,
          })
          .returning()
          .all()
        targetDeckId = createdDeck!.id
      }
    }

    const now = (input.now ?? new Date()).toISOString()
    let createdCount = 0
    const updatedQuestions: Sq3rQuestionItem[] = session.questions.map((q) => {
      if (q.cardId || !q.question.trim() || !q.answer.trim()) return q
      const [card] = tx
        .insert(cards)
        .values({
          deckId: targetDeckId!,
          type: 'basic',
          content: {
            basic: {
              front: q.question.trim(),
              back: q.answer.trim(),
            },
          },
          tags: ['sq3r'],
          source: `sq3r:${source.id}`,
          workspaceId: opts.workspaceId,
          due: now,
          createdAt: now,
        })
        .returning()
        .all()
      createdCount += 1
      return { ...q, cardId: card!.id }
    })

    const nextSteps = session.completedSteps.includes('review')
      ? session.completedSteps
      : [...session.completedSteps, 'review']

    const [updatedSession] = tx
      .update(sq3rSessions)
      .set({
        questions: updatedQuestions,
        completedSteps: nextSteps,
        updatedAt: now,
      })
      .where(eq(sq3rSessions.id, session.id))
      .returning()
      .all()

    return {
      success: true,
      createdCards: createdCount,
      deckId: targetDeckId!,
      session: updatedSession!,
    }
  }, opts.db)
}
