/**
 * Learning HUB, reader highlights repository (migration 387, spec 18/03 ANN-001 and ANN-002).
 *
 * Storage and the merge. What an anchor is, how it is found again and what counts as overlapping live in the
 * pure core `annotations/layer`. Creating a highlight that overlaps live ones in the same block merges them
 * in one transaction: the earliest keeps its key and takes the union range, the others become tombstones
 * (`merged_into` points at the survivor) and their notes are joined, so no note is lost. Resolution never
 * changes a key.
 */
import { and, asc, eq, isNull } from 'drizzle-orm'
import {
  buildHighlightAnchor,
  mergeNotes,
  rangesOverlap,
  resolveHighlight,
  unionRange,
  type HighlightAnchor,
  type HighlightAnchorError,
  type HighlightColor,
  type HighlightStatus,
  type PageRect,
  type TextBlock,
} from '@learning-hub/core/annotations/layer'
import { getDb, type LearningHubDB } from '../client'
import { readerHighlights, type ReaderHighlightRow } from '../schema'
import { withTransaction } from '../transaction'

type Opts = { db?: LearningHubDB; now?: Date }

export interface ReaderHighlight {
  key: string
  sourceId: number
  blockPath: string
  quote: string
  color: HighlightColor
  note: string | null
  page: number | null
  rects: PageRect[] | null
  status: HighlightStatus
  createdAt: string
  updatedAt: string
}

function parseJson<T>(raw: string | null): T | null {
  if (raw === null) return null
  try {
    return JSON.parse(raw) as T
  } catch {
    return null
  }
}

export function toHighlight(r: ReaderHighlightRow): ReaderHighlight {
  return {
    key: r.highlightKey,
    sourceId: r.sourceId,
    blockPath: r.blockPath,
    quote: r.quote,
    color: r.color as HighlightColor,
    note: r.note,
    page: r.page,
    rects: parseJson<PageRect[]>(r.rectsJson),
    status: r.status as HighlightStatus,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  }
}

export function listHighlights(sourceId: number, opts: Opts = {}): ReaderHighlight[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(readerHighlights)
    .where(and(eq(readerHighlights.sourceId, sourceId), isNull(readerHighlights.deletedAt)))
    .orderBy(asc(readerHighlights.page), asc(readerHighlights.blockPath), asc(readerHighlights.id))
    .all()
    .map(toHighlight)
}

export const MAX_HIGHLIGHTS_PER_SOURCE = 20000
export const MAX_NOTE_CHARS = 10000

export interface CreateHighlightInput {
  /** Client-made unique id (a uuid or device-prefixed random). */
  key: string
  sourceId: number
  blockPath: string
  blockText: string
  start: number
  end: number
  color: HighlightColor
  note?: string | null
  page?: number | null
  rects?: PageRect[] | null
  authorId: string
}

export type CreateHighlightResult =
  | { ok: true; highlight: ReaderHighlight; created: boolean; merged: string[] }
  | { ok: false; error: HighlightAnchorError | 'limit' | 'note-too-long' }

/** Create a highlight, merging overlapping live ones in the same block. Re-sending the same key is a no-op. */
export function createHighlight(
  input: CreateHighlightInput,
  opts: Opts = {},
): CreateHighlightResult {
  const at = (opts.now ?? new Date()).toISOString()
  if (input.note && input.note.length > MAX_NOTE_CHARS) return { ok: false, error: 'note-too-long' }
  const built = buildHighlightAnchor(input.blockPath, input.blockText, input.start, input.end)
  if (!built.ok) return { ok: false, error: built.error }
  return withTransaction((tx) => {
    const t = tx as unknown as LearningHubDB
    const same = t
      .select()
      .from(readerHighlights)
      .where(eq(readerHighlights.highlightKey, input.key))
      .get()
    if (same) {
      return {
        ok: true,
        highlight: toHighlight(same),
        created: false,
        merged: [],
      } as const
    }
    const live = t
      .select()
      .from(readerHighlights)
      .where(and(eq(readerHighlights.sourceId, input.sourceId), isNull(readerHighlights.deletedAt)))
      .orderBy(asc(readerHighlights.createdAt), asc(readerHighlights.id))
      .all()
    if (live.length >= MAX_HIGHLIGHTS_PER_SOURCE) return { ok: false, error: 'limit' } as const
    const rangeOf = (r: ReaderHighlightRow) => {
      const a = parseJson<HighlightAnchor>(r.anchorJson)
      return a ? { start: a.text.start, end: a.end } : null
    }
    const overlapping = live.filter((r) => {
      if (r.blockPath !== input.blockPath) return false
      const rg = rangeOf(r)
      return rg !== null && rangesOverlap(rg, { start: input.start, end: input.end })
    })
    if (overlapping.length === 0) {
      t.insert(readerHighlights)
        .values({
          highlightKey: input.key,
          sourceId: input.sourceId,
          blockPath: input.blockPath,
          blockHash: built.anchor.blockHash,
          quote: built.anchor.text.quote,
          anchorJson: JSON.stringify(built.anchor),
          color: input.color,
          note: input.note?.trim() ? input.note.trim() : null,
          page: input.page ?? null,
          rectsJson: input.rects ? JSON.stringify(input.rects) : null,
          authorId: input.authorId,
          createdAt: at,
          updatedAt: at,
        })
        .run()
      const row = t
        .select()
        .from(readerHighlights)
        .where(eq(readerHighlights.highlightKey, input.key))
        .get()!
      return { ok: true, highlight: toHighlight(row), created: true, merged: [] } as const
    }
    // Merge: the earliest overlapping highlight survives with the union range and every note.
    const survivor = overlapping[0]!
    let range = { start: input.start, end: input.end }
    let note: string | null = survivor.note
    for (const r of overlapping) {
      const rg = rangeOf(r)!
      range = unionRange(range, rg)
    }
    for (const r of overlapping.slice(1)) note = mergeNotes(note, r.note)
    note = mergeNotes(note, input.note ?? null)
    const union = buildHighlightAnchor(input.blockPath, input.blockText, range.start, range.end)
    if (!union.ok) return { ok: false, error: union.error } as const
    const merged: string[] = []
    for (const r of overlapping.slice(1)) {
      t.update(readerHighlights)
        .set({ deletedAt: at, updatedAt: at, mergedInto: survivor.highlightKey })
        .where(eq(readerHighlights.id, r.id))
        .run()
      merged.push(r.highlightKey)
    }
    t.update(readerHighlights)
      .set({
        blockHash: union.anchor.blockHash,
        quote: union.anchor.text.quote,
        anchorJson: JSON.stringify(union.anchor),
        note,
        color: input.color,
        status: 'ok',
        rectsJson: input.rects ? JSON.stringify(input.rects) : survivor.rectsJson,
        updatedAt: at,
      })
      .where(eq(readerHighlights.id, survivor.id))
      .run()
    const row = t.select().from(readerHighlights).where(eq(readerHighlights.id, survivor.id)).get()!
    return { ok: true, highlight: toHighlight(row), created: false, merged } as const
  }, opts.db)
}

