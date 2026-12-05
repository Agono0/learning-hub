/**
 * Page designer layouts repository (lane L11b, spec 06.01 DSG-001, DSG-007, DSG-008).
 *
 * Every document passes core `parseLayoutDoc` and `resolveLayout` before it is written, so a row is always a
 * legal layout with no overlaps at any breakpoint. Saves carry the `updatedAt` the editor loaded: a second
 * device that saved in between makes the first save a conflict instead of a silent overwrite. Removal archives.
 */
import { and, asc, count, eq, isNull } from 'drizzle-orm'
import {
  BREAKPOINTS,
  applySlots,
  layoutFor,
  parseLayoutDoc,
  type LayoutDoc,
  type LayoutIssue,
} from '@learning-hub/core/layout-engine'
import { getDb, type LearningHubDB } from '../client'
import { designerLayouts } from '../schema'
import type { Transaction } from '../transaction'

type Db = LearningHubDB | Transaction

export const MAX_LAYOUTS = 30

export class LayoutValidationError extends Error {
  readonly issues: LayoutIssue[]
  constructor(message: string, issues: LayoutIssue[] = []) {
    super(message)
    this.name = 'LayoutValidationError'
    this.issues = issues
  }
}
/** Id taken, unknown layout, stale save or the row cap. The handler answers 404 or 409. */
export class LayoutConflictError extends Error {
  readonly status: 404 | 409
  constructor(message: string, status: 404 | 409 = 409) {
    super(message)
    this.name = 'LayoutConflictError'
    this.status = status
  }
}

export interface LayoutSummary {
  id: string
  name: string
  surface: 'dashboard' | 'page'
  position: number
  items: number
  updatedAt: string
  archivedAt: string | null
}
type Row = typeof designerLayouts.$inferSelect

/** Validate, then resolve overlaps at every breakpoint so stored boxes never overlap. */
export function normalizeLayout(input: unknown): LayoutDoc {
  const parsed = parseLayoutDoc(input)
  if (!parsed.ok) throw new LayoutValidationError('Layout is not valid.', parsed.issues)
  let doc = parsed.doc
  for (const bp of BREAKPOINTS) doc = applySlots(doc, bp, layoutFor(doc, bp))
  return doc
}

function summary(row: Row): LayoutSummary {
  const doc = row.doc as unknown as LayoutDoc
  return {
    id: row.layoutId,
    name: row.name,
    surface: row.surface,
    position: row.position,
    items: Array.isArray(doc.items) ? doc.items.length : 0,
    updatedAt: row.updatedAt,
    archivedAt: row.archivedAt,
  }
}
const find = (db: Db, id: string) =>
  db.select().from(designerLayouts).where(eq(designerLayouts.layoutId, id)).get()

export function listLayouts(surface?: 'dashboard' | 'page', db: Db = getDb()): LayoutSummary[] {
  const rows = db
    .select()
    .from(designerLayouts)
    .where(
      surface
        ? and(isNull(designerLayouts.archivedAt), eq(designerLayouts.surface, surface))
        : isNull(designerLayouts.archivedAt),
    )
    .orderBy(asc(designerLayouts.position), asc(designerLayouts.id))
    .all()
  return rows.map(summary)
}

export function getLayout(
  id: string,
  db: Db = getDb(),
): { doc: LayoutDoc; updatedAt: string; archived: boolean } | null {
  const row = find(db, id.trim())
  return row
    ? {
        doc: row.doc as unknown as LayoutDoc,
        updatedAt: row.updatedAt,
        archived: row.archivedAt !== null,
      }
    : null
}

export function createLayout(
  input: { doc: unknown },
  db: Db = getDb(),
): { doc: LayoutDoc; updatedAt: string } {
  const doc = normalizeLayout(input.doc)
  const existing = find(db, doc.id)
  if (existing && existing.archivedAt === null)
    throw new LayoutConflictError(`A layout with id "${doc.id}" already exists.`)
  const live =
    db.select({ n: count() }).from(designerLayouts).where(isNull(designerLayouts.archivedAt)).get()
      ?.n ?? 0
  if (live >= MAX_LAYOUTS)
    throw new LayoutConflictError(`Too many layouts (limit ${MAX_LAYOUTS}). Remove one first.`)
  const now = new Date().toISOString()
  const payload = doc as unknown as Record<string, unknown>
  if (existing) {
    db.update(designerLayouts)
      .set({ name: doc.name, surface: doc.surface, doc: payload, archivedAt: null, updatedAt: now })
      .where(eq(designerLayouts.id, existing.id))
      .run()
  } else {
    const max = db
      .select({ p: designerLayouts.position })
      .from(designerLayouts)
      .all()
      .reduce((m, r) => Math.max(m, r.p), -1)
    db.insert(designerLayouts)
      .values({
        layoutId: doc.id,
        name: doc.name,
        surface: doc.surface,
        doc: payload,
        position: max + 1,
        createdAt: now,
        updatedAt: now,
      })
      .run()
  }
  return { doc, updatedAt: now }
}

