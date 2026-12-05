/**
 * Learning HUB, ink repository (migrations 385 and 386, spec 18 file 01 INK-001 and INK-002).
 *
 * Storage only. What a stroke is and what a batch may hold lives in `@learning-hub/core/ink`; this keeps
 * the validated result. A save is one transaction: the page row, the appended strokes and the removals
 * land together or not at all, so a failed batch leaves the page as it was (INK-001 rule 4). A stroke
 * is never hard-deleted: removal sets `deleted_at`, so sync carries it and redo restores the same id.
 */
import { and, asc, desc, eq, gt, isNotNull, isNull, max, sql } from 'drizzle-orm'
import { MAX_PAGE_STROKES } from '@learning-hub/core/ink/page'
import type { InkPreset } from '@learning-hub/core/ink/presets'
import { getDb, type LearningHubDB } from '../client'
import { inkPages, inkPresets, inkStrokes, type InkPageRow, type InkPresetRow } from '../schema'
import { withTransaction } from '../transaction'

type Opts = { db?: LearningHubDB; now?: Date }

export function pageKeyOf(ownerType: string, ownerId: string, pageNo = 0): string {
  return `${ownerType}:${ownerId}:${pageNo}`
}

export interface StoredStroke {
  id: string
  seq: number
  authorId: string
  payload: unknown
}

export interface InkPageView {
  page: InkPageRow
  strokes: StoredStroke[]
}

function parsePayload(json: string): unknown {
  try {
    return JSON.parse(json) as unknown
  } catch {
    return null
  }
}

export function getPage(
  ownerType: string,
  ownerId: string,
  pageNo = 0,
  opts: Opts = {},
): InkPageView | null {
  const db = opts.db ?? getDb()
  const key = pageKeyOf(ownerType, ownerId, pageNo)
  const page = db.select().from(inkPages).where(eq(inkPages.pageKey, key)).get()
  if (!page) return null
  const rows = db
    .select()
    .from(inkStrokes)
    .where(and(eq(inkStrokes.pageKey, key), isNull(inkStrokes.deletedAt)))
    .orderBy(asc(inkStrokes.seq))
    .all()
  return {
    page,
    strokes: rows.map((r) => ({
      id: r.strokeKey,
      seq: r.seq,
      authorId: r.authorId,
      payload: parsePayload(r.payloadJson),
    })),
  }
}

export interface SavePageInput {
  ownerType: string
  ownerId: string
  pageNo?: number
  /** Required when the page does not exist yet; later values resize the page. */
  width?: number
  height?: number
  background?: string
  append?: Array<{ id: string; payload: unknown }>
  remove?: string[]
  authorId: string
}

export type SavePageResult =
  | { ok: true; created: boolean; appended: number; removed: number; liveStrokes: number }
  | { ok: false; error: 'size-required' | 'page-full' }

function liveCount(tx: LearningHubDB, key: string): number {
  const r = tx
    .select({ n: sql<number>`count(*)` })
    .from(inkStrokes)
    .where(and(eq(inkStrokes.pageKey, key), isNull(inkStrokes.deletedAt)))
    .get()
  return r?.n ?? 0
}

/**
 * Append and remove strokes on one page atomically. Re-sending a stored, unchanged stroke is a no-op; a
 * stroke sent again with a new payload (an edit) or after removal replaces the stored one under its id.
 */
