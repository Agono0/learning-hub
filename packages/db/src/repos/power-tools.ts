/**
 * @fileoverview Repositories for Milestone 12 Power Tools:
 * - Quick Captures (inbox thoughts, external references)
 * - Card Vector Embeddings & Similarity Search
 */
import { isJournalSearchEnabled } from './journal-privacy'
import { rowLimit } from '../limits'
import { and, desc, eq, isNull, not, or, sql } from 'drizzle-orm'
import { cosineSimilarity } from '@learning-hub/core/embeddings'
import { pendingTombstone } from '../sync'
import { getDb, type LearningHubDB } from '../client'
import { cardEmbeddings, cards, quickCaptures, embeddings } from '../schema'
import { withTransaction } from '../transaction'

/** The columns the quick capture reads and writes return; the full table row is `QuickCaptureRow` in schema.ts. */
export interface QuickCaptureBasics {
  id: number
  text: string
  sourceUrl: string | null
  sourceTitle: string | null
  tags: string[] | null
  processed: boolean
  createdAt: string
  clientId?: string | null
}

export interface CaptureConversion {
  state: string
  losses: Record<string, number>
  sourceChars: number
  textChars: number
}

/**
 * The four conversion columns, or four nulls when there is nothing to report (CNV-001). A capture
 * typed by hand has no conversion, and null is what the report reads as "nothing was converted".
 */
function conversionColumns(conversion: CaptureConversion | null): {
  conversionLoss: Record<string, number> | null
  conversionState: string | null
  sourceChars: number | null
  textChars: number | null
} {
  if (conversion === null) {
    return { conversionLoss: null, conversionState: null, sourceChars: null, textChars: null }
  }
  return {
    conversionLoss: conversion.losses,
    conversionState: conversion.state,
    sourceChars: conversion.sourceChars,
    textChars: conversion.textChars,
  }
}

/**
 * Stores one quick capture. With a `clientId` (offline outbox retry, spec 17.65 SWK-002) a capture
 * already stored under that id is returned as is and nothing new is written, so a retry after a
 * crash mid send never creates a second capture. `duplicate` says which happened. `opts.db` lets a
 * caller run the insert inside its own transaction (CRL-002); without it the shared handle is used.
 */
export function createQuickCaptureOnce(
  data: {
    text: string
    sourceUrl?: string | null
    sourceTitle?: string | null
    tags?: string[]
    clientId?: string | null
    conversion?: CaptureConversion | null
    /** CAP-27: the clip came from a private window. */
    privateContext?: boolean
    /** Whose capture this is (#2827, migration 779). Null on a row written before the column existed. */
    ownerId?: string | null
    /** The name the item should carry (#7589, migration 779), distinct from `sourceTitle`, which is provenance. */
    title?: string | null
    /** CAP-35: where it came from, written here once and never by any update path. */
    provenance?: {
      surface: string
      sourceApp: string | null
      senderAddress: string | null
    } | null
  },
  opts: { db?: LearningHubDB } = {},
): { capture: QuickCaptureBasics; duplicate: boolean } {
  const db = opts.db ?? getDb()
  if (data.clientId) {
    const existing = db
      .select()
      .from(quickCaptures)
      .where(eq(quickCaptures.clientId, data.clientId))
      .limit(1)
      .all()
    if (existing[0]) return { capture: existing[0] as QuickCaptureBasics, duplicate: true }
  }
  const [created] = db
    .insert(quickCaptures)
    .values({
      text: data.text,
      sourceUrl: data.sourceUrl ?? null,
      sourceTitle: data.sourceTitle ?? null,
      tags: data.tags ?? [],
      processed: false,
      clientId: data.clientId ?? null,
      ownerId: data.ownerId ?? null,
      title: data.title ?? null,
      privateContext: data.privateContext === true,
      ...(data.provenance
        ? {
            surface: data.provenance.surface,
            sourceApp: data.provenance.sourceApp,
            senderAddress: data.provenance.senderAddress,
            capturedAt: new Date().toISOString(),
          }
        : {}),
      ...conversionColumns(data.conversion ?? null),
    })
    .returning()
    .all()
  return { capture: created as QuickCaptureBasics, duplicate: false }
}

