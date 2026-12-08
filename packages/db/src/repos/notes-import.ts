/**
 * Notes import jobs: dry run, confirm, rollback, saved mappings, export reads.
 *
 * The flow this repository implements is spec 15.6:
 * 1. `createImportJob` stores a dry-run report and the fingerprint of the exact
 *    input it described. No note is touched (IPT-001 rule 1).
 * 2. `confirmImportJob` requires that same fingerprint, creates the notes and
 *    their bullets/links in ONE transaction, records where every row came from,
 *    and marks the job completed (rules 6 and 10).
 * 3. `rollbackImportJob` deletes exactly the rows that job created, refusing
 *    any row the user edited afterwards, and reports what it kept (IPT-004).
 *
 * Notes are created here rather than through `createNote` because a bulk import
 * must map source keys to new ids and create links between pages that are all
 * being inserted in the same transaction. The link and bullet rules are the
 * same ones `createNote` uses: `wikilinkParse` for links, `parseBullets` for
 * outline rows.
 */
import { and, desc, eq, inArray, ne } from 'drizzle-orm'
import type { ContentScope } from './content-scope'
import { inCurriculumWorkspace } from './curriculum-scope'
import {
  isIsoTimestamp,
  isNoteStatus,
  isSupertagKey,
  parseBullets,
  wikilinkParse,
  type SupertagKey,
} from '@learning-hub/core/notes'
import { planRepeatImport, type RepeatImportChoice } from '@learning-hub/core/import/identity'
import { type PARStatus } from '@learning-hub/core/types'
import { getDb, type LearningHubDB } from '../client'
import { getOwnerActorId } from './owner-auth'
import {
  importJobs,
  importMappings,
  importedObjects,
  noteBullets,
  noteLinks,
  notes,
  workspaceMembers,
  type ImportJobSource,
} from '../schema'
import { ValidationError } from '../review-service'
import { withTransaction } from '../transaction'
import { inCurriculumWorkspace } from './curriculum-scope'

export type ImportJobRow = typeof importJobs.$inferSelect
export type ImportMappingRow = typeof importMappings.$inferSelect
export type ImportedObjectRow = typeof importedObjects.$inferSelect

/** One page (or CSV record) as the confirm step receives it. */
export interface ImportableNote {
  /** Path inside the imported folder, lower-cased; the repeat-import identity. */
  sourceKey: string
  title: string
  content: string
  /** Page properties from frontmatter or a mapped CSV row. */
  properties?: Record<string, string>
  /** Folder path the page came from, kept so an export can mirror it. */
  folderPath?: string
  /**
   * Values a source can carry that a note has its own columns for. Only a
   * notes CSV this app wrote fills these in; everything else leaves them
   * undefined and gets the defaults below. Every one is re-checked before it
   * reaches a column, because the job payload is stored text.
   */
  status?: string
  supertag?: string
  createdAt?: string
  updatedAt?: string
}

/**
 * The note columns a source may set, each checked, with the import time as the
 * fallback.
 *
 * A timestamp in the future is refused: it would make the note look edited
 * after the import and stop a rollback from removing it.
 */
function sourceColumns(
  note: ImportableNote,
  now: string,
): { status: PARStatus; supertag: SupertagKey | null; createdAt: string; updatedAt: string } {
  const status: PARStatus = note.status && isNoteStatus(note.status) ? note.status : 'inbox'
  const supertag: SupertagKey | null =
    note.supertag && isSupertagKey(note.supertag) ? note.supertag : null
  const past = (value: string | undefined): string | undefined => {
    if (!value || !isIsoTimestamp(value)) return undefined
    return Date.parse(value) > Date.parse(now) ? undefined : value
  }
  const createdAt = past(note.createdAt) ?? now
  // A note cannot have been updated before it was created; without its own
  // updated time, the created time is the honest one.
  const updatedAt = past(note.updatedAt) ?? createdAt
  return { status, supertag, createdAt, updatedAt }
}

