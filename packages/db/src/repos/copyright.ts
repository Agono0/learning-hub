/**
 * Shared material and copyright (spec SOC-504). Rules live in `@learning-hub/core/moderation`; this
 * file reads and writes `library_licences` and `library_takedowns`. Publishing records the author's
 * word that the work is theirs, a copyright report waits for a person, a takedown hides the item
 * from new downloads and leaves local copies alone, and the author may attach one response.
 */
import { and, desc, eq } from 'drizzle-orm'
import {
  canRespond,
  publishingPaused,
  validateCopyrightReport,
  validatePublish,
  type CopyrightError,
  type TakedownState,
} from '@learning-hub/core/moderation'
import { getDb, type LearningHubDB } from '../client'
import { libraryLicences, libraryTakedowns } from '../schema'

export type CopyrightRowError = CopyrightError | { code: 'not_found' } | { code: 'publish_paused' }

export interface TakedownView {
  id: string
  itemId: string
  reporter: string
  originalWork: string
  relationship: string
  body: string | null
  state: TakedownState
  authorResponse: string | null
  createdAt: number
  decidedAt: number | null
}

function toView(row: typeof libraryTakedowns.$inferSelect): TakedownView {
  return {
    id: row.id,
    itemId: row.itemId,
    reporter: row.reporter,
    originalWork: row.originalWork,
    relationship: row.relationship,
    body: row.body,
    state: row.state,
    authorResponse: row.authorResponse,
    createdAt: row.createdAt,
    decidedAt: row.decidedAt,
  }
}

/** Records the licence and the author's word at publish time, and refuses a paused author. */
export function recordPublish(
  input: {
    itemId: string
    author: string
    rightsConfirmed: boolean
    licence?: string | null
    now: number
  },
  database?: LearningHubDB,
): { ok: true } | { ok: false; error: CopyrightRowError } {
  const db = database ?? getDb()
  const checked = validatePublish(input)
  if (!checked.ok) return checked
  if (publishingPaused(takedownsOf(input.author, input.now, db), input.now)) {
    return { ok: false, error: { code: 'publish_paused' } }
  }
  db.insert(libraryLicences)
    .values({
      itemId: input.itemId,
      author: input.author,
      rightsConfirmed: true,
      licence: input.licence?.trim() || null,
      at: input.now,
    })
    .onConflictDoUpdate({
      target: libraryLicences.itemId,
      set: { rightsConfirmed: true, licence: input.licence?.trim() || null, at: input.now },
    })
    .run()
  return { ok: true }
}

export function licenceFor(itemId: string, database?: LearningHubDB) {
  const db = database ?? getDb()
  const row = db.select().from(libraryLicences).where(eq(libraryLicences.itemId, itemId)).get()
  return row ? { itemId: row.itemId, author: row.author, licence: row.licence, at: row.at } : null
}

/** When each takedown was decided for one author, for the publishing pause rule. */
function takedownsOf(author: string, now: number, db: LearningHubDB): number[] {
  void now
  return db
    .select()
    .from(libraryTakedowns)
    .where(eq(libraryTakedowns.reporter, author))
    .all()
    .filter((r) => r.state === 'taken_down')
    .map((r) => r.decidedAt ?? r.createdAt)
}

/** A copyright report waits for a person: nothing here decides it automatically. */
export function fileCopyrightReport(
  input: {
    id: string
    itemId: string
    guildId: number
    reporter: string
    originalWork: string
    relationship: string
    body?: string
  },
  now: number,
  database?: LearningHubDB,
): { ok: true; report: TakedownView } | { ok: false; error: CopyrightRowError } {
  const db = database ?? getDb()
  const checked = validateCopyrightReport(input)
  if (!checked.ok) return checked
  const row: typeof libraryTakedowns.$inferInsert = {
    id: input.id,
    itemId: input.itemId,
    guildId: input.guildId,
    reporter: input.reporter,
    originalWork: input.originalWork.trim(),
    relationship: input.relationship.trim(),
    body: input.body?.trim() || null,
    state: 'reported',
    createdAt: now,
  }
  db.insert(libraryTakedowns).values(row).run()
  return { ok: true, report: toView(row as typeof libraryTakedowns.$inferSelect) }
}