export function createQuickCapture(data: {
  text: string
  sourceUrl?: string | null
  sourceTitle?: string | null
  tags?: string[]
  conversion?: CaptureConversion | null
}): QuickCaptureBasics {
  const db = getDb()
  const [created] = db
    .insert(quickCaptures)
    .values({
      text: data.text,
      sourceUrl: data.sourceUrl ?? null,
      sourceTitle: data.sourceTitle ?? null,
      tags: data.tags ?? [],
      processed: false,
      ...conversionColumns(data.conversion ?? null),
    })
    .returning()
    .all()

  return created as QuickCaptureBasics
}

/**
 * The capture list, scoped to whoever is reading it (#2827). The viewer is required: an optional
 * viewer with an unscoped default is how a boundary disappears at a call site that reads correct,
 * so a caller that has already decided the boundary passes the principal it decided on, and a caller
 * that genuinely needs every row calls {@link listAllQuickCaptures} and says so in its own name.
 *
 * A row with no owner predates migration 779 and is the install owner's: it is shown to the owner
 * and never to a member.
 */
export function listQuickCaptures(
  limit: number,
  includeProcessed: boolean,
  viewer: { actorId: string; isOwner: boolean },
): QuickCaptureBasics[] {
  const db = getDb()
  // The SQL form of captureInViewerScope: own rows, plus the legacy NULL rows for the owner.
  const owner = viewer.isOwner
    ? or(eq(quickCaptures.ownerId, viewer.actorId), isNull(quickCaptures.ownerId))
    : eq(quickCaptures.ownerId, viewer.actorId)
  const scope = includeProcessed ? owner : and(eq(quickCaptures.processed, false), owner)
  return db
    .select()
    .from(quickCaptures)
    .where(scope)
    .orderBy(desc(quickCaptures.createdAt))
    .limit(rowLimit(limit))
    .all() as QuickCaptureBasics[]
}

/**
 * Every capture row, unscoped. For tests and in-process tools that assert across the whole table;
 * no route may call this, because a route always has a principal to scope by.
 */
export function listAllQuickCaptures(limit = 50, includeProcessed = false): QuickCaptureBasics[] {
  const db = getDb()
  const scope = includeProcessed ? undefined : eq(quickCaptures.processed, false)
  return db
    .select()
    .from(quickCaptures)
    .where(scope)
    .orderBy(desc(quickCaptures.createdAt))
    .limit(rowLimit(limit))
    .all() as QuickCaptureBasics[]
}

export function markQuickCaptureProcessed(id: number, processed = true): boolean {
  const db = getDb()
  const result = db.update(quickCaptures).set({ processed }).where(eq(quickCaptures.id, id)).run()

  return result.changes > 0
}

export function deleteQuickCapture(id: number): boolean {
  const db = getDb()
  const commit = pendingTombstone('quick_captures', id)
  const result = db.delete(quickCaptures).where(eq(quickCaptures.id, id)).run()
  if (result.changes > 0) commit()
  return result.changes > 0
}

export function upsertCardEmbedding(data: {
  cardId: number
  embedding: number[]
  model?: string
}): void {
  const db = getDb()
  db.insert(cardEmbeddings)
    .values({
      cardId: data.cardId,
      embedding: data.embedding,
      model: data.model ?? 'all-MiniLM-L6-v2',
      updatedAt: new Date().toISOString(),
    })
    .onConflictDoUpdate({
      target: cardEmbeddings.cardId,
      set: {
        embedding: data.embedding,
        model: data.model ?? 'all-MiniLM-L6-v2',
        updatedAt: new Date().toISOString(),
      },
    })
    .run()
}

export function getCardEmbedding(cardId: number) {
  const db = getDb()
  const row = db.select().from(cardEmbeddings).where(eq(cardEmbeddings.cardId, cardId)).get()
  return row ?? null
}

export function listCardEmbeddings(model = 'all-MiniLM-L6-v2') {
  const db = getDb()
  return db.select().from(cardEmbeddings).where(eq(cardEmbeddings.model, model)).all()
}