/** A timestamp strictly after the previous one, so two saves in the same millisecond still conflict. */
function nextStamp(prev: string): string {
  const now = Date.now()
  const base = Date.parse(prev)
  return new Date(Number.isFinite(base) && base >= now ? base + 1 : now).toISOString()
}

/** Save an edited layout. `expectedUpdatedAt` is what the editor loaded; a mismatch is a conflict. */
export function saveLayout(
  id: string,
  input: { doc: unknown; expectedUpdatedAt?: string },
  db: Db = getDb(),
): { doc: LayoutDoc; updatedAt: string } {
  const row = find(db, id.trim())
  if (!row || row.archivedAt !== null)
    throw new LayoutConflictError(`No layout with id "${id}".`, 404)
  if (input.expectedUpdatedAt && input.expectedUpdatedAt !== row.updatedAt) {
    throw new LayoutConflictError(
      'This layout was changed on another device. Reload to see the newer version.',
    )
  }
  const doc = normalizeLayout(input.doc)
  if (doc.id !== row.layoutId) {
    throw new LayoutValidationError('A layout cannot change its id.', [
      { path: 'id', message: 'does not match' },
    ])
  }
  if (doc.surface !== row.surface) {
    throw new LayoutValidationError('A layout cannot change its surface.', [
      { path: 'surface', message: 'does not match' },
    ])
  }
  const now = nextStamp(row.updatedAt)
  db.update(designerLayouts)
    .set({ name: doc.name, doc: doc as unknown as Record<string, unknown>, updatedAt: now })
    .where(eq(designerLayouts.id, row.id))
    .run()
  return { doc, updatedAt: now }
}

/** Duplicate under a fresh id (DSG-007.3). Applying a template uses the same path (DSG-008.2). */
export function duplicateLayout(
  id: string,
  newId: string,
  name: string,
  db: Db = getDb(),
): { doc: LayoutDoc; updatedAt: string } {
  const src = getLayout(id, db)
  if (!src) throw new LayoutConflictError(`No layout with id "${id}".`, 404)
  return createLayout({ doc: { ...src.doc, id: newId, name } }, db)
}

export function renameLayout(id: string, name: string, db: Db = getDb()): boolean {
  const row = find(db, id.trim())
  const next = name.trim().slice(0, 80)
  if (!row || row.archivedAt !== null)
    throw new LayoutConflictError(`No layout with id "${id}".`, 404)
  if (!next)
    throw new LayoutValidationError('Name is required.', [{ path: 'name', message: 'required' }])
  const doc = { ...(row.doc as unknown as LayoutDoc), name: next }
  db.update(designerLayouts)
    .set({
      name: next,
      doc: doc as unknown as Record<string, unknown>,
      updatedAt: new Date().toISOString(),
    })
    .where(eq(designerLayouts.id, row.id))
    .run()
  return true
}

export function archiveLayout(id: string, db: Db = getDb()): boolean {
  const row = find(db, id.trim())
  if (!row || row.archivedAt !== null) return false
  db.update(designerLayouts)
    .set({ archivedAt: new Date().toISOString(), updatedAt: new Date().toISOString() })
    .where(eq(designerLayouts.id, row.id))
    .run()
  return true
}

/** New switcher order, by layout id. Unknown ids are ignored; missing ones keep their relative place after. */
export function reorderLayouts(order: readonly string[], db: Db = getDb()): void {
  let pos = 0
  for (const id of order) {
    const row = find(db, id)
    if (!row || row.archivedAt !== null) continue
    db.update(designerLayouts).set({ position: pos++ }).where(eq(designerLayouts.id, row.id)).run()
  }
}
