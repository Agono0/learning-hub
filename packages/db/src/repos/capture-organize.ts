/**
 * Learning HUB, capture organize repository (migration 524, spec 17 files 26, 29, 53, 55, 57).
 *
 * Storage only. Every decision (what a merge looks like, how tags rename, how folders move, which
 * links to create, what a digest holds, which captures are stale) is made by the pure planners in
 * `@learning-hub/core/capture/*`; this file reads rows, hands them to the planner, and writes what
 * the plan says in one transaction. A plan that is refused writes nothing and returns its reason.
 *
 * Nothing here deletes a capture. A merge sends the originals to the discarded state (the same
 * restorable trash the inbox uses), an archive sets `archived_at`, and an undo reverses either.
 */
import { and, desc, eq, inArray, isNotNull, isNull } from 'drizzle-orm'
import {
  findStale,
  planArchiveStale,
  type DigestCapture,
  type CaptureSource,
} from '@learning-hub/core/capture/organize-digest'
import {
  planFolderDissolve,
  planFolderMove,
  planTagMerge,
  planTagRemove,
  planCaptureTagRename,
  type TaggedCapture,
} from '@learning-hub/core/capture/folders-tags'
import {
  mergeDaysLeft,
  planMerge,
  planSplit,
  planUndoMerge,
  type MergeInput,
  type MergeRecord,
  type SplitMode,
} from '@learning-hub/core/capture/organize-merge'
import {
  planBulkTagMove,
  type BulkCapture,
  type BulkTagMoveOptions,
} from '@learning-hub/core/capture/organize-bulk'
import {
  urlKey,
  validateSource,
  type CaptureSourceRecord,
  type SourceError,
} from '@learning-hub/core/capture/sources'
import { captureViewerWhere, type CaptureViewer } from './capture-viewer'
import { getDb, type LearningHubDB } from '../client'
import { captureMerges, captureSources, quickCaptures, type CaptureSourceRow } from '../schema'
import { withTransaction } from '../transaction'
import { createNote, deleteNote } from './notes'

type Opts = { db?: LearningHubDB; now?: Date }
type CaptureRow = typeof quickCaptures.$inferSelect

export type OrganizeResult<T> =
  { ok: true; value: T } | { ok: false; status: number; error: string }

const fail = (status: number, error: string): { ok: false; status: number; error: string } => ({
  ok: false,
  status,
  error,
})

/** A capture row as the core planners see it. */
export interface OrganizeCapture extends TaggedCapture {
  text: string
  sourceTitle: string | null
  sourceUrl: string | null
  createdAt: string
  course: string | null
  folder: string | null
  state: 'new' | 'accepted' | 'deferred' | 'discarded'
  archivedAt: string | null
}

const STATE = ['new', 'accepted', 'deferred', 'discarded'] as const

function toCapture(row: CaptureRow): OrganizeCapture {
  const raw = row.triageState ?? 0
  const state = raw === 0 && row.processed ? 'accepted' : (STATE[raw] ?? 'new')
  return {
    id: row.id,
    text: row.text,
    sourceTitle: row.sourceTitle,
    sourceUrl: row.sourceUrl,
    tags: row.tags ?? [],
    createdAt: row.createdAt,
    course: row.course,
    folder: row.folder,
    state,
    archivedAt: row.archivedAt,
  }
}

/** Every capture that is not discarded and not archived, newest first. The planners' working set. */
export function listWorkingSet(viewer: CaptureViewer, opts: Opts = {}): OrganizeCapture[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(quickCaptures)
    .where(and(isNull(quickCaptures.archivedAt), captureViewerWhere(viewer)))
    .orderBy(desc(quickCaptures.createdAt), desc(quickCaptures.id))
    .all()
    .map(toCapture)
    .filter((c) => c.state !== 'discarded')
}

/** Archived captures, newest first: the recovery list (RNW-003 rule 4). */
export function listArchived(viewer: CaptureViewer, opts: Opts = {}): OrganizeCapture[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(quickCaptures)
    .where(captureViewerWhere(viewer))
    .orderBy(desc(quickCaptures.createdAt), desc(quickCaptures.id))
    .all()
    .filter((r) => r.archivedAt !== null)
    .map(toCapture)
}