export function savePage(input: SavePageInput, opts: Opts = {}): SavePageResult {
  const at = (opts.now ?? new Date()).toISOString()
  const pageNo = input.pageNo ?? 0
  const key = pageKeyOf(input.ownerType, input.ownerId, pageNo)
  return withTransaction((tx) => {
    const t = tx as unknown as LearningHubDB
    const existing = t.select().from(inkPages).where(eq(inkPages.pageKey, key)).get()
    let created = false
    if (!existing) {
      if (input.width === undefined || input.height === undefined)
        return { ok: false, error: 'size-required' } as const
      t.insert(inkPages)
        .values({
          pageKey: key,
          ownerType: input.ownerType,
          ownerId: input.ownerId,
          pageNo,
          width: input.width,
          height: input.height,
          background: input.background ?? 'blank',
          createdAt: at,
          updatedAt: at,
        })
        .run()
      created = true
    }
    let removed = 0
    for (const id of input.remove ?? []) {
      const r = t
        .update(inkStrokes)
        .set({ deletedAt: at })
        .where(
          and(
            eq(inkStrokes.pageKey, key),
            eq(inkStrokes.strokeKey, id),
            isNull(inkStrokes.deletedAt),
          ),
        )
        .run()
      removed += r.changes
    }
    let appended = 0
    const adds = input.append ?? []
    if (adds.length) {
      const top = t
        .select({ m: max(inkStrokes.seq) })
        .from(inkStrokes)
        .where(eq(inkStrokes.pageKey, key))
        .get()
      let seq = (top?.m ?? 0) + 1
      for (const s of adds) {
        const found = t
          .select()
          .from(inkStrokes)
          .where(and(eq(inkStrokes.pageKey, key), eq(inkStrokes.strokeKey, s.id)))
          .get()
        const payloadJson = JSON.stringify(s.payload)
        if (found) {
          // Same id: a retried batch changes nothing. A stroke that was edited (moved, resized) or
          // removed and drawn again keeps its id and its place in the order.
          if (found.deletedAt === null && found.payloadJson === payloadJson) continue
          t.update(inkStrokes)
            .set({ payloadJson, deletedAt: null })
            .where(eq(inkStrokes.id, found.id))
            .run()
          appended++
          continue
        }
        t.insert(inkStrokes)
          .values({
            pageKey: key,
            strokeKey: s.id,
            seq: seq++,
            payloadJson,
            authorId: input.authorId,
            createdAt: at,
          })
          .run()
        appended++
      }
    }
    const live = liveCount(t, key)
    if (live > MAX_PAGE_STROKES) throw new PageFullError()
    if (!created) {
      t.update(inkPages)
        .set({
          ...(input.width !== undefined ? { width: input.width } : {}),
          ...(input.height !== undefined ? { height: input.height } : {}),
          ...(input.background !== undefined ? { background: input.background } : {}),
          updatedAt: at,
        })
        .where(eq(inkPages.pageKey, key))
        .run()
    }
    return { ok: true, created, appended, removed, liveStrokes: live } as const
  }, opts.db)
}

class PageFullError extends Error {
  constructor() {
    super('page-full')
  }
}

/** Run {@link savePage} and turn the over-limit rollback into a typed result. */
export function savePageChecked(input: SavePageInput, opts: Opts = {}): SavePageResult {
  try {
    return savePage(input, opts)
  } catch (e) {
    if (e instanceof PageFullError) return { ok: false, error: 'page-full' }
    throw e
  }
}

/** Undo removes exactly the author's newest live stroke (INK-001 rule 5). Returns its id or null. */
export function undoLast(
  ownerType: string,
  ownerId: string,
  authorId: string,
  pageNo = 0,
  opts: Opts = {},
): string | null {
  const key = pageKeyOf(ownerType, ownerId, pageNo)
  const at = (opts.now ?? new Date()).toISOString()
  return withTransaction((tx) => {
    const row = tx
      .select()
      .from(inkStrokes)
      .where(
        and(
          eq(inkStrokes.pageKey, key),
          eq(inkStrokes.authorId, authorId),
          isNull(inkStrokes.deletedAt),
        ),
      )
      .orderBy(desc(inkStrokes.seq))
      .get()
    if (!row) return null
    tx.update(inkStrokes).set({ deletedAt: at }).where(eq(inkStrokes.id, row.id)).run()
    return row.strokeKey
  }, opts.db)
}

/**
 * Redo restores the author's most recently removed stroke under its original id. A stroke drawn after
 * the undo clears the redo stack: only removed strokes newer than the author's newest live one qualify.
 */