/**
 * The live highlight a key names, or null when the key is unknown or already removed.
 *
 * A route that acts on a key alone (PATCH and DELETE carry no source id) has nothing to check a
 * seat against, so it reads the row here first and asks the guard about `sourceId`. Without this
 * the key was the whole of what the write path saw, and a caller holding the capability could edit
 * or tombstone a highlight in a workspace it has no seat in.
 */
export function highlightByKey(key: string, opts: Opts = {}): ReaderHighlight | null {
  const db = opts.db ?? getDb()
  const row = db
    .select()
    .from(readerHighlights)
    .where(and(eq(readerHighlights.highlightKey, key), isNull(readerHighlights.deletedAt)))
    .get()
  return row ? toHighlight(row) : null
}

/** Change a highlight's color or note. Returns the new view, or null for an unknown or removed key. */
export function updateHighlight(
  key: string,
  patch: { color?: HighlightColor; note?: string | null },
  opts: Opts = {},
): ReaderHighlight | null {
  const db = opts.db ?? getDb()
  const at = (opts.now ?? new Date()).toISOString()
  const cur = db
    .select()
    .from(readerHighlights)
    .where(and(eq(readerHighlights.highlightKey, key), isNull(readerHighlights.deletedAt)))
    .get()
  if (!cur) return null
  db.update(readerHighlights)
    .set({
      ...(patch.color !== undefined ? { color: patch.color } : {}),
      ...(patch.note !== undefined ? { note: patch.note?.trim() ? patch.note.trim() : null } : {}),
      updatedAt: at,
    })
    .where(eq(readerHighlights.id, cur.id))
    .run()
  return toHighlight(
    db.select().from(readerHighlights).where(eq(readerHighlights.id, cur.id)).get()!,
  )
}

/** Tombstone a highlight. False when the key is unknown or already removed. */
export function removeHighlight(key: string, opts: Opts = {}): boolean {
  const db = opts.db ?? getDb()
  const at = (opts.now ?? new Date()).toISOString()
  const r = db
    .update(readerHighlights)
    .set({ deletedAt: at, updatedAt: at })
    .where(and(eq(readerHighlights.highlightKey, key), isNull(readerHighlights.deletedAt)))
    .run()
  return r.changes > 0
}

export interface ResolvedHighlight {
  key: string
  status: HighlightStatus
  blockPath?: string
  start?: number
  end?: number
}

/**
 * Re-find every live highlight of a source against the current blocks and store each status. A highlight
 * that moved is marked moved, not relocated; a detached one keeps its quote and note. Keys never change.
 */
export function resolveSource(
  sourceId: number,
  blocks: readonly TextBlock[],
  opts: Opts = {},
): ResolvedHighlight[] {
  const at = (opts.now ?? new Date()).toISOString()
  return withTransaction((tx) => {
    const t = tx as unknown as LearningHubDB
    const rows = t
      .select()
      .from(readerHighlights)
      .where(and(eq(readerHighlights.sourceId, sourceId), isNull(readerHighlights.deletedAt)))
      .orderBy(asc(readerHighlights.id))
      .all()
    const out: ResolvedHighlight[] = []
    for (const r of rows) {
      const anchor = parseJson<HighlightAnchor>(r.anchorJson)
      const res = anchor ? resolveHighlight(anchor, blocks) : { status: 'detached' as const }
      if (res.status !== r.status) {
        t.update(readerHighlights)
          .set({ status: res.status, updatedAt: at })
          .where(eq(readerHighlights.id, r.id))
          .run()
      }
      out.push({ key: r.highlightKey, ...res })
    }
    return out
  }, opts.db)
}