// ─── merge and split ─────────────────────────────────────────────────────────────────────────

export interface MergePreview {
  title: string
  body: string
  tags: string[]
  sources: { id: number; label: string }[]
}

function mergeInputs(rows: CaptureRow[]): MergeInput[] {
  return rows.map((r) => ({
    id: r.id,
    text: r.text,
    sourceTitle: r.sourceTitle,
    sourceUrl: r.sourceUrl,
    tags: r.tags ?? [],
    createdAt: r.createdAt,
  }))
}

const MERGE_ERRORS: Record<string, string> = {
  'too-few': 'Pick at least two captures to merge.',
  'too-many': 'Merge at most 50 captures at once.',
  'duplicate-id': 'The same capture was picked twice.',
  empty: 'Every picked capture is empty.',
  'too-long': 'The merged note would be too long. Merge fewer captures.',
}

/** Show what a merge would produce, writing nothing (MSC-001 rule 3). */
export function previewMerge(ids: number[], opts: Opts = {}): OrganizeResult<MergePreview> {
  const db = opts.db ?? getDb()
  const rows = db.select().from(quickCaptures).where(inArray(quickCaptures.id, ids)).all()
  if (rows.length !== new Set(ids).size) return fail(404, 'One of those captures no longer exists.')
  if (rows.some((r) => toCapture(r).state === 'discarded'))
    return fail(409, 'A discarded capture cannot be merged.')
  const plan = planMerge(mergeInputs(rows), opts.now ?? new Date())
  if (!plan.ok) return fail(400, MERGE_ERRORS[plan.error] ?? plan.error)
  const { title, body, tags, sources } = plan.plan
  return { ok: true, value: { title, body, tags, sources } }
}

export interface MergeOutcome {
  mergeKey: string
  noteId: number
  trashedIds: number[]
  daysLeft: number
}

/** Merge into one note, send the originals to the discarded state, and keep the record for undo. */
export function mergeCaptures(ids: number[], opts: Opts = {}): OrganizeResult<MergeOutcome> {
  const now = opts.now ?? new Date()
  return withTransaction((tx): OrganizeResult<MergeOutcome> => {
    const rows = tx.select().from(quickCaptures).where(inArray(quickCaptures.id, ids)).all()
    if (rows.length !== new Set(ids).size)
      return fail(404, 'One of those captures no longer exists.')
    if (rows.some((r) => toCapture(r).state === 'discarded'))
      return fail(409, 'A discarded capture cannot be merged.')
    const plan = planMerge(mergeInputs(rows), now)
    if (!plan.ok) return fail(400, MERGE_ERRORS[plan.error] ?? plan.error)
    const { note } = createNote(
      { workspaceId: null },
      { title: plan.plan.title.slice(0, 120), content: plan.plan.body, status: 'inbox' },
      { db: tx as unknown as LearningHubDB },
    )
    const nowIso = now.toISOString()
    tx.update(quickCaptures)
      .set({ triageState: 3, processed: true, discardedAt: nowIso, deferredUntil: null })
      .where(inArray(quickCaptures.id, plan.plan.trashIds))
      .run()
    tx.insert(captureMerges)
      .values({
        mergeKey: plan.plan.record.key,
        record: plan.plan.record,
        noteId: note.id,
        createdAt: nowIso,
      })
      .run()
    return {
      ok: true,
      value: {
        mergeKey: plan.plan.record.key,
        noteId: note.id,
        trashedIds: plan.plan.trashIds,
        daysLeft: mergeDaysLeft(plan.plan.record, now),
      },
    }
  }, opts.db)
}