export interface CreateImportJobInput {
  source: ImportJobSource
  fingerprint: string
  fileName?: string | null
  report: Record<string, unknown>
  mapping?: Record<string, unknown> | null
  /** Parsed pages/records the report describes; the confirm step uses these. */
  payload?: Record<string, unknown> | null
  counts?: Record<string, number> | null
  requestedBy?: string
}

/** Store a dry-run report. Returns the job the confirm step will reference. */
export function createImportJob(
  input: CreateImportJobInput,
  opts: { db?: LearningHubDB } = {},
): ImportJobRow {
  const db = opts.db ?? getDb()
  const [row] = db
    .insert(importJobs)
    .values({
      source: input.source,
      status: 'dry_run',
      fingerprint: input.fingerprint,
      fileName: input.fileName ?? null,
      report: input.report,
      mapping: input.mapping ?? null,
      payload: input.payload ?? null,
      counts: input.counts ?? null,
      requestedBy: input.requestedBy ?? 'local',
    })
    .returning()
    .all()
  return row!
}

export function getImportJob(id: number, opts: { db?: LearningHubDB } = {}): ImportJobRow | null {
  const db = opts.db ?? getDb()
  const [row] = db.select().from(importJobs).where(eq(importJobs.id, id)).limit(1).all()
  return row ?? null
}

/**
 * The import job, only when it is the caller's (#7089).
 *
 * `import_jobs.requestedBy` records who asked for the dry run. Until the route passed the principal
 * every job was written as 'local', so those rows belong to the install rather than to any one person
 * and answer null here rather than to whoever asks: a predicate that admitted 'local' would admit
 * everyone, which is the hole this function exists to close.
 */
export function getImportJobInScope(
  scope: { actorId: string },
  id: number,
  opts: { db?: LearningHubDB } = {},
): ImportJobRow | null {
  const db = opts.db ?? getDb()
  const [row] = db.select().from(importJobs).where(eq(importJobs.id, id)).limit(1).all()
  if (!row) return null
  return importJobIsCallers(scope, row, { db }) ? row : null
}

/**
 * Whether a job is the caller's (#7089).
 *
 * A job written before the route passed the principal says 'local'. That is not nobody's job, it is
 * the job of an install that had one person: it is admitted when this install has exactly one actor,
 * where there is only one possible owner and therefore no hole, and refused otherwise, where 'local'
 * would name every caller at once. The check reads the owner row and asks whether any workspace
 * membership names a different actor - one indexed lookup with `limit 1`, not a count of the tree.
 */
export function importJobIsCallers(
  scope: { actorId: string },
  row: ImportJobRow,
  opts: { db?: LearningHubDB } = {},
): boolean {
  if (row.requestedBy === scope.actorId) return true
  if (row.requestedBy !== 'local') return false
  const db = opts.db ?? getDb()
  if (getOwnerActorId({ db }) !== scope.actorId) return false
  const anotherActor = db
    .select({ actorId: workspaceMembers.actorId })
    .from(workspaceMembers)
    .where(ne(workspaceMembers.actorId, scope.actorId))
    .limit(1)
    .get()
  return !anotherActor
}

/** Newest first; a job list is a history, not a queue. */
export function listImportJobs(limit = 20, opts: { db?: LearningHubDB } = {}): ImportJobRow[] {
  const db = opts.db ?? getDb()
  return db.select().from(importJobs).orderBy(desc(importJobs.id)).limit(limit).all()
}

/** Record a failed dry run or confirm, so the user sees why nothing was imported. */
export function failImportJob(
  id: number,
  reason: string,
  opts: { db?: LearningHubDB } = {},
): ImportJobRow | null {
  const db = opts.db ?? getDb()
  const [row] = db
    .update(importJobs)
    .set({ status: 'failed', failedReason: reason })
    .where(eq(importJobs.id, id))
    .returning()
    .all()
  return row ?? null
}

export interface ConfirmImportResult {
  job: ImportJobRow
  created: number
  /** Duplicates the user chose to create on purpose (IPT-004 choice "copy"). */
  copied: number
  /** Existing notes updated in place (choice "update"). */
  updated: number
  /** Matches left alone (the default choice, "skip"). */
  skipped: number
  links: number
  bullets: number
}