/** Prompt/answer text for a card of any format (for search result previews). */
export function cardPreview(content: unknown): { front: string; back: string } {
  const c = (content && typeof content === 'object' ? content : {}) as Record<
    string,
    Record<string, unknown> | undefined
  >
  const str = (v: unknown) => (typeof v === 'string' ? v : '')
  if (c.basic) return { front: str(c.basic.front), back: str(c.basic.back) }
  if (c.typein) {
    const answers = c.typein.acceptedAnswers
    return { front: str(c.typein.question), back: Array.isArray(answers) ? str(answers[0]) : '' }
  }
  if (c.mcq) {
    const options = Array.isArray(c.mcq.options) ? c.mcq.options : []
    const idx = typeof c.mcq.correctIndex === 'number' ? c.mcq.correctIndex : -1
    return { front: str(c.mcq.question), back: str(options[idx]) }
  }
  if (c.cloze) return { front: str(c.cloze.text), back: '' }
  return { front: '', back: '' }
}

export interface SemanticCardMatch {
  cardId: number
  score: number
  front: string
  back: string
  deckId: number
}

/**
 * Searches card embeddings by cosine similarity against a query vector,
 * joining the cards table to return prompt and answer text.
 */
export function searchCardEmbeddingsCosine(
  queryVector: number[],
  topK = 5,
  minScore = 0.3,
): SemanticCardMatch[] {
  const db = getDb()
  const rows = db
    .select({
      cardId: cardEmbeddings.cardId,
      embedding: cardEmbeddings.embedding,
      deckId: cards.deckId,
      content: cards.content,
    })
    .from(cardEmbeddings)
    .innerJoin(cards, eq(cardEmbeddings.cardId, cards.id))
    .all()

  const matches: SemanticCardMatch[] = []

  for (const row of rows) {
    const emb = row.embedding
    if (!emb || emb.length !== queryVector.length) continue
    const score = cosineSimilarity(queryVector, emb)
    if (score >= minScore) {
      const { front, back } = cardPreview(row.content)

      matches.push({
        cardId: row.cardId,
        deckId: row.deckId,
        score,
        front,
        back,
      })
    }
  }

  matches.sort((a, b) => b.score - a.score)
  return matches.slice(0, topK)
}

// ── Omniverse embeddings (migration 019) — generic related-content engine ────

export type EmbeddingKind =
  | 'note'
  | 'card'
  | 'lesson'
  | 'highlight'
  | 'journal'
  | 'source'
  | 'idea'
  | 'mindmap'
  | 'canvas'
  | 'palace'
  | 'goal'
  | 'capture'

export const EMBEDDING_KINDS: readonly EmbeddingKind[] = [
  'note',
  'card',
  'lesson',
  'highlight',
  'journal',
  'source',
  'idea',
  'mindmap',
  'canvas',
  'palace',
  'goal',
  'capture',
]

/** Title + deep link per kind — powers related-content hits. */
const KIND_META_SQL: Record<EmbeddingKind, { title: string; href: string }> = {
  note: { title: "coalesce(title, 'Untitled note')", href: '/notes' },
  card: {
    title:
      "substr(coalesce(json_extract(content, '$.basic.front'), coalesce(json_extract(content, '$.mcq.question'), coalesce(json_extract(content, '$.cloze.text'), 'card')), 1, 80)",
    href: '/decks',
  },
  lesson: { title: "coalesce(title, 'Lesson')", href: '/courses' },
  highlight: { title: "substr(coalesce(text, ''), 1, 80)", href: '/reading' },
  journal: { title: "'Journal — ' || coalesce(date, '')", href: '/journal' },
  source: { title: "coalesce(title, 'Source')", href: '/reading' },
  idea: { title: "coalesce(title, 'Idea')", href: '/ideas' },
  mindmap: { title: "coalesce(title, 'Mind map')", href: '/mindmap' },
  canvas: { title: "coalesce(title, 'Canvas')", href: '/canvas' },
  palace: { title: "coalesce(name, 'Palace')", href: '/palace' },
  goal: { title: "substr(coalesce(wish, 'Goal'), 1, 80)", href: '/motivation' },
  capture: { title: "substr(coalesce(text, ''), 1, 80)", href: '/' },
}