/** Undo a merge: bring the originals back as they were and remove the merged note. */
export function undoMerge(
  mergeKey: string,
  opts: Opts = {},
): OrganizeResult<{ restored: number[] }> {
  const now = opts.now ?? new Date()
  let noteId: number | null = null
  const result = withTransaction((tx): OrganizeResult<{ restored: number[] }> => {
    const row = tx.select().from(captureMerges).where(eq(captureMerges.mergeKey, mergeKey)).get()
    if (!row) return fail(404, 'No merge with that key.')
    if (row.undoneAt) return fail(409, 'This merge was already undone.')
    const plan = planUndoMerge(row.record, now)
    if (!plan.ok) {
      return fail(
        plan.error === 'expired' ? 410 : 400,
        plan.error === 'expired'
          ? 'The 30 days to undo this merge have passed.'
          : 'This merge has nothing to restore.',
      )
    }
    for (const o of plan.plan.restore) {
      tx.update(quickCaptures)
        .set({ triageState: 0, processed: false, discardedAt: null, tags: o.tags })
        .where(eq(quickCaptures.id, o.id))
        .run()
    }
    tx.update(captureMerges)
      .set({ undoneAt: now.toISOString() })
      .where(eq(captureMerges.id, row.id))
      .run()
    noteId = row.noteId
    return { ok: true, value: { restored: plan.plan.restore.map((o) => o.id) } }
  }, opts.db)
  // The note this merge created was made with `{ workspaceId: null }` at :181, so it is the install's
  // own and the undo deletes it under that scope.
  if (result.ok && noteId !== null) deleteNote({ workspaceId: null }, noteId, { db: opts.db })
  return result
}

/** Merges still inside their window and not undone, newest first. */
export function listMerges(opts: Opts = {}): {
  mergeKey: string
  mergedAt: string
  count: number
  daysLeft: number
  noteId: number | null
}[] {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date()
  return db
    .select()
    .from(captureMerges)
    .orderBy(desc(captureMerges.id))
    .all()
    .filter((r) => !r.undoneAt && mergeDaysLeft(r.record, now) > 0)
    .map((r) => ({
      mergeKey: r.mergeKey,
      mergedAt: r.record.mergedAt,
      count: r.record.originals.length,
      daysLeft: mergeDaysLeft(r.record, now),
      noteId: r.noteId,
    }))
}

/** Preview where a split would cut. Nothing is written. */
export function previewSplit(id: number, mode: SplitMode, opts: Opts = {}) {
  const db = opts.db ?? getDb()
  const row = db.select().from(quickCaptures).where(eq(quickCaptures.id, id)).get()
  if (!row) return fail(404, 'No capture with that id.')
  const plan = planSplit(row.text, mode)
  if (!plan.ok) {
    return fail(
      400,
      plan.error === 'nothing-to-split'
        ? 'There is nothing to split here.'
        : 'This would make too many pieces.',
    )
  }
  return { ok: true as const, value: { parts: plan.parts } }
}

/**
 * Split one capture into several. The first piece keeps the original row (so a link to it still
 * works); the others are new captures with the same source, tags, course and folder.
 */
export function splitCapture(
  id: number,
  mode: SplitMode,
  opts: Opts = {},
): OrganizeResult<{ ids: number[] }> {
  return withTransaction((tx): OrganizeResult<{ ids: number[] }> => {
    const row = tx.select().from(quickCaptures).where(eq(quickCaptures.id, id)).get()
    if (!row) return fail(404, 'No capture with that id.')
    if (toCapture(row).state === 'discarded')
      return fail(409, 'Restore this capture before splitting it.')
    const plan = planSplit(row.text, mode)
    if (!plan.ok) {
      return fail(
        400,
        plan.error === 'nothing-to-split'
          ? 'There is nothing to split here.'
          : 'This would make too many pieces.',
      )
    }
    const [first, ...rest] = plan.parts
    tx.update(quickCaptures).set({ text: first!.text }).where(eq(quickCaptures.id, id)).run()
    const ids = [id]
    // Each new piece is made just after the original so the list keeps its order.
    const base = Date.parse(row.createdAt)
    rest.forEach((part, i) => {
      const [created] = tx
        .insert(quickCaptures)
        .values({
          text: part.text,
          sourceUrl: row.sourceUrl,
          sourceTitle: row.sourceTitle,
          tags: row.tags ?? [],
          course: row.course,
          folder: row.folder,
          triageState: row.triageState ?? 0,
          processed: row.processed,
          createdAt: Number.isNaN(base) ? row.createdAt : new Date(base + i + 1).toISOString(),
        })
        .returning({ id: quickCaptures.id })
        .all()
      ids.push(created!.id)
    })
    return { ok: true, value: { ids } }
  }, opts.db)
}

