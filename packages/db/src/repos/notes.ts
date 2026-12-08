/**
 * Notes repository — note catalog, backlinks, wikilinks, and bullet outliner bookkeeping.
 *
 * Implements Luhmann's Zettelkasten slip-box principles (Luhmann 1981) and
 * networked thought graphs with bi-directional wikilinks.
 */
import { rowLimit } from '../limits'
import { and, desc, eq, isNull, like, or, sql, type SQL } from 'drizzle-orm'
import {
  bulletSyncPlan,
  extractBacklinks,
  parseBullets,
  wikilinkParse,
} from '@learning-hub/core/notes'
import { getDb, type LearningHubDB } from '../client'
import { noteBullets, noteLinks, notes } from '../schema'
import { clearCardNoteLinksForNote } from './note-card-links'
import {
  computeRecordNaturalKey,
  pendingKeyChangeTombstone,
  recordDeletionTombstone,
} from '../sync'
import { withTransaction } from '../transaction'
import { installScopeMatches } from './install-scope'

export type NoteRow = typeof notes.$inferSelect
export type NoteBulletRow = typeof noteBullets.$inferSelect
export type NoteLinkRow = typeof noteLinks.$inferSelect

export interface CreateNoteInput {
  title: string
  content?: string
  supertag?: 'BIBLIDEF' | 'DEFINITION' | 'THEOREM' | 'PERSON' | 'BOOK' | 'CORNELL' | null
  fields?: Record<string, string> | null
  status?: 'inbox' | 'project' | 'area' | 'resource' | 'archive'
  deckId?: number | null
}

export interface PatchNoteInput {
  title?: string
  content?: string
  supertag?: 'BIBLIDEF' | 'DEFINITION' | 'THEOREM' | 'PERSON' | 'BOOK' | 'CORNELL' | null
  fields?: Record<string, string> | null
  status?: 'inbox' | 'project' | 'area' | 'resource' | 'archive'
}

export interface NoteDetail {
  note: NoteRow
  bullets: NoteBulletRow[]
  links: NoteLinkRow[]
  backlinks: ReturnType<typeof extractBacklinks>
}

/** The filters a note list asks for, before any question about whose notes they are. */
function listConditions(opts: { query?: string | null; projectId?: number }): SQL[] {
  // S3-93: notes-project linking rides the typed-supertag fields JSON
  // (`fields.projectId = String(project.id)`) — no schema change, and the
  // existing PATCH fields path maintains it.
  const conditions: SQL[] = []
  if (opts.projectId !== undefined) {
    conditions.push(sql`json_extract(${notes.fields}, '$.projectId') = ${String(opts.projectId)}`)
  }
  const q = opts.query?.trim()
  if (q) {
    conditions.push(or(like(notes.title, `%${q}%`), like(notes.content, `%${q}%`))!)
  }
  return conditions
}

function listRows(db: LearningHubDB, conditions: SQL[], limit: number): NoteRow[] {
  if (conditions.length > 0) {
    return db
      .select()
      .from(notes)
      .where(and(...conditions))
      .orderBy(desc(notes.updatedAt))
      .limit(rowLimit(limit))
      .all()
  }
  return db.select().from(notes).orderBy(desc(notes.updatedAt)).limit(rowLimit(limit)).all()
}

/**
 * List notes with optional text query filtering across title and content.
 *
 * Every workspace's notes, because it asks nothing about whose they are: a caller that answers a
 * request has to say which workspace it is listing, which is `listNotesInScope` (#7089).
 */
export function listNotes(
  opts: {
    query?: string | null
    /** S3-93: only notes whose `fields.projectId` links to this task project. */
    projectId?: number
    limit?: number
    db?: LearningHubDB
  } = {},
): NoteRow[] {
  const db = opts.db ?? getDb()
  return listRows(db, listConditions(opts), opts.limit ?? 100)
}

/**
 * The notes in one workspace, with the same filters (#7089).
 *
 * `GET /api/notes` took no scope at all, so the list showed every workspace's notes to anyone
 * holding `content.read` - the read half of the hole `notes/[id]` had, and the wider half, because
 * it needs no id. A null scope is the install's own content, and it matches null rather than
 * matching everything.
 */
export function listNotesInScope(
  scope: NoteScope,
  opts: {
    query?: string | null
    /** S3-93: only notes whose `fields.projectId` links to this task project. */
    projectId?: number
    limit?: number
    db?: LearningHubDB
  } = {},
): NoteRow[] {
  const db = opts.db ?? getDb()
  const workspaceId = requireScope(scope, 'listNotesInScope')
  return listRows(db, [...listConditions(opts), sameNoteWorkspace(workspaceId)], opts.limit ?? 100)
}