/** Physical table per kind (kind name ≠ table name in three cases). */
function tableFor(kind: EmbeddingKind): string {
  if (kind === 'capture') return 'quick_captures'
  if (kind === 'goal') return 'goals'
  if (kind === 'journal') return 'journal_entries'
  // The canvas kind is the one kind whose derived name is not a store, so its pending-embedding
  // query threw and canvas content was never indexed (22.9 REL-1001).
  if (kind === 'canvas') return 'canvases'
  return `${kind}s`
}

/** Source text expression per kind (what gets embedded). */
const BODY_SQL: Record<EmbeddingKind, string> = {
  note: "title || ' ' || coalesce(content, '')",
  card: "coalesce(tags, '') || ' ' || coalesce(content, '')",
  lesson: "title || ' ' || coalesce(content, '')",
  highlight: "coalesce(text, '') || ' ' || coalesce(note, '')",
  journal:
    "coalesce(small_wins, '') || ' ' || coalesce(gratitude, '') || ' ' || coalesce(worry_dump, '')",
  source: "title || ' ' || coalesce(content, '')",
  idea: "title || ' ' || coalesce(content, '')",
  mindmap: "title || ' ' || coalesce(nodes_json, '')",
  canvas: "title || ' ' || coalesce(items, '')",
  palace: "name || ' ' || coalesce(description, '')",
  goal: "coalesce(wish, '') || ' ' || coalesce(outcome, '') || ' ' || coalesce(obstacle, '')",
  capture: "coalesce(text, '') || ' ' || coalesce(source_title, '')",
}

export interface UpsertEmbeddingItem {
  kind: EmbeddingKind
  refId: number
  vector: number[]
  model?: string
}

/** Upserts a batch of vectors (one transaction, last-write-wins per pair). */
export function upsertEmbeddings(items: UpsertEmbeddingItem[], model = 'all-MiniLM-L6-v2'): number {
  if (items.length === 0) return 0
  const db = getDb()
  let written = 0
  withTransaction((tx) => {
    for (const item of items) {
      if (!KIND_META_SQL[item.kind as EmbeddingKind]) continue
      if (!Array.isArray(item.vector) || item.vector.length === 0) continue
      tx.insert(embeddings)
        .values({
          kind: item.kind,
          refId: item.refId,
          dim: item.vector.length,
          vector: item.vector,
          model: item.model ?? model,
          updatedAt: new Date().toISOString(),
        })
        .onConflictDoUpdate({
          target: [embeddings.kind, embeddings.refId],
          set: {
            dim: item.vector.length,
            vector: item.vector,
            model: item.model ?? model,
            updatedAt: new Date().toISOString(),
          },
        })
        .run()
      written++
    }
  }, db)
  return written
}

/** Source text rows for kinds that have no embedding yet. */
export function getPendingEmbeddingTexts(
  kinds: EmbeddingKind[],
  limit = 120,
  db: LearningHubDB = getDb(),
): Array<{ kind: EmbeddingKind; refId: number; text: string }> {
  const out: Array<{ kind: EmbeddingKind; refId: number; text: string }> = []
  // Journal text is not embedded until journal search is turned on (spec 33.05 JRA-503).
  const journalOn = isJournalSearchEnabled(db)
  for (const kind of kinds) {
    if (!KIND_META_SQL[kind]) continue
    if (kind === 'journal' && !journalOn) continue
    const rows = db.all<{ id: number; text: string }>(
      sql.raw(
        // Blank bodies are excluded in SQL (before LIMIT) so they can't crowd out real rows.
        `SELECT id, substr(${BODY_SQL[kind]}, 1, 2000) AS text FROM "${tableFor(kind)}" WHERE id NOT IN (SELECT ref_id FROM embeddings WHERE kind = '${kind}') AND length(trim(coalesce(${BODY_SQL[kind]}, ''))) > 0 LIMIT ${Math.max(1, Math.floor(limit))}`,
      ),
    )
    for (const r of rows) {
      if (r.text && r.text.trim().length > 0) out.push({ kind, refId: r.id, text: r.text })
    }
  }
  return out
}