// ─── tags and folders ────────────────────────────────────────────────────────────────────────

const TAG_ERRORS: Record<string, string> = {
  empty: 'Type a tag name.',
  'too-long': 'A tag can be at most 40 characters.',
  'has-separator': 'A tag cannot contain a comma or semicolon.',
  'same-tag': 'That is already the name.',
  'not-found': 'No capture has that tag.',
  'too-many-tags': 'A capture would end up with more than 20 tags.',
}

function applyTagWrites(
  tx: Parameters<Parameters<typeof withTransaction>[0]>[0],
  writes: { id: number; after: string[] }[],
) {
  for (const w of writes)
    tx.update(quickCaptures).set({ tags: w.after }).where(eq(quickCaptures.id, w.id)).run()
}

export type TagAction =
  | { kind: 'rename'; from: string; to: string }
  | { kind: 'merge'; sources: string[]; into: string }
  | { kind: 'remove'; tag: string }

/** Rename, merge or remove a tag across every capture. Returns the writes so the page can offer undo. */
export function changeTag(
  action: TagAction,
  opts: Opts = {},
): OrganizeResult<{
  affected: number
  writes: { id: number; before: string[]; after: string[] }[]
}> {
  return withTransaction((tx) => {
    const set: TaggedCapture[] = tx
      .select()
      .from(quickCaptures)
      .all()
      .map((r) => ({ id: r.id, tags: r.tags ?? [], folder: r.folder }))
    let plan
    if (action.kind === 'rename') plan = planCaptureTagRename(set, action.from, action.to)
    else if (action.kind === 'merge') plan = planTagMerge(set, action.sources, action.into)
    else plan = { ok: true as const, plan: planTagRemove(set, action.tag) }
    if (!plan.ok) return fail(400, TAG_ERRORS[plan.error] ?? plan.error)
    applyTagWrites(tx, plan.plan.writes)
    return { ok: true as const, value: { affected: plan.plan.affected, writes: plan.plan.writes } }
  }, opts.db)
}

/** Write a set of tag lists back (the undo of `changeTag`). */
export function restoreTags(writes: { id: number; tags: string[] }[], opts: Opts = {}): number {
  return withTransaction((tx) => {
    for (const w of writes)
      tx.update(quickCaptures).set({ tags: w.tags }).where(eq(quickCaptures.id, w.id)).run()
    return writes.length
  }, opts.db)
}

/** Set the folder of the listed captures (null = unfiled). */
export function setFolder(ids: number[], folder: string | null, opts: Opts = {}): number {
  return withTransaction((tx) => {
    if (ids.length === 0) return 0
    return tx.update(quickCaptures).set({ folder }).where(inArray(quickCaptures.id, ids)).run()
      .changes
  }, opts.db)
}

export type FolderAction =
  { kind: 'move'; from: string; to: string } | { kind: 'dissolve'; folder: string }

const FOLDER_ERRORS: Record<string, string> = {
  empty: 'Type a folder name.',
  'too-deep': 'Folders can be nested at most 5 deep.',
  'name-too-long': 'A folder name can be at most 60 characters.',
  'bad-name': 'A folder name cannot be . or ..',
  'into-itself': 'A folder cannot move inside itself.',
  'not-found': 'No capture is in that folder.',
}

