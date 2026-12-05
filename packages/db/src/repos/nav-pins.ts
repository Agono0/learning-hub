/**
 * Favorites (spec 04 PGS-089, PGS-270, migration 284). A pin is personal: it is keyed by workspace,
 * actor and page. Only live pages of the workspace can be pinned, and a pin whose page was trashed
 * is hidden when listed (it returns when the page is restored).
 */
import { and, asc, eq } from 'drizzle-orm'
import { canPin, movePin, type PinError } from '@learning-hub/core/pages/pins'
import { getDb, type LearningHubDB } from '../client'
import { navPins, workspacePages } from '../schema'

type Opts = { db?: LearningHubDB; now?: number }
export interface PinRecord {
  pageId: string
  position: number
  createdAt: number
}

const scope = (workspaceId: string, actorId: string) =>
  and(eq(navPins.workspaceId, workspaceId), eq(navPins.actorId, actorId))

function rows(db: LearningHubDB, workspaceId: string, actorId: string) {
  return db
    .select()
    .from(navPins)
    .where(scope(workspaceId, actorId))
    .orderBy(asc(navPins.position))
    .all()
}

/** Pins in order, leaving out pages that are missing or in the trash. */
export function listPins(workspaceId: string, actorId: string, opts: Opts = {}): PinRecord[] {
  const db = opts.db ?? getDb()
  const live = new Set(
    db
      .select({ id: workspacePages.id, deletedAt: workspacePages.deletedAt })
      .from(workspacePages)
      .where(eq(workspacePages.workspaceId, workspaceId))
      .all()
      .filter((p) => p.deletedAt === null)
      .map((p) => p.id),
  )
  return rows(db, workspaceId, actorId)
    .filter((r) => live.has(r.pageId))
    .map((r) => ({ pageId: r.pageId, position: r.position, createdAt: r.createdAt }))
}

export function pinPage(
  workspaceId: string,
  actorId: string,
  pageId: string,
  opts: Opts = {},
): { ok: true; pins: PinRecord[] } | { ok: false; error: PinError } {
  const db = opts.db ?? getDb()
  const page = db
    .select({ deletedAt: workspacePages.deletedAt })
    .from(workspacePages)
    .where(and(eq(workspacePages.id, pageId), eq(workspacePages.workspaceId, workspaceId)))
    .get()
  const current = rows(db, workspaceId, actorId)
  const verdict = canPin(current, pageId, !!page && page.deletedAt === null)
  if (!verdict.ok) return verdict
  if (!current.some((r) => r.pageId === pageId)) {
    db.insert(navPins)
      .values({
        workspaceId,
        actorId,
        pageId,
        position: current.length ? Math.max(...current.map((r) => r.position)) + 1 : 0,
        createdAt: opts.now ?? Date.now(),
      })
      .run()
  }
  return { ok: true, pins: listPins(workspaceId, actorId, { db }) }
}

export function unpinPage(workspaceId: string, actorId: string, pageId: string, opts: Opts = {}) {
  const db = opts.db ?? getDb()
  db.delete(navPins)
    .where(and(scope(workspaceId, actorId), eq(navPins.pageId, pageId)))
    .run()
  return listPins(workspaceId, actorId, { db })
}

export function reorderPin(
  workspaceId: string,
  actorId: string,
  pageId: string,
  index: number,
  opts: Opts = {},
): { ok: true; pins: PinRecord[] } | { ok: false; error: PinError } {
  const db = opts.db ?? getDb()
  const next = movePin(rows(db, workspaceId, actorId), pageId, index)
  if (!next) return { ok: false, error: 'not-found' }
  for (const p of next)
    db.update(navPins)
      .set({ position: p.position })
      .where(and(scope(workspaceId, actorId), eq(navPins.pageId, p.pageId)))
      .run()
  return { ok: true, pins: listPins(workspaceId, actorId, { db }) }
}