export function redoLast(
  ownerType: string,
  ownerId: string,
  authorId: string,
  pageNo = 0,
  opts: Opts = {},
): string | null {
  const key = pageKeyOf(ownerType, ownerId, pageNo)
  return withTransaction((tx) => {
    const top = tx
      .select({ m: max(inkStrokes.seq) })
      .from(inkStrokes)
      .where(
        and(
          eq(inkStrokes.pageKey, key),
          eq(inkStrokes.authorId, authorId),
          isNull(inkStrokes.deletedAt),
        ),
      )
      .get()
    const row = tx
      .select()
      .from(inkStrokes)
      .where(
        and(
          eq(inkStrokes.pageKey, key),
          eq(inkStrokes.authorId, authorId),
          isNotNull(inkStrokes.deletedAt),
          gt(inkStrokes.seq, top?.m ?? 0),
        ),
      )
      .orderBy(desc(inkStrokes.deletedAt), asc(inkStrokes.seq))
      .get()
    if (!row) return null
    tx.update(inkStrokes).set({ deletedAt: null }).where(eq(inkStrokes.id, row.id)).run()
    return row.strokeKey
  }, opts.db)
}

// ─── Presets ────────────────────────────────────────────────────────────────

const presetToCore = (r: InkPresetRow): InkPreset => ({
  id: r.presetKey,
  name: r.name,
  tool: r.tool as InkPreset['tool'],
  pattern: r.pattern as InkPreset['pattern'],
  width: r.width,
  colorSlots: r.colorSlots,
  pressure: { enabled: r.pressureEnabled, floor: r.pressureFloor },
  sort: r.sort,
})

export function listPresets(userId: string, opts: Opts = {}): InkPreset[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(inkPresets)
    .where(and(eq(inkPresets.userId, userId), isNull(inkPresets.deletedAt)))
    .orderBy(asc(inkPresets.sort), asc(inkPresets.presetKey))
    .all()
    .map(presetToCore)
}

export const MAX_STORED_PRESETS = 24

/** Create or update one preset by its id. Refuses a new preset past the limit. */
export function savePreset(
  userId: string,
  preset: InkPreset,
  opts: Opts = {},
): { ok: true; created: boolean } | { ok: false; error: 'limit' } {
  const at = (opts.now ?? new Date()).toISOString()
  return withTransaction((tx) => {
    const live = tx
      .select()
      .from(inkPresets)
      .where(and(eq(inkPresets.userId, userId), isNull(inkPresets.deletedAt)))
      .all()
    const found = live.find((r) => r.presetKey === preset.id)
    const values = {
      name: preset.name,
      tool: preset.tool,
      pattern: preset.pattern,
      width: preset.width,
      colorSlots: preset.colorSlots,
      pressureEnabled: preset.pressure.enabled,
      pressureFloor: preset.pressure.floor,
      sort: preset.sort,
      updatedAt: at,
    }
    if (found) {
      tx.update(inkPresets).set(values).where(eq(inkPresets.id, found.id)).run()
      return { ok: true, created: false } as const
    }
    if (live.length >= MAX_STORED_PRESETS) return { ok: false, error: 'limit' } as const
    tx.insert(inkPresets)
      .values({ presetKey: preset.id, userId, createdAt: at, ...values })
      .run()
    return { ok: true, created: true } as const
  }, opts.db)
}

/** Tombstone one preset. Returns false when the user has no live preset with that id. */
export function deletePreset(userId: string, presetKey: string, opts: Opts = {}): boolean {
  const db = opts.db ?? getDb()
  const at = (opts.now ?? new Date()).toISOString()
  const r = db
    .update(inkPresets)
    .set({ deletedAt: at, updatedAt: at })
    .where(
      and(
        eq(inkPresets.userId, userId),
        eq(inkPresets.presetKey, presetKey),
        isNull(inkPresets.deletedAt),
      ),
    )
    .run()
  return r.changes > 0
}