/** Move, merge or dissolve a folder. Dissolving unfiles; it never deletes a capture. */
export function changeFolder(
  action: FolderAction,
  opts: Opts = {},
): OrganizeResult<{ affected: number }> {
  return withTransaction((tx) => {
    const set: TaggedCapture[] = tx
      .select()
      .from(quickCaptures)
      .all()
      .map((r) => ({ id: r.id, tags: r.tags ?? [], folder: r.folder }))
    if (action.kind === 'dissolve') {
      const writes = planFolderDissolve(set, action.folder)
      for (const w of writes)
        tx.update(quickCaptures).set({ folder: null }).where(eq(quickCaptures.id, w.id)).run()
      return { ok: true as const, value: { affected: writes.length } }
    }
    const plan = planFolderMove(set, action.from, action.to)
    if (!plan.ok) return fail(400, FOLDER_ERRORS[plan.error] ?? plan.error)
    for (const w of plan.writes)
      tx.update(quickCaptures).set({ folder: w.after }).where(eq(quickCaptures.id, w.id)).run()
    return { ok: true as const, value: { affected: plan.writes.length } }
  }, opts.db)
}

// ─── bulk ────────────────────────────────────────────────────────────────────────────────────

/** Apply a bulk tag and course change. Returns the before and after of every touched capture for undo. */
export function bulkTagMove(ids: number[], options: BulkTagMoveOptions, opts: Opts = {}) {
  return withTransaction((tx) => {
    const rows = tx.select().from(quickCaptures).where(inArray(quickCaptures.id, ids)).all()
    const selection: BulkCapture[] = rows.map((r) => ({
      id: r.id,
      tags: r.tags ?? [],
      course: r.course,
    }))
    const plan = planBulkTagMove(selection, options)
    if (!plan.ok) {
      const msg: Record<string, string> = {
        'nothing-to-do': 'Choose a tag or a course to apply.',
        'bad-tag': 'One of the tags is not valid.',
        'too-many-tags': `Capture ${plan.id ?? ''} would end up with more than 20 tags.`,
        'over-cap': 'That is more captures than one bulk change allows.',
        empty: 'Pick at least one capture.',
      }
      return fail(400, msg[plan.error] ?? plan.error)
    }
    for (const w of plan.plan.writes) {
      tx.update(quickCaptures)
        .set({ tags: w.after.tags, course: w.after.course })
        .where(eq(quickCaptures.id, w.id))
        .run()
    }
    return {
      ok: true as const,
      value: {
        changed: plan.plan.writes.length,
        unchanged: plan.plan.unchanged,
        writes: plan.plan.writes,
      },
    }
  }, opts.db)
}

/** Undo a bulk change from the writes it returned. */
export function undoBulk(
  writes: { id: number; before: { tags: string[]; course: string | null } }[],
  opts: Opts = {},
): number {
  return withTransaction((tx) => {
    for (const w of writes) {
      tx.update(quickCaptures)
        .set({ tags: w.before.tags, course: w.before.course })
        .where(eq(quickCaptures.id, w.id))
        .run()
    }
    return writes.length
  }, opts.db)
}

/** Create captures from links, one transaction. Returns the new ids. */
export function createLinkCaptures(
  links: { url: string }[],
  tags: string[],
  viewer: CaptureViewer,
  opts: Opts = {},
): number[] {
  const nowIso = (opts.now ?? new Date()).toISOString()
  return withTransaction((tx) => {
    const ids: number[] = []
    links.forEach((l, i) => {
      const [row] = tx
        .insert(quickCaptures)
        .values({
          text: l.url,
          sourceUrl: l.url,
          sourceTitle: null,
          ownerId: viewer.actorId,
          tags,
          createdAt: new Date(Date.parse(nowIso) + i).toISOString(),
        })
        .returning({ id: quickCaptures.id })
        .all()
      ids.push(row!.id)
    })
    return ids
  }, opts.db)
}

/** The url keys of every capture that has a URL, so a pasted list can skip what is already there. */
export function existingUrlKeys(viewer: CaptureViewer, opts: Opts = {}): string[] {
  const db = opts.db ?? getDb()
  const keys = new Set<string>()
  for (const r of db
    .select({ u: quickCaptures.sourceUrl })
    .from(quickCaptures)
    .where(captureViewerWhere(viewer))
    .all()) {
    const k = urlKey(r.u)
    if (k) keys.add(k)
  }
  return [...keys]
}