/**
 * Confirm a dry run and write the notes.
 *
 * Refusals (all before any write):
 * - unknown job id;
 * - a job that is not a dry run any more (double confirm, rollback, failure);
 * - a fingerprint that does not match the report the user read (IPT-001 rule 6).
 *
 * The repeat-import choice is applied inside the same transaction that reads
 * the provenance table, so two confirms cannot both decide a source is new and
 * create it twice (IPT-004 rule 9).
 */
export function confirmImportJob(
  scope: { readonly workspaceId: string | null },
  id: number,
  input: {
    fingerprint: string
    notes: readonly ImportableNote[]
    choice?: RepeatImportChoice
  },
  opts: { db?: LearningHubDB; nowIso?: string } = {},
): ConfirmImportResult {
  const db = opts.db ?? getDb()
  if (scope === undefined || scope === null)
    throw new Error(
      "confirmImportJob: a write needs a scope and the caller passed none (MIG-002, #2421). Pass { workspaceId } - null means the install's own content.",
    )
  const workspaceId = scope.workspaceId ?? null
  const now = opts.nowIso ?? new Date().toISOString()
  const job = getImportJob(id, { db })
  if (!job) throw new ValidationError(`import job ${id} not found`)
  if (job.status !== 'dry_run') {
    throw new ValidationError(`import job ${id} is ${job.status}, not a dry run`)
  }
  if (job.fingerprint !== input.fingerprint) {
    throw new ValidationError(
      'the input changed since the dry run; run the dry run again before confirming',
    )
  }

  return withTransaction((tx) => {
    const titleToId = new Map<string, number>()
    for (const row of tx.select({ id: notes.id, title: notes.title }).from(notes).all()) {
      // First writer wins, matching how wikilink resolution already behaves.
      if (!titleToId.has(row.title)) titleToId.set(row.title, row.id)
    }

    const existingRows = tx
      .select()
      .from(importedObjects)
      .where(eq(importedObjects.sourceKind, job.source))
      .all()
    const plan = planRepeatImport(
      input.notes.map((note) => ({
        sourceKind: job.source,
        sourceKey: note.sourceKey.toLowerCase(),
      })),
      existingRows.map((row) => ({
        sourceKind: row.sourceKind,
        sourceKey: row.sourceKey,
        objectType: row.objectType,
        objectId: row.objectId,
      })),
      input.choice ?? 'skip',
    )
    const byKey = new Map(input.notes.map((note) => [note.sourceKey.toLowerCase(), note]))

    const provenance: (typeof importedObjects.$inferInsert)[] = []
    /** Every note this confirm touched, so links can be recomputed after. */
    const touchedIds: number[] = []
    let created = 0
    let copied = 0
    let updated = 0
    let bullets = 0

    const writeNote = (note: ImportableNote, copy: boolean): number => {
      const fields: Record<string, string> = { ...(note.properties ?? {}) }
      // Reserved provenance keys. A user property with the same name is
      // overwritten on purpose: these are what make repeat import and export
      // paths work, and the dry run already showed the properties.
      fields['source_path'] = note.sourceKey
      if (note.folderPath) fields['source_folder'] = note.folderPath
      fields['source_kind'] = job.source
      fields['import_job_id'] = String(job.id)
      if (copy) fields['import_copy'] = 'true'
      const title = copy ? uniqueTitle(note.title, titleToId) : note.title
      const columns = sourceColumns(note, now)
      const [inserted] = tx
        .insert(notes)
        .values({
          workspaceId,
          title,
          content: note.content,
          fields,
          status: columns.status,
          supertag: columns.supertag,
          createdAt: columns.createdAt,
          updatedAt: columns.updatedAt,
        })
        .returning()
        .all()
      const noteId = inserted!.id
      if (!titleToId.has(title)) titleToId.set(title, noteId)
      provenance.push({
        jobId: job.id,
        objectType: 'note',
        objectId: noteId,
        sourceKind: job.source,
        sourceKey: note.sourceKey.toLowerCase(),
        importedAt: now,
      })
      const parsedBullets = parseBullets(note.content)
      if (parsedBullets.length > 0) {
        tx.insert(noteBullets)
          .values(
            parsedBullets.map((bullet) => ({
              workspaceId,
              noteId,
              content: bullet.content,
              position: bullet.position,
            })),
          )
          .run()
        bullets += parsedBullets.length
      }
      return noteId
    }

    for (const item of plan.create) {
      const note = byKey.get(item.sourceKey)
      if (!note) continue
      touchedIds.push(writeNote(note, false))
      created += 1
    }
    for (const item of plan.copy) {
      const note = byKey.get(item.incoming.sourceKey)
      if (!note) continue
      touchedIds.push(writeNote(note, true))
      copied += 1
    }
    for (const item of plan.update) {
      const note = byKey.get(item.incoming.sourceKey)
      if (!note) continue
      const [existingNote] = tx
        .select()
        .from(notes)
        .where(eq(notes.id, item.existing.objectId))
        .limit(1)
        .all()
      if (!existingNote) {
        // Provenance points at a row that is gone; create it again rather than
        // silently losing the page.
        touchedIds.push(writeNote(note, false))
        created += 1
        continue
      }
      // Update only what the source provides: title and body always, properties
      // merged so a user-edited property the source does not mention survives
      // (IPT-004 rule 3).
      const fields: Record<string, string> = { ...(existingNote.fields ?? {}) }
      for (const [key, value] of Object.entries(note.properties ?? {})) fields[key] = value
      fields['source_path'] = note.sourceKey
      if (note.folderPath) fields['source_folder'] = note.folderPath
      fields['source_kind'] = job.source
      fields['import_job_id'] = String(job.id)
      // Status and supertag follow the source when it names one, so a repeat
      // import of the same table does not quietly demote a note to the inbox.
      // The created time and the id stay the ones the existing row already has.
      const sourceStatus = note.status && isNoteStatus(note.status) ? note.status : undefined
      const sourceSupertag =
        note.supertag && isSupertagKey(note.supertag) ? note.supertag : undefined
      tx.update(notes)
        .set({
          title: note.title,
          content: note.content,
          fields,
          ...(sourceStatus ? { status: sourceStatus } : {}),
          ...(sourceSupertag ? { supertag: sourceSupertag } : {}),
          updatedAt: now,
        })
        .where(eq(notes.id, existingNote.id))
        .run()
      tx.delete(noteBullets).where(eq(noteBullets.noteId, existingNote.id)).run()
      const parsedBullets = parseBullets(note.content)
      if (parsedBullets.length > 0) {
        tx.insert(noteBullets)
          .values(
            parsedBullets.map((bullet) => ({
              workspaceId,
              noteId: existingNote.id,
              content: bullet.content,
              position: bullet.position,
            })),
          )
          .run()
        bullets += parsedBullets.length
      }
      if (!titleToId.has(note.title)) titleToId.set(note.title, existingNote.id)
      touchedIds.push(existingNote.id)
      updated += 1
    }

    // Links last, so a page can link forward to a page created later in the
    // same import. Unresolved targets were already degraded to plain text by
    // the core importer; anything still wrapped in [[ ]] resolves here or not
    // at all, which is the same rule a manual note follows.
    let links = 0
    for (const note of input.notes) {
      const fromId = titleToId.get(note.title)
      if (!fromId || !touchedIds.includes(fromId)) continue
      for (const target of wikilinkParse(note.content)) {
        const toId = titleToId.get(target)
        if (!toId || toId === fromId) continue
        const existingLink = tx
          .select({ id: noteLinks.id })
          .from(noteLinks)
          .where(and(eq(noteLinks.fromNoteId, fromId), eq(noteLinks.toNoteId, toId)))
          .limit(1)
          .get()
        if (existingLink) continue
        tx.insert(noteLinks)
          .values({ workspaceId, fromNoteId: fromId, toNoteId: toId, type: 'related' })
          .run()
        links += 1
      }
    }

    if (provenance.length > 0) tx.insert(importedObjects).values(provenance).run()

    const [updatedJob] = tx
      .update(importJobs)
      .set({
        status: 'completed',
        confirmedAt: now,
        completedAt: now,
        counts: {
          ...(job.counts ?? {}),
          created,
          copied,
          updated,
          skipped: plan.skip.length,
          links,
          bullets,
        },
      })
      .where(eq(importJobs.id, job.id))
      .returning()
      .all()

    return {
      job: updatedJob!,
      created,
      copied,
      updated,
      skipped: plan.skip.length,
      links,
      bullets,
    }
  }, db)
}

