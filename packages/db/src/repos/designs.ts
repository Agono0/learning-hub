/**
 * Design systems repository (bundle 4, token and theme half).
 *
 * Holds the user's own `lhdesign` documents. Every document passes the core
 * validator before it is written, so a row is always a legal theme: the editor,
 * the importer and the sync merge all go through `coerceDocument` here rather
 * than trusting their caller.
 *
 * Built-in palettes are not rows and cannot be edited. `createDesign` refuses a
 * document whose id collides with a built-in, and `startFromBuiltin` in core is
 * how the editor opens an editable copy.
 *
 * Archiving instead of deleting: a hard delete would return on the next
 * multi-device merge (sync has no tombstone for this table), so removal hides
 * the row and keeps its identity stable.
 */
import { withPrintSet } from '@learning-hub/core/design-systems'
import { and, asc, count, desc, eq, isNull } from 'drizzle-orm'
import {
  DESIGN_DOC_MAX_BYTES,
  canonicalize,
  isBuiltinDesignId,
  migrateDesignDocument,
  validateDesignSystem,
  type DesignSystem,
  type ValidationIssue,
} from '@learning-hub/core/design-systems'
import { rowLimit } from '../limits'
import { getDb, type LearningHubDB } from '../client'
import { designs } from '../schema'
import type { Transaction } from '../transaction'

type Db = LearningHubDB | Transaction

/** Most documents one learner may keep. Well above a realistic collection, low enough to bound a list. */
export const MAX_DESIGNS = 200

/** The document is not a legal theme. The web handler answers 400 with `issues`. */
export class DesignValidationError extends Error {
  readonly issues: ValidationIssue[]
  constructor(message: string, issues: ValidationIssue[] = []) {
    super(message)
    this.name = 'DesignValidationError'
    this.issues = issues
  }
}

/** The document id is taken, or is a built-in and therefore not editable. */
export class DesignConflictError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'DesignConflictError'
  }
}

/** The row cap was reached. The web handler answers 409. */
export class DesignLimitError extends Error {
  constructor(max: number) {
    super(`Too many designs (limit ${max}). Archive one first.`)
    this.name = 'DesignLimitError'
  }
}

export type DesignRow = typeof designs.$inferSelect

/** What a list screen needs; the document itself stays out of the list query. */
export interface DesignSummary {
  id: string
  name: string
  author: string
  license: string
  description: string | null
  tags: string[]
  isActive: boolean
  archivedAt: string | null
  createdAt: string
  updatedAt: string
}