// ─── stale and archive, digest input ─────────────────────────────────────────────────────────

function toDigest(c: OrganizeCapture): DigestCapture & { deferredUntil: string | null } {
  const source: CaptureSource = c.sourceUrl ? 'extension' : 'composer'
  return {
    id: c.id,
    text: c.text,
    createdAt: c.createdAt,
    course: c.course,
    tags: c.tags,
    source,
    state: c.state,
    // `seen` follows triage: a capture the user has accepted or deferred has been opened.
    seen: c.state !== 'new',
    filed: Boolean(c.course || c.folder),
    deferredUntil: null,
  }
}

/** The working set in the shape the digest and stale planners take. Deferral dates are joined in. */
export function digestInput(
  viewer: CaptureViewer,
  opts: Opts = {},
): (DigestCapture & { deferredUntil: string | null })[] {
  const db = opts.db ?? getDb()
  const defer = new Map(
    db
      .select({ id: quickCaptures.id, d: quickCaptures.deferredUntil })
      .from(quickCaptures)
      .all()
      .map((r) => [r.id, r.d]),
  )
  return listWorkingSet(viewer, opts).map((c) => ({
    ...toDigest(c),
    deferredUntil: defer.get(c.id) ?? null,
  }))
}

/** Stale inbox items (RNW-001). Read only. */
export function listStale(days: number, viewer: CaptureViewer, opts: Opts = {}) {
  return findStale(digestInput(viewer, opts), opts.now ?? new Date(), days)
}

/** Archive every stale capture older than `days`; sets `archived_at`, deletes nothing (RNW-003). */
export function archiveStale(
  days: number,
  viewer: CaptureViewer,
  opts: Opts = {},
): { ids: number[]; count: number } {
  const now = opts.now ?? new Date()
  const plan = planArchiveStale(digestInput(viewer, opts), now, days)
  if (plan.ids.length === 0) return { ids: [], count: 0 }
  withTransaction((tx) => {
    tx.update(quickCaptures)
      .set({ archivedAt: now.toISOString() })
      .where(inArray(quickCaptures.id, plan.ids))
      .run()
  }, opts.db)
  return { ids: plan.ids, count: plan.count }
}

/** Bring archived captures back to the inbox. */
export function restoreArchived(ids: number[], opts: Opts = {}): number {
  if (ids.length === 0) return 0
  return withTransaction(
    (tx) =>
      tx.update(quickCaptures).set({ archivedAt: null }).where(inArray(quickCaptures.id, ids)).run()
        .changes,
    opts.db,
  )
}

// ─── sources ─────────────────────────────────────────────────────────────────────────────────

function toSource(row: CaptureSourceRow): CaptureSourceRecord {
  return {
    id: row.id,
    kind: (row.kind as CaptureSourceRecord['kind']) ?? 'web',
    title: row.title,
    authors: row.authors ?? [],
    year: row.year,
    url: row.url,
    publisher: row.publisher,
    container: row.container,
    doi: row.doi,
    isbn: row.isbn,
    pages: row.pages,
    captureIds: row.captureIds ?? [],
  }
}

export function listSources(opts: Opts = {}): CaptureSourceRecord[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(captureSources)
    .where(isNull(captureSources.deletedAt))
    .orderBy(desc(captureSources.id))
    .all()
    .map(toSource)
}

export type SourceInput = Omit<CaptureSourceRecord, 'id' | 'captureIds'> & { captureIds?: number[] }

const SOURCE_ERRORS: Record<SourceError, string> = {
  'no-title': 'A source needs a title.',
  'bad-year': 'Year must be a four digit number.',
  'bad-url': 'That is not a web address.',
  'bad-doi': 'That DOI does not look right.',
  'bad-isbn': 'That ISBN does not pass its check digit.',
}