/** "Title (2)", "Title (3)" … for a copy whose title is already taken. */
function uniqueTitle(title: string, taken: Map<string, number>): string {
  if (!taken.has(title)) return title
  for (let n = 2; n < 100; n += 1) {
    const candidate = `${title} (${n})`
    if (!taken.has(candidate)) return candidate
  }
  return `${title} ${Date.now()}`
}

export interface RollbackResult {
  removed: number
  /** Notes kept because the user edited them after the import. */
  kept: { id: number; title: string; reason: string }[]
  job: ImportJobRow
}

/**
 * Undo one import job.
 *
 * Deletes only notes this job created AND that still carry the import's
 * timestamp; a note edited since is kept and listed (IPT-004 rule 7). Bullets
 * and links that belong to a removed note go with it. Attachment files are not
 * touched because the media store does not exist yet.
 */
export function rollbackImportJob(
  id: number,
  opts: { db?: LearningHubDB; nowIso?: string } = {},
): RollbackResult {
  const db = opts.db ?? getDb()
  const now = opts.nowIso ?? new Date().toISOString()
  const job = getImportJob(id, { db })
  if (!job) throw new ValidationError(`import job ${id} not found`)
  if (job.status !== 'completed') {
    throw new ValidationError(
      `import job ${id} is ${job.status}; only a completed import can be rolled back`,
    )
  }

  return withTransaction((tx) => {
    const objects = tx.select().from(importedObjects).where(eq(importedObjects.jobId, job.id)).all()
    const noteIds = objects.filter((row) => row.objectType === 'note').map((row) => row.objectId)
    const kept: RollbackResult['kept'] = []
    let removed = 0

    const rows =
      noteIds.length === 0
        ? []
        : tx
            .select({ id: notes.id, title: notes.title, updatedAt: notes.updatedAt })
            .from(notes)
            .where(inArray(notes.id, noteIds))
            .all()
    const byId = new Map(rows.map((row) => [row.id, row]))
    for (const object of objects) {
      if (object.objectType !== 'note') continue
      const note = byId.get(object.objectId)
      if (!note) continue // already gone; nothing to remove
      if (note.updatedAt > object.importedAt) {
        kept.push({
          id: note.id,
          title: note.title,
          reason: 'edited after the import; kept to avoid losing your changes',
        })
        continue
      }
      tx.delete(noteBullets).where(eq(noteBullets.noteId, note.id)).run()
      tx.delete(noteLinks)
        .where(
          // drizzle has no OR-helper import here; two deletes keep it explicit.
          eq(noteLinks.fromNoteId, note.id),
        )
        .run()
      tx.delete(noteLinks).where(eq(noteLinks.toNoteId, note.id)).run()
      tx.delete(notes).where(eq(notes.id, note.id)).run()
      removed += 1
    }

    tx.delete(importedObjects).where(eq(importedObjects.jobId, job.id)).run()
    const [updated] = tx
      .update(importJobs)
      .set({ status: 'rolled_back', rolledBackAt: now })
      .where(eq(importJobs.id, job.id))
      .returning()
      .all()
    return { removed, kept, job: updated! }
  }, db)
}