/** The copyright queue a leader or officer reviews, oldest first. */
export function copyrightQueue(
  guildId: number,
  now: number,
  database?: LearningHubDB,
): TakedownView[] {
  void now
  const db = database ?? getDb()
  return db
    .select()
    .from(libraryTakedowns)
    .where(and(eq(libraryTakedowns.guildId, guildId), eq(libraryTakedowns.state, 'reported')))
    .orderBy(desc(libraryTakedowns.createdAt))
    .all()
    .map(toView)
}

/** A takedown hides the item from the library and from new downloads. Local copies stay. */
export function takeDown(
  input: { id: string; decidedBy: string },
  now: number,
  database?: LearningHubDB,
): { ok: true; report: TakedownView } | { ok: false; error: CopyrightRowError } {
  const db = database ?? getDb()
  const row = db.select().from(libraryTakedowns).where(eq(libraryTakedowns.id, input.id)).get()
  if (!row) return { ok: false, error: { code: 'not_found' } }
  db.update(libraryTakedowns)
    .set({ state: 'taken_down', decidedBy: input.decidedBy, decidedAt: now })
    .where(eq(libraryTakedowns.id, input.id))
    .run()
  const after = db.select().from(libraryTakedowns).where(eq(libraryTakedowns.id, input.id)).get()!
  return { ok: true, report: toView(after) }
}

export function restoreItem(
  input: { id: string; decidedBy: string },
  now: number,
  database?: LearningHubDB,
): { ok: true; report: TakedownView } | { ok: false; error: CopyrightRowError } {
  const db = database ?? getDb()
  const row = db.select().from(libraryTakedowns).where(eq(libraryTakedowns.id, input.id)).get()
  if (!row) return { ok: false, error: { code: 'not_found' } }
  db.update(libraryTakedowns)
    .set({ state: 'restored', decidedBy: input.decidedBy, decidedAt: now })
    .where(eq(libraryTakedowns.id, input.id))
    .run()
  const after = db.select().from(libraryTakedowns).where(eq(libraryTakedowns.id, input.id)).get()!
  return { ok: true, report: toView(after) }
}

/** The author attaches one response, and it stays with the report. */
export function respondToTakedown(
  input: { id: string; author: string; body: string },
  database?: LearningHubDB,
): { ok: true } | { ok: false; error: CopyrightRowError } {
  const db = database ?? getDb()
  const row = db.select().from(libraryTakedowns).where(eq(libraryTakedowns.id, input.id)).get()
  if (!row) return { ok: false, error: { code: 'not_found' } }
  const licence = licenceFor(row.itemId, db)
  const allowed = canRespond(row.state, row.authorResponse, licence?.author === input.author)
  if (!allowed.ok) return allowed
  db.update(libraryTakedowns)
    .set({ authorResponse: input.body.trim() })
    .where(eq(libraryTakedowns.id, input.id))
    .run()
  return { ok: true }
}

/** What the item page shows after a takedown, and whether a new download is still offered. */
export function itemState(
  itemId: string,
  database?: LearningHubDB,
): { state: TakedownState | null; downloadable: boolean; licence: string | null } {
  const db = database ?? getDb()
  const row = db
    .select()
    .from(libraryTakedowns)
    .where(and(eq(libraryTakedowns.itemId, itemId), eq(libraryTakedowns.state, 'taken_down')))
    .get()
  return {
    state: (row?.state as TakedownState | undefined) ?? null,
    downloadable: !row,
    licence: licenceFor(itemId, db)?.licence ?? null,
  }
}
