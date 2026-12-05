/**
 * Canvas views storage (spec 05.46 KNW-593): at most 20 views per board
 * (rule 2), names 1-40 characters, unique per board case-insensitively
 * (rule 7 + the unique index), rename and delete allowed (rule 4). A
 * view of a deleted area still opens — views never reference nodes
 * (rule 6). Delete is soft so the sync engine can propagate it.
 */
import { and, asc, eq, isNull } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { canvasViews } from '../schema'

export const CANVAS_VIEW_CAP = 20
export const CANVAS_VIEW_NAME_MAX = 40

export interface CanvasView {
  id: string
  canvasId: number
  name: string
  x: number
  y: number
  zoom: number
  updatedAt: string
}

export type CanvasViewProblem = 'bad-name' | 'name-taken' | 'cap' | 'missing'

export class CanvasViewError extends Error {
  constructor(public problem: CanvasViewProblem) {
    super(problem)
  }
}

function toView(row: typeof canvasViews.$inferSelect): CanvasView {
  return {
    id: row.id,
    canvasId: row.canvasId,
    name: row.name,
    x: row.x,
    y: row.y,
    zoom: row.zoom,
    updatedAt: row.updatedAt,
  }
}

export function listCanvasViews(canvasId: number, db: LearningHubDB = getDb()): CanvasView[] {
  return db
    .select()
    .from(canvasViews)
    .where(and(eq(canvasViews.canvasId, canvasId), isNull(canvasViews.deletedAt)))
    .orderBy(asc(canvasViews.createdAt), asc(canvasViews.id))
    .all()
    .map(toView)
}

function checkName(name: string, existing: readonly CanvasView[], exceptId?: string): string {
  const trimmed = name.trim()
  if (trimmed.length < 1 || trimmed.length > CANVAS_VIEW_NAME_MAX)
    throw new CanvasViewError('bad-name')
  const clash = existing.some(
    (v) => v.id !== exceptId && v.name.toLocaleLowerCase() === trimmed.toLocaleLowerCase(),
  )
  if (clash) throw new CanvasViewError('name-taken')
  return trimmed
}

let viewSeq = 0

export function createCanvasView(
  input: { canvasId: number; name: string; x: number; y: number; zoom: number },
  db: LearningHubDB = getDb(),
): CanvasView {
  const existing = listCanvasViews(input.canvasId, db)
  if (existing.length >= CANVAS_VIEW_CAP) throw new CanvasViewError('cap')
  const name = checkName(input.name, existing)
  const now = new Date().toISOString()
  viewSeq += 1
  const id = `cv-${Date.now()}-${viewSeq}`
  db.insert(canvasViews)
    .values({
      id,
      canvasId: input.canvasId,
      name,
      x: input.x,
      y: input.y,
      zoom: input.zoom,
      createdAt: now,
      updatedAt: now,
    })
    .run()
  return {
    id,
    canvasId: input.canvasId,
    name,
    x: input.x,
    y: input.y,
    zoom: input.zoom,
    updatedAt: now,
  }
}

export function updateCanvasView(
  id: string,
  patch: Partial<{ name: string; x: number; y: number; zoom: number }>,
  db: LearningHubDB = getDb(),
): CanvasView {
  const row = db
    .select()
    .from(canvasViews)
    .where(and(eq(canvasViews.id, id), isNull(canvasViews.deletedAt)))
    .get()
  if (!row) throw new CanvasViewError('missing')
  const existing = listCanvasViews(row.canvasId, db)
  const name = patch.name !== undefined ? checkName(patch.name, existing, id) : row.name
  const now = new Date().toISOString()
  db.update(canvasViews)
    .set({
      name,
      x: patch.x ?? row.x,
      y: patch.y ?? row.y,
      zoom: patch.zoom ?? row.zoom,
      updatedAt: now,
    })
    .where(eq(canvasViews.id, id))
    .run()
  return {
    id,
    canvasId: row.canvasId,
    name,
    x: patch.x ?? row.x,
    y: patch.y ?? row.y,
    zoom: patch.zoom ?? row.zoom,
    updatedAt: now,
  }
}

/** Soft delete: the row stays so sync propagates the removal. */
export function deleteCanvasView(id: string, db: LearningHubDB = getDb()): void {
  const row = db
    .select()
    .from(canvasViews)
    .where(and(eq(canvasViews.id, id), isNull(canvasViews.deletedAt)))
    .get()
  if (!row) throw new CanvasViewError('missing')
  db.update(canvasViews)
    .set({ deletedAt: new Date().toISOString() })
    .where(eq(canvasViews.id, id))
    .run()
}