/**
 * Undo one import job, only when it is the caller's (#7089).
 *
 * The rollback deletes the notes the job created, so an id from another caller is not a 404 to be
 * reported politely: it must not reach the delete at all. A job that is not the caller's answers the
 * same `ValidationError` a missing job does, and nothing is removed.
 */
export function rollbackImportJobInScope(
  scope: { actorId: string },
  id: number,
  opts: { db?: LearningHubDB; nowIso?: string } = {},
): RollbackResult {
  const db = opts.db ?? getDb()
  if (!getImportJobInScope(scope, id, { db }))
    throw new ValidationError(`import job ${id} not found`)
  return rollbackImportJob(id, opts)
}

/** Provenance rows for a source kind, newest first (repeat-import matching). */
export function listImportedObjects(
  sourceKind: string,
  opts: { db?: LearningHubDB; limit?: number } = {},
): ImportedObjectRow[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(importedObjects)
    .where(eq(importedObjects.sourceKind, sourceKind))
    .orderBy(desc(importedObjects.id))
    .limit(opts.limit ?? 10_000)
    .all()
}

export interface SaveMappingInput {
  name: string
  sourceKind: ImportJobSource
  sourceShape: string
  mapping: Record<string, unknown>
}

/** Create or replace a named mapping. The name is the key a user sees. */
export function saveImportMapping(
  input: SaveMappingInput,
  opts: { db?: LearningHubDB; nowIso?: string } = {},
): ImportMappingRow {
  const db = opts.db ?? getDb()
  const now = opts.nowIso ?? new Date().toISOString()
  const existing = findImportMappingByName(input.name, { db })
  if (existing) {
    const [row] = db
      .update(importMappings)
      .set({
        sourceKind: input.sourceKind,
        sourceShape: input.sourceShape,
        mapping: input.mapping,
        updatedAt: now,
      })
      .where(eq(importMappings.id, existing.id))
      .returning()
      .all()
    return row!
  }
  const [row] = db
    .insert(importMappings)
    .values({
      name: input.name,
      sourceKind: input.sourceKind,
      sourceShape: input.sourceShape,
      mapping: input.mapping,
      createdAt: now,
      updatedAt: now,
    })
    .returning()
    .all()
  return row!
}