/** The row, its bullets, its links and the backlinks into it, with no question about whose it is. */
function detailOf(db: LearningHubDB, id: number): NoteDetail | null {
  const [note] = db.select().from(notes).where(eq(notes.id, id)).limit(1).all()
  if (!note) return null

  const bullets = db
    .select()
    .from(noteBullets)
    .where(eq(noteBullets.noteId, id))
    .orderBy(noteBullets.position)
    .all()

  const links = db
    .select()
    .from(noteLinks)
    .where(or(eq(noteLinks.fromNoteId, id), eq(noteLinks.toNoteId, id)))
    .all()

  const allNotes = db.select({ id: notes.id, title: notes.title }).from(notes).all()
  const backlinks = extractBacklinks(allNotes, links, id)

  return { note, bullets, links, backlinks }
}

/**
 * Fetch a full note detail record including its bullets, links, and computed backlinks.
 *
 * By id alone, and that is the whole of its contract: a caller that took the id from an address has
 * to say which workspace it is asking about, which is what `getNoteDetailInScope` is for (#7089).
 */
export function getNoteDetail(id: number, opts: { db?: LearningHubDB } = {}): NoteDetail | null {
  return detailOf(opts.db ?? getDb(), id)
}

/**
 * The note, only when it belongs to the scope (#7089).
 *
 * A capability answers "may this principal act in this workspace", not "is this row in it". The
 * route that takes `[id]` from the address has already checked the capability; this is the second
 * question, asked where the row is read rather than after it. A note in another workspace answers
 * `null`, the same as one that does not exist, because the route's 404 is what keeps an id from
 * being a way to learn that a row exists elsewhere.
 */
export function getNoteDetailInScope(
  scope: NoteScope,
  id: number,
  opts: { db?: LearningHubDB } = {},
): NoteDetail | null {
  const db = opts.db ?? getDb()
  const workspaceId = requireScope(scope, 'getNoteDetailInScope')
  const [row] = db
    .select({ id: notes.id })
    .from(notes)
    .where(and(eq(notes.id, id), sameNoteWorkspace(workspaceId)))
    .limit(1)
    .all()
  return row ? detailOf(db, id) : null
}

/**
 * The workspace a write belongs to (MIG-002, #2421).
 *
 * Required, and explicitly nullable: `null` means the install's own content, which is what a
 * single-device install has (it holds no workspace row at all). It is required so that a caller has
 * to say which of those two it means, and it is checked at runtime because this box cannot run a
 * typecheck: a caller that forgets it throws here, on its first call, instead of writing a row that
 * silently belongs to nobody.
 */
export interface NoteScope {
  readonly workspaceId: string | null
}

/**
 * The notes that belong to a scope.
 *
 * A null workspace is the install's own content: a single-device install holds no workspace row and
 * its notes carry null, so null matches null rather than matching nothing - `eq(column, null)`
 * compiles and never matches, which is the quiet way to lose every row.
 */
export function sameNoteWorkspace(workspaceId: string | null) {
  return workspaceId === null ? isNull(notes.workspaceId) : installScopeMatches(notes.workspaceId, workspaceId)
}

function requireScope(scope: NoteScope | undefined, fn: string): string | null {
  if (scope === undefined || scope === null)
    throw new Error(
      `${fn}: a write needs a scope and the caller passed none (MIG-002, #2421). Pass { workspaceId } - null means the install's own content.`,
    )
  return scope.workspaceId ?? null
}

/**
 * Create a new note, parse internal [[wikilinks]] into note_links, and bullet outlines.
 */
export function createNote(
  scope: NoteScope,
  input: CreateNoteInput,
  opts: { db?: LearningHubDB } = {},
): { note: NoteRow; links: { target: string; noteId: number }[]; bulletsCount: number } {
  const db = opts.db ?? getDb()
  const workspaceId = requireScope(scope, 'createNote')
  const content = input.content ?? ''

  const [note] = db
    .insert(notes)
    .values({
      workspaceId,
      title: input.title,
      content,
      supertag: input.supertag ?? null,
      fields: input.fields ?? null,
      status: input.status ?? 'inbox',
      deckId: input.deckId ?? null,
    })
    .returning()
    .all()

  // wikilinks -> note_links (existing notes only)
  const targets = wikilinkParse(content)
  const resolved: { target: string; noteId: number }[] = []
  for (const target of targets) {
    // The title is resolved inside the caller's own workspace: a body that says [[a title that
    // exists in another workspace]] must not link to it, and must not hand this workspace the id of
    // a note it cannot open. Same scope the row was written under, so an install-level note
    // (workspaceId null) links only to other install-level notes (#7089).
    const [hit] = db
      .select()
      .from(notes)
      .where(and(eq(notes.title, target), sameNoteWorkspace(workspaceId)))
      .limit(1)
      .all()
    if (hit && hit.id !== note!.id) {
      db.insert(noteLinks)
        .values({ workspaceId, fromNoteId: note!.id, toNoteId: hit.id, type: 'related' })
        .run()
      resolved.push({ target, noteId: hit.id })
    }
  }

  // bullets -> note_bullets
  const bullets = parseBullets(content)
  if (bullets.length > 0) {
    db.insert(noteBullets)
      .values(
        bullets.map((b) => ({
          workspaceId,
          noteId: note!.id,
          content: b.content,
          position: b.position,
        })),
      )
      .run()
  }

  return { note: note!, links: resolved, bulletsCount: bullets.length }
}