function toSummary(row: DesignRow): DesignSummary {
  const doc = row.doc as unknown as Partial<DesignSystem>
  return {
    id: row.designId,
    name: row.name,
    author: row.author,
    license: row.license,
    description: typeof doc.description === 'string' ? doc.description : null,
    tags: Array.isArray(doc.tags) ? doc.tags : [],
    isActive: row.isActive === 1,
    archivedAt: row.archivedAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

function toDocument(row: DesignRow): DesignSystem {
  // Rows are written through `coerceDocument`, so this cast is the storage
  // contract, not a hope.
  return row.doc as unknown as DesignSystem
}

/**
 * Turn anything the editor, the importer or a sync payload hands us into a
 * canonical document, or throw with the reasons. JSON text and parsed objects
 * both work; the byte cap applies to the text form, which is what a user pastes.
 */
export function coerceDocument(input: unknown): DesignSystem {
  let json: unknown = input
  if (typeof input === 'string') {
    if (new TextEncoder().encode(input).byteLength > DESIGN_DOC_MAX_BYTES) {
      throw new DesignValidationError(`Document is larger than ${DESIGN_DOC_MAX_BYTES} bytes.`)
    }
    try {
      json = JSON.parse(input)
    } catch {
      throw new DesignValidationError('Document is not valid JSON.')
    }
  }
  // Migration runs before validation so a v1 file keeps loading after v2 ships,
  // and a document from a newer client is refused instead of silently truncated.
  const migrated = migrateDesignDocument(json)
  if (!migrated.ok) throw new DesignValidationError(migrated.message)
  const parsed = validateDesignSystem(migrated.doc)
  if (!parsed.ok) throw new DesignValidationError('Design document is not valid.', parsed.issues)
  return canonicalize(parsed.value)
}

function requireId(designId: string): string {
  const id = designId.trim()
  if (!id) throw new DesignValidationError('Design id is required.')
  if (isBuiltinDesignId(id)) {
    throw new DesignConflictError(
      `"${id}" is a built-in design and cannot be edited. Copy it first.`,
    )
  }
  return id
}

/** The print version a stored row carries, or 0 for a document written before print sets. */
function printVersionOf(row: DesignRow): number {
  const doc = row.doc as { printVersion?: unknown }
  const version = doc?.printVersion
  return typeof version === 'number' && Number.isFinite(version) ? version : 0
}

function findRow(db: Db, designId: string): DesignRow | undefined {
  return db.select().from(designs).where(eq(designs.designId, designId)).get()
}

/** Every design, newest activity first. Archived rows are hidden unless asked for. */
export function listDesigns(
  opts: { includeArchived?: boolean; limit?: number } = {},
  db: Db = getDb(),
): DesignSummary[] {
  const limit = rowLimit(opts.limit ?? 100, 100, MAX_DESIGNS)
  const rows = opts.includeArchived
    ? db.select().from(designs).orderBy(desc(designs.updatedAt)).limit(limit).all()
    : db
        .select()
        .from(designs)
        .where(isNull(designs.archivedAt))
        .orderBy(desc(designs.updatedAt))
        .limit(limit)
        .all()
  return rows.map(toSummary)
}

/** One document by id, archived or not, or null. */
export function getDesign(designId: string, db: Db = getDb()): DesignSystem | null {
  const row = findRow(db, designId.trim())
  return row ? toDocument(row) : null
}

/** The design currently applied, if it is the user's own rather than a built-in. */
export function getActiveDesign(db: Db = getDb()): DesignSystem | null {
  const row = db.select().from(designs).where(eq(designs.isActive, 1)).get()
  return row ? toDocument(row) : null
}

/**
 * Create a design. `activate` also makes it the applied design, which is what
 * "Save and use" in the editor does. Refuses a taken id, a built-in id and the
 * row cap; an archived row with the same id is restored instead of duplicated,
 * because that is almost always what the user meant after re-importing.
 */
export function createDesign(
  input: { doc: unknown; activate?: boolean },
  db: Db = getDb(),
): { design: DesignSystem; summary: DesignSummary; restored: boolean } {
  const doc = coerceDocument(input.doc)
  const designId = requireId(doc.id)
  const existing = findRow(db, designId)
  if (existing && existing.archivedAt === null) {
    throw new DesignConflictError(`A design with id "${designId}" already exists.`)
  }
  const now = new Date().toISOString()
  // MKT-600 rule 6: the print set is computed at install, not at print time, so the
  // stored document carries the values an export will judge.
  const stored = withPrintSet(doc, existing ? printVersionOf(existing) + 1 : 1)
  const payload = stored as unknown as Record<string, unknown>
  if (existing) {
    if (input.activate) clearActive(db)
    db.update(designs)
      .set({
        name: doc.name,
        author: doc.author,
        license: doc.license,
        doc: payload,
        archivedAt: null,
        isActive: input.activate ? 1 : 0,
        updatedAt: now,
      })
      .where(eq(designs.id, existing.id))
      .run()
    const row = findRow(db, designId)!
    return { design: stored, summary: toSummary(row), restored: true }
  }

  const total = db.select({ n: count() }).from(designs).get()?.n ?? 0
  if (total >= MAX_DESIGNS) throw new DesignLimitError(MAX_DESIGNS)

  if (input.activate) clearActive(db)
  db.insert(designs)
    .values({
      designId,
      name: doc.name,
      author: doc.author,
      license: doc.license,
      doc: payload,
      isActive: input.activate ? 1 : 0,
      createdAt: now,
      updatedAt: now,
    })
    .run()
  const row = findRow(db, designId)!
  return { design: stored, summary: toSummary(row), restored: false }
}

/**
 * Replace an existing document. The id in the payload must match the row: an
 * editor that renamed the id would otherwise fork a second design instead of
 * updating this one, which is exactly the bug the unique index would catch later.
 */
export function updateDesign(
  designId: string,
  input: { doc: unknown; expectedUpdatedAt?: string },
  db: Db = getDb(),
): { design: DesignSystem; summary: DesignSummary } {
  const id = requireId(designId)
  const row = findRow(db, id)
  if (!row) throw new DesignConflictError(`No design with id "${id}".`)
  // `expectedUpdatedAt` is the stamp the editor loaded; a mismatch means another
  // device saved in between, and writing anyway would drop that edit silently.
  if (input.expectedUpdatedAt && input.expectedUpdatedAt !== row.updatedAt) {
    throw new DesignConflictError(
      'This design was changed on another device. Reload to see the newer version.',
    )
  }
  const doc = coerceDocument(input.doc)
  if (doc.id !== id) {
    throw new DesignValidationError('A design cannot change its id; create a new one instead.', [
      { path: 'id', message: `document id "${doc.id}" does not match "${id}"` },
    ])
  }
  // An edit recomputes the set and bumps the version, so a reader can tell a set that
  // was computed from this document from one computed from the last.
  const stored = withPrintSet(doc, printVersionOf(row) + 1)
  db.update(designs)
    .set({
      name: stored.name,
      author: stored.author,
      license: stored.license,
      doc: stored as unknown as Record<string, unknown>,
      updatedAt: new Date().toISOString(),
    })
    .where(eq(designs.id, row.id))
    .run()
  const next = findRow(db, id)!
  return { design: stored, summary: toSummary(next) }
}

/** Hide a design from every list and from the applied slot. Returns whether a row changed. */
export function archiveDesign(designId: string, db: Db = getDb()): boolean {
  const row = findRow(db, designId.trim())
  if (!row || row.archivedAt !== null) return false
  db.update(designs)
    .set({ archivedAt: new Date().toISOString(), isActive: 0 })
    .where(eq(designs.id, row.id))
    .run()
  return true
}

/** Bring an archived design back. Returns whether a row changed. */
export function restoreDesign(designId: string, db: Db = getDb()): boolean {
  const row = findRow(db, designId.trim())
  if (!row || row.archivedAt === null) return false
  db.update(designs)
    .set({ archivedAt: null, updatedAt: new Date().toISOString() })
    .where(eq(designs.id, row.id))
    .run()
  return true
}

/**
 * Make one design the applied one. `null` clears the slot, which is how a
 * built-in palette becomes active again: built-ins are code, so "active design
 * is a built-in" is represented by no active row at all.
 */
export function setActiveDesign(designId: string | null, db: Db = getDb()): DesignSystem | null {
  if (designId === null) {
    clearActive(db)
    return null
  }
  const id = designId.trim()
  if (isBuiltinDesignId(id)) {
    // A built-in needs no row; clearing the slot is the same state.
    clearActive(db)
    return null
  }
  const row = findRow(db, id)
  if (!row) throw new DesignConflictError(`No design with id "${id}".`)
  if (row.archivedAt !== null) throw new DesignConflictError(`Design "${id}" is archived.`)
  clearActive(db)
  db.update(designs).set({ isActive: 1 }).where(eq(designs.id, row.id)).run()
  return toDocument({ ...row, isActive: 1 })
}

/** Clear the applied slot. One statement keeps the single-active invariant. */
function clearActive(db: Db): void {
  db.update(designs).set({ isActive: 0 }).where(eq(designs.isActive, 1)).run()
}

/** Document ids the learner already uses, for an import that must not collide. */
export function designIds(db: Db = getDb()): string[] {
  return db
    .select({ id: designs.designId })
    .from(designs)
    .orderBy(asc(designs.designId))
    .all()
    .map((r) => r.id)
}