export function findImportMappingByName(
  name: string,
  opts: { db?: LearningHubDB } = {},
): ImportMappingRow | null {
  const db = opts.db ?? getDb()
  const [row] = db.select().from(importMappings).where(eq(importMappings.name, name)).limit(1).all()
  return row ?? null
}

export function listImportMappings(opts: { db?: LearningHubDB } = {}): ImportMappingRow[] {
  const db = opts.db ?? getDb()
  return db.select().from(importMappings).orderBy(desc(importMappings.updatedAt)).all()
}

export interface NotesExportBundle {
  notes: (typeof notes.$inferSelect)[]
  bullets: (typeof noteBullets.$inferSelect)[]
  links: (typeof noteLinks.$inferSelect)[]
}

/**
 * Read the notes an export covers: the whole workspace, or one note with its
 * own bullets and links. A scoped export is marked as scoped in the manifest,
 * so a restore cannot confuse it with a full one (XAR-001 rule 7).
 */
export function collectNotesForExport(
  opts: { noteId?: number; limit?: number; db?: LearningHubDB; scope?: ContentScope } = {},
): NotesExportBundle {
  const db = opts.db ?? getDb()
  const limit = opts.limit ?? 5000
  if (opts.noteId !== undefined) {
    const noteRows = db
      .select()
      .from(notes)
      .where(
        and(
          eq(notes.id, opts.noteId),
          opts.scope ? inCurriculumWorkspace(notes.workspaceId, opts.scope.workspaceId) : undefined,
        ),
      )
      .limit(1)
      .all()
    if (noteRows.length === 0) return { notes: [], bullets: [], links: [] }
    const bullets = db.select().from(noteBullets).where(eq(noteBullets.noteId, opts.noteId)).all()
    const links = db.select().from(noteLinks).where(eq(noteLinks.fromNoteId, opts.noteId)).all()
    return { notes: noteRows, bullets, links }
  }
  const noteRows = db
    .select()
    .from(notes)
    .where(opts.scope ? inCurriculumWorkspace(notes.workspaceId, opts.scope.workspaceId) : undefined)
    .orderBy(notes.id)
    .limit(limit)
    .all()
  const ids = noteRows.map((row) => row.id)
  const bullets =
    ids.length === 0
      ? []
      : db.select().from(noteBullets).where(inArray(noteBullets.noteId, ids)).all()
  const links =
    ids.length === 0
      ? []
      : db.select().from(noteLinks).where(inArray(noteLinks.fromNoteId, ids)).all()
  return { notes: noteRows, bullets, links }
}