/**
 * Update an existing note, diffing bullet outlines and reconciling auto-links in a transaction.
 */
export function updateNote(
  scope: NoteScope,
  id: number,
  input: PatchNoteInput,
  opts: { db?: LearningHubDB; nowIso?: string } = {},
): {
  note: NoteRow | null
  bulletsPlan: { created: number; updated: number; removed: number }
  linksCreated: number[]
} {
  const db = opts.db ?? getDb()
  const workspaceId = requireScope(scope, 'updateNote')
  const now = opts.nowIso ?? new Date().toISOString()
  const [existing] = db.select().from(notes).where(eq(notes.id, id)).limit(1).all()
  if (!existing) {
    return {
      note: null,
      bulletsPlan: { created: 0, updated: 0, removed: 0 },
      linksCreated: [],
    }
  }

  const content = input.content ?? existing.content
  const commitKeyChange = pendingKeyChangeTombstone('notes', id, db.$client)

  const plan = withTransaction((tx) => {
    const [updated] = tx
      .update(notes)
      .set({
        title: input.title ?? existing.title,
        content,
        supertag: input.supertag !== undefined ? input.supertag : existing.supertag,
        fields: input.fields !== undefined ? input.fields : existing.fields,
        status: input.status ?? existing.status,
        updatedAt: now,
      })
      .where(eq(notes.id, id))
      .returning()
      .all()

    // Bullet sync
    const rows = tx.select().from(noteBullets).where(eq(noteBullets.noteId, id)).all()
    const syncPlan = bulletSyncPlan(rows, content)
    for (const b of syncPlan.create) {
      tx.insert(noteBullets)
        .values({ workspaceId, noteId: id, content: b.content, position: b.position })
        .run()
    }
    for (const b of syncPlan.update) {
      tx.update(noteBullets)
        .set({ content: b.content, updatedAt: now })
        .where(eq(noteBullets.id, b.id))
        .run()
    }
    for (const b of syncPlan.remove) {
      tx.delete(noteBullets).where(eq(noteBullets.id, b.id)).run()
    }

    // Wikilinks auto-creation
    const targets = wikilinkParse(content)
    const autoCreated: number[] = []
    for (const target of targets) {
      // Resolved in the caller's workspace, for the reason createNote gives above (#7089).
      const hit = tx
        .select()
        .from(notes)
        .where(and(eq(notes.title, target), sameNoteWorkspace(workspaceId)))
        .limit(1)
        .get()
      if (hit && hit.id !== id) {
        const existingLink = tx
          .select()
          .from(noteLinks)
          .where(and(eq(noteLinks.fromNoteId, id), eq(noteLinks.toNoteId, hit.id)))
          .limit(1)
          .get()
        if (!existingLink) {
          tx.insert(noteLinks)
            .values({ workspaceId, fromNoteId: id, toNoteId: hit.id, type: 'related' })
            .run()
          autoCreated.push(hit.id)
        }
      }
    }

    return {
      note: updated!,
      syncPlan: {
        created: syncPlan.create.length,
        updated: syncPlan.update.length,
        removed: syncPlan.remove.length,
      },
      linksCreated: autoCreated,
    }
  })

  if (plan.note) commitKeyChange(plan.note as unknown as Record<string, unknown>)

  return {
    note: plan.note,
    bulletsPlan: plan.syncPlan,
    linksCreated: plan.linksCreated,
  }
}

/**
 * Patch the note, only when it belongs to the scope (#7089).
 *
 * `updateNote` takes a scope and spends it on the rows it creates - the bullets and wikilinks it
 * stamps with the workspace - but the note it edits is selected by id alone, so a caller in one
 * workspace could patch a note in another by naming its id. This asks whose row it is first and
 * answers the same "no note" that a missing row answers, which is what the route's 404 already says.
 */