export function addSource(
  input: SourceInput,
  opts: Opts = {},
): OrganizeResult<CaptureSourceRecord> {
  const problems = validateSource(input)
  if (problems.length > 0) return fail(400, problems.map((p) => SOURCE_ERRORS[p]).join(' '))
  const db = opts.db ?? getDb()
  const nowIso = (opts.now ?? new Date()).toISOString()
  const [row] = db
    .insert(captureSources)
    .values({
      kind: input.kind,
      title: input.title.trim(),
      authors: input.authors.map((a) => a.trim()).filter(Boolean),
      year: input.year,
      url: input.url?.trim() || null,
      urlKey: urlKey(input.url),
      publisher: input.publisher?.trim() || null,
      container: input.container?.trim() || null,
      doi: input.doi?.trim() || null,
      isbn: input.isbn?.trim() || null,
      pages: input.pages?.trim() || null,
      captureIds: input.captureIds ?? [],
      createdAt: nowIso,
      updatedAt: nowIso,
    })
    .returning()
    .all()
  return { ok: true, value: toSource(row!) }
}

export function updateSource(
  id: number,
  input: SourceInput,
  opts: Opts = {},
): OrganizeResult<CaptureSourceRecord> {
  const problems = validateSource(input)
  if (problems.length > 0) return fail(400, problems.map((p) => SOURCE_ERRORS[p]).join(' '))
  const db = opts.db ?? getDb()
  const [row] = db
    .update(captureSources)
    .set({
      kind: input.kind,
      title: input.title.trim(),
      authors: input.authors.map((a) => a.trim()).filter(Boolean),
      year: input.year,
      url: input.url?.trim() || null,
      urlKey: urlKey(input.url),
      publisher: input.publisher?.trim() || null,
      container: input.container?.trim() || null,
      doi: input.doi?.trim() || null,
      isbn: input.isbn?.trim() || null,
      pages: input.pages?.trim() || null,
      captureIds: input.captureIds ?? [],
      updatedAt: (opts.now ?? new Date()).toISOString(),
    })
    .where(and(eq(captureSources.id, id), isNull(captureSources.deletedAt)))
    .returning()
    .all()
  return row ? { ok: true, value: toSource(row) } : fail(404, 'No source with that id.')
}

/** Delete a source (a tombstone). The captures attached to it are untouched. */
export function removeSource(id: number, opts: Opts = {}): boolean {
  const db = opts.db ?? getDb()
  return (
    db
      .update(captureSources)
      .set({ deletedAt: (opts.now ?? new Date()).toISOString() })
      .where(and(eq(captureSources.id, id), isNull(captureSources.deletedAt)))
      .run().changes > 0
  )
}

/**
 * Undo a source's tombstone, which is what the delete's Undo does. The captures it held were never
 * touched by the delete, so clearing `deleted_at` puts the library back as it was, under the same
 * id. False when no tombstoned source has that id, so a second Undo says so instead of pretending.
 */
export function restoreSource(id: number, opts: Opts = {}): boolean {
  const db = opts.db ?? getDb()
  return (
    db
      .update(captureSources)
      .set({ deletedAt: null, updatedAt: (opts.now ?? new Date()).toISOString() })
      .where(and(eq(captureSources.id, id), isNotNull(captureSources.deletedAt)))
      .run().changes > 0
  )
}

/** Attach captures to a source; ids already attached stay once. */
export function attachCaptures(
  id: number,
  captureIds: number[],
  opts: Opts = {},
): OrganizeResult<CaptureSourceRecord> {
  const db = opts.db ?? getDb()
  const row = db
    .select()
    .from(captureSources)
    .where(and(eq(captureSources.id, id), isNull(captureSources.deletedAt)))
    .get()
  if (!row) return fail(404, 'No source with that id.')
  const merged = [...new Set([...(row.captureIds ?? []), ...captureIds])]
  const [updated] = db
    .update(captureSources)
    .set({ captureIds: merged, updatedAt: (opts.now ?? new Date()).toISOString() })
    .where(eq(captureSources.id, id))
    .returning()
    .all()
  return { ok: true, value: toSource(updated!) }
}

export type { MergeRecord }