export interface EmbeddingStatus {
  kind: EmbeddingKind
  indexed: number
  total: number
}

/** Index coverage per kind (indexed vs total rows). */
export function getEmbeddingStatus(db: LearningHubDB = getDb()): {
  model: string
  dims: number | null
  kinds: EmbeddingStatus[]
} {
  const first = db
    .select({ dim: embeddings.dim, model: embeddings.model })
    .from(embeddings)
    .limit(1)
    .get()
  const kinds: EmbeddingStatus[] = []
  for (const kind of EMBEDDING_KINDS) {
    try {
      const total =
        db.all<{ c: number }>(sql.raw(`SELECT count(*) AS c FROM "${tableFor(kind)}"`))[0]?.c ?? 0
      const indexed =
        db.all<{ c: number }>(
          sql.raw(`SELECT count(*) AS c FROM embeddings WHERE kind = '${kind}'`),
        )[0]?.c ?? 0
      kinds.push({ kind, indexed, total })
    } catch {
      kinds.push({ kind, indexed: 0, total: 0 })
    }
  }
  return { model: first?.model ?? 'all-MiniLM-L6-v2', dims: first?.dim ?? null, kinds }
}

export interface RelatedHit {
  kind: EmbeddingKind
  refId: number
  title: string
  href: string
  score: number
}

/**
 * "Related content": cosine top-K neighbours of one item's vector across all
 * other kinds. Pure SQL + math — the vector is already stored.
 */
export function findRelatedEmbeddings(
  kind: EmbeddingKind,
  refId: number,
  topK = 6,
  minScore = 0.25,
): { found: boolean; hits: RelatedHit[] } {
  const db = getDb()
  const target = db
    .select({ vector: embeddings.vector, dim: embeddings.dim })
    .from(embeddings)
    .where(sql`${embeddings.kind} = ${kind} AND ${embeddings.refId} = ${refId}`)
    .get()
  if (!target) return { found: false, hits: [] }
  const journalOn = isJournalSearchEnabled(db)
  // Vectors made while journal search was on stay stored; they are not read while it is off.
  if (kind === 'journal' && !journalOn) return { found: false, hits: [] }

  // Drizzle select (not raw SQL) so the JSON `vector` column is decoded to number[].
  const rows = db
    .select({ kind: embeddings.kind, refId: embeddings.refId, vector: embeddings.vector })
    .from(embeddings)
    .where(not(and(eq(embeddings.kind, kind), eq(embeddings.refId, refId))!))
    .all()

  const scored: Array<{ kind: EmbeddingKind; refId: number; score: number }> = []
  for (const row of rows) {
    const k = row.kind as EmbeddingKind
    if (!KIND_META_SQL[k]) continue
    if (k === 'journal' && !journalOn) continue
    if (!Array.isArray(row.vector) || row.vector.length !== target.dim) continue
    const score = cosineSimilarity(target.vector, row.vector)
    if (score >= minScore) scored.push({ kind: k, refId: row.refId, score })
  }
  scored.sort((a, b) => b.score - a.score)

  const hits: RelatedHit[] = []
  for (const s of scored) {
    if (hits.length >= topK) break
    const meta = KIND_META_SQL[s.kind]
    let row: { title: string | null } | undefined
    try {
      row = db.all<{ title: string | null }>(
        sql.raw(
          `SELECT ${meta.title} AS title FROM "${tableFor(s.kind)}" WHERE id = ${Number(s.refId)}`,
        ),
      )[0]
    } catch {
      continue // table missing on an old DB
    }
    if (!row) continue // source row deleted since indexing — a dead link is worse than no hit
    hits.push({
      kind: s.kind,
      refId: s.refId,
      title: row.title || '(untitled)',
      href: meta.href,
      score: Math.round(s.score * 1000) / 1000,
    })
  }
  return { found: true, hits }
}