export function updateNoteInScope(
  scope: NoteScope,
  id: number,
  input: PatchNoteInput,
  opts: { db?: LearningHubDB; nowIso?: string } = {},
): ReturnType<typeof updateNote> {
  const db = opts.db ?? getDb()
  const workspaceId = requireScope(scope, 'updateNoteInScope')
  const [row] = db
    .select({ id: notes.id })
    .from(notes)
    .where(and(eq(notes.id, id), sameNoteWorkspace(workspaceId)))
    .limit(1)
    .all()
  if (!row)
    return { note: null, bulletsPlan: { created: 0, updated: 0, removed: 0 }, linksCreated: [] }
  return updateNote(scope, id, input, opts)
}

/**
 * Delete a note and cascade-delete its bullets and links atomically, recording a tombstone.
 *
 * The cards made from this note's bullets survive, because a card carries its own content and its
 * own schedule. What does not survive is the link: `cards.note_id` and `cards.bullet_id` name rows
 * this call is about to remove, and neither is a foreign key, so they are cleared in the same
 * transaction. A card that kept them would open a note that is gone and draw an edge to nothing on
 * the graph.
 */
export function deleteNote(
  scope: NoteScope,
  id: number,
  opts: { db?: LearningHubDB } = {},
): boolean {
  const db = opts.db ?? getDb()
  // The row has to be in the caller's workspace before anything is read or deleted. `null` is the
  // install's own content, which is what the CLI, the headless server and MCP pass, so the local
  // surfaces keep working and a note in another workspace is not found rather than removed (#7929).
  //
  // This is the same predicate `deleteNoteInScope` uses, moved into the delete itself. Until it was
  // here, the only thing between this function and a cross-workspace delete was the headless
  // server's boot refusal (`apps/server/src/index.ts:84-93`), which is a limit on that host and not
  // a property of the function: a host that served two workspaces would have deleted across them.
  const workspaceId = requireScope(scope, 'deleteNote')
  const [existing] = db
    .select({ title: notes.title })
    .from(notes)
    .where(and(eq(notes.id, id), sameNoteWorkspace(workspaceId)))
    .limit(1)
    .all()

  if (!existing) return false

  withTransaction((tx) => {
    clearCardNoteLinksForNote(tx, id)
    tx.delete(noteBullets).where(eq(noteBullets.noteId, id)).run()
    tx.delete(noteLinks)
      .where(or(eq(noteLinks.fromNoteId, id), eq(noteLinks.toNoteId, id)))
      .run()
    tx.delete(notes).where(eq(notes.id, id)).run()
  })

  const nk = computeRecordNaturalKey('notes', { title: existing.title })
  if (nk) recordDeletionTombstone('notes', nk)
  return true
}

/**
 * Delete the note, only when it belongs to the scope (#7089).
 *
 * The check and the delete are two statements, and a note that moved workspace between them would
 * still be deleted: the move is not a thing this app does - a note's workspace is set when it is
 * created and never rewritten - and the alternative is a scope argument on `deleteNote` itself,
 * which every caller in the CLI, the headless server and MCP would have to answer for a question
 * none of them can ask.
 */
export function deleteNoteInScope(
  scope: NoteScope,
  id: number,
  opts: { db?: LearningHubDB } = {},
): boolean {
  const db = opts.db ?? getDb()
  const workspaceId = requireScope(scope, 'deleteNoteInScope')
  const [row] = db
    .select({ id: notes.id })
    .from(notes)
    .where(and(eq(notes.id, id), sameNoteWorkspace(workspaceId)))
    .limit(1)
    .all()
  if (!row) return false
  return deleteNote(scope, id, opts)
}

/**
 * Associate a note bullet with an auto-generated flashcard.
 *
 * `scope` narrows the update to the caller's own workspace (#2421): the bullet id comes from a
 * request body, and a bullet in another workspace would otherwise have its card pointer rewritten
 * by whoever named the id. It is optional because the legacy `apps/server` route calls this without
 * a session scope; the web handler always passes one, and a missing scope is a gap the body-id
 * ratchet reports rather than something this function can invent.
 */
export function linkNoteBulletCard(
  bulletId: number,
  cardId: number,
  opts: { db?: LearningHubDB; nowIso?: string; scope?: NoteScope } = {},
): boolean {
  const db = opts.db ?? getDb()
  const now = opts.nowIso ?? new Date().toISOString()
  const workspaceId = opts.scope?.workspaceId
  const res = db
    .update(noteBullets)
    .set({ cardId, updatedAt: now })
    .where(
      opts.scope === undefined
        ? eq(noteBullets.id, bulletId)
        : and(
            eq(noteBullets.id, bulletId),
            workspaceId === null || workspaceId === undefined
              ? isNull(noteBullets.workspaceId)
              : installScopeMatches(noteBullets.workspaceId, workspaceId),
          ),
    )
    .run()
  return res.changes > 0
}
