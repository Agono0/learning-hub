/**
 * Manual collections (spec 05.39 KNW-520/521/522, migration 198): named,
 * ordered, hand-picked lists of notes, separate from saved searches and tags.
 *
 * A collection stores note IDS, never paths, so a rename or move does not
 * break the list. Names are unique per owner, compared case-folded and
 * whitespace-collapsed (rule 1), a list holds at most 2000 notes (rule 2),
 * order is a fractional position so a drag reorder writes one row (rule 3), a
 * note may sit in many lists and only once per list (rules 4 and 5), and
 * deleting a collection never touches a note (rule 6).
 *
 * Reading a list goes through the reader's own page access (KNW-521): a note
 * the reader cannot read is one counted line with no title, a trashed note
 * stays listed and dimmed, and a purged note leaves the list only when the
 * owner runs cleanup (rule 6: cleanup is never automatic).
 *
 * A share is a role on the LIST (KNW-522): `view` or `edit` membership and
 * order, never access to the notes in it.
 *
 * Sync follows the lane's existing tables (migration 197 onward): text ids,
 * tombstones, `updatedAt` last-write-wins, partial natural keys from migration
 * 198, and none of the three is device-local.
 */
import { and, asc, eq, inArray, isNull } from 'drizzle-orm'
import {
  collectionIsFull,
  collectionNameKey,
  orderByPosition,
  validateCollectionDescription,
  validateCollectionName,
} from '@learning-hub/core/knowledge/collections'
import {
  partitionCollectionItems,
  type ItemState,
} from '@learning-hub/core/knowledge/collection-access'
import { getDb, type LearningHubDB } from '../client'
import {
  collectionItems,
  collectionShares,
  collections,
  type CollectionItemRow,
  type CollectionRow,
  workspacePages,
} from '../schema'
import { listStoredPages } from './pages'
import { appendEvent } from './webhooks'
import { withTransaction } from '../transaction'

type Opts = { db?: LearningHubDB; now?: string }

type Scope = { workspaceId: string; ownerId: string }

const newId = (prefix: string) => `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 20)}`
const nowIso = (opts?: Opts) => opts?.now ?? new Date().toISOString()

// ─── Fractional positions (rule 3) ──────────────────────────────────────────

const ALPHABET = '0123456789abcdefghijklmnopqrstuvwxyz'

/** A fractional key strictly between `before` and `after` (either may be null for an end). */
export function positionBetween(before: string | null, after: string | null): string {
  const lo = before ?? ''
  const hi = after ?? ''
  let key = ''
  for (let i = 0; ; i += 1) {
    const a = i < lo.length ? ALPHABET.indexOf(lo[i]) : 0
    const b = i < hi.length ? ALPHABET.indexOf(hi[i]) : ALPHABET.length - 1
    if (b - a > 1) return key + ALPHABET[a + Math.floor((b - a) / 2)]
    key += ALPHABET[a]
  }
}

// ─── Records ────────────────────────────────────────────────────────────────

export interface CollectionRecord {
  id: string
  name: string
  icon: string | null
  description: string | null
  position: string
  /** Live items, counted for the owner. */
  itemCount: number
}

export interface CollectionItemRecord {
  id: string
  noteId: string
  position: string
  state: ItemState
  /** Only for a note the reader can read (KNW-521 rule 7). */
  title: string | null
}

export type CollectionError =
  | { code: 'not_found' }
  | { code: 'empty_name' }
  | { code: 'name_too_long' }
  | { code: 'name_exists' }
  | { code: 'description_too_long' }
  | { code: 'invalid_note' }
  | { code: 'collection_full' }
  | { code: 'invalid_role' }
  | { code: 'invalid_principal' }

export type CollectionResult =
  | {
      ok: true
      collection?: CollectionRecord
      item?: CollectionItemRecord
      existing?: boolean
    }
  | { ok: false; error: CollectionError }

const changed = (db: LearningHubDB, scope: Scope, data: unknown) =>
  appendEvent({ workspaceId: scope.workspaceId, type: 'collection.changed', data }, db)

/** Live items per collection, one query for the whole sidebar. */
function itemCounts(db: LearningHubDB, ids: readonly string[]): Map<string, number> {
  const counts = new Map<string, number>()
  if (ids.length === 0) return counts
  const rows = db
    .select({ collectionId: collectionItems.collectionId })
    .from(collectionItems)
    .where(and(inArray(collectionItems.collectionId, [...ids]), isNull(collectionItems.deletedAt)))
    .all()
  for (const row of rows) counts.set(row.collectionId, (counts.get(row.collectionId) ?? 0) + 1)
  return counts
}

const toRecord = (row: CollectionRow, itemCount: number): CollectionRecord => ({
  id: row.id,
  name: row.name,
  icon: row.icon,
  description: row.description,
  position: row.position,
  itemCount,
})

function liveCollection(scope: Scope, id: string, db: LearningHubDB): CollectionRow | null {
  const row = db
    .select()
    .from(collections)
    .where(and(eq(collections.id, id), isNull(collections.deletedAt)))
    .get()
  if (!row) return null
  if (row.workspaceId !== scope.workspaceId || row.ownerId !== scope.ownerId) return null
  return row
}

/** The sidebar list: the owner's live collections in their arranged order. */
export function listCollections(scope: Scope, opts: Opts = {}): CollectionRecord[] {
  const db = opts.db ?? getDb()
  const rows = db
    .select()
    .from(collections)
    .where(
      and(
        eq(collections.workspaceId, scope.workspaceId),
        eq(collections.ownerId, scope.ownerId),
        isNull(collections.deletedAt),
      ),
    )
    .orderBy(asc(collections.position))
    .all()
  const counts = itemCounts(
    db,
    rows.map((row) => row.id),
  )
  return rows.map((row) => toRecord(row, counts.get(row.id) ?? 0))
}

/** One collection with the reader's own filtered view of its notes. */
export function getCollection(
  scope: Scope,
  id: string,
  opts: Opts = {},
): {
  collection: CollectionRecord
  items: CollectionItemRecord[]
  /** Notes the reader cannot read, one counted line (KNW-521 rule 1). */
  hiddenCount: number
  /** Items whose note is gone; the owner's cleanup removes them (rule 6). */
  removedCount: number
} | null {
  const db = opts.db ?? getDb()
  const row = liveCollection(scope, id, db)
  if (!row) return null
  const items = db
    .select()
    .from(collectionItems)
    .where(and(eq(collectionItems.collectionId, id), isNull(collectionItems.deletedAt)))
    .orderBy(asc(collectionItems.position))
    .all()
  // The reader's own page set: the canonical read the page guards use, trashed
  // rows included so a trashed note shows dimmed instead of vanishing.
  const pages = new Map(listStoredPages(scope.workspaceId, true, db).map((p) => [p.id, p]))
  const readable = new Map(
    [...pages.values()].map((p) => [p.id, { id: p.id, title: p.title, trashedAt: p.deletedAt }]),
  )
  // Purged = no page row in any workspace (a note moved to another workspace is
  // unreadable, not gone, so it is hidden and counted, never silently dropped).
  const ids = items.map((item) => item.noteId)
  const existing = new Set<string>(
    ids.length === 0
      ? []
      : db
          .select({ id: workspacePages.id })
          .from(workspacePages)
          .where(inArray(workspacePages.id, ids))
          .all()
          .map((r) => r.id),
  )
  const purgedIds = new Set(ids.filter((noteId) => !existing.has(noteId)))
  const partition = partitionCollectionItems({
    items: orderByPosition(items),
    readable,
    purgedIds,
  })
  const visible: CollectionItemRecord[] = partition.visible.map((view) => ({
    id: view.item.id,
    noteId: view.noteId,
    position: view.item.position,
    state: view.state,
    title: view.title,
  }))
  return {
    collection: toRecord(row, visible.length + partition.removed.length),
    items: visible,
    hiddenCount: partition.hiddenCount,
    removedCount: partition.removed.length,
  }
}

/** Creates a list; the same name again opens the existing one (rule 1). */
export function createCollection(
  scope: Scope,
  input: { name: string; icon?: string | null; description?: string | null },
  opts: Opts = {},
): CollectionResult {
  const db = opts.db ?? getDb()
  const nameProblem = validateCollectionName(input.name)
  if (nameProblem) return { ok: false, error: nameProblem }
  const descriptionProblem = validateCollectionDescription(input.description)
  if (descriptionProblem) return { ok: false, error: descriptionProblem }
  const name = input.name.normalize('NFKC').replace(/\s+/g, ' ').trim()
  const nameKey = collectionNameKey(name)
  const existing = db
    .select()
    .from(collections)
    .where(
      and(
        eq(collections.workspaceId, scope.workspaceId),
        eq(collections.ownerId, scope.ownerId),
        eq(collections.nameKey, nameKey),
        isNull(collections.deletedAt),
      ),
    )
    .get()
  if (existing) {
    return {
      ok: true,
      collection: toRecord(existing, itemCounts(db, [existing.id]).get(existing.id) ?? 0),
      existing: true,
    }
  }
  const last = db
    .select({ position: collections.position })
    .from(collections)
    .where(
      and(
        eq(collections.workspaceId, scope.workspaceId),
        eq(collections.ownerId, scope.ownerId),
        isNull(collections.deletedAt),
      ),
    )
    .orderBy(asc(collections.position))
    .all()
  const now = nowIso(opts)
  const row: CollectionRow = {
    id: newId('col'),
    workspaceId: scope.workspaceId,
    ownerId: scope.ownerId,
    name,
    nameKey,
    icon: input.icon ?? null,
    description: input.description?.trim() || null,
    position: positionBetween(last.at(-1)?.position ?? null, null),
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  }
  db.insert(collections).values(row).run()
  changed(db, scope, { op: 'create', id: row.id })
  return { ok: true, collection: toRecord(row, 0) }
}

/** Rename, re-describe or reorder a list (rules 1, 3 and 7). */
export function updateCollection(
  scope: Scope,
  id: string,
  patch: {
    name?: string
    icon?: string | null
    description?: string | null
    beforeId?: string
    afterId?: string
  },
  opts: Opts = {},
): CollectionResult {
  const db = opts.db ?? getDb()
  const row = liveCollection(scope, id, db)
  if (!row) return { ok: false, error: { code: 'not_found' } }
  const now = nowIso(opts)
  const next: Partial<CollectionRow> = { updatedAt: now }
  if (patch.name !== undefined) {
    const nameProblem = validateCollectionName(patch.name)
    if (nameProblem) return { ok: false, error: nameProblem }
    const name = patch.name.normalize('NFKC').replace(/\s+/g, ' ').trim()
    const nameKey = collectionNameKey(name)
    const clash = db
      .select()
      .from(collections)
      .where(
        and(
          eq(collections.workspaceId, scope.workspaceId),
          eq(collections.ownerId, scope.ownerId),
          eq(collections.nameKey, nameKey),
          isNull(collections.deletedAt),
        ),
      )
      .get()
    if (clash && clash.id !== id) return { ok: false, error: { code: 'name_exists' } }
    next.name = name
    next.nameKey = nameKey
  }
  if (patch.description !== undefined) {
    const problem = validateCollectionDescription(patch.description)
    if (problem) return { ok: false, error: problem }
    next.description = patch.description?.trim() || null
  }
  if (patch.icon !== undefined) next.icon = patch.icon
  if (patch.beforeId !== undefined || patch.afterId !== undefined) {
    const siblings = db
      .select()
      .from(collections)
      .where(
        and(
          eq(collections.workspaceId, scope.workspaceId),
          eq(collections.ownerId, scope.ownerId),
          isNull(collections.deletedAt),
        ),
      )
      .orderBy(asc(collections.position))
      .all()
      .filter((sibling) => sibling.id !== id)
    const before = patch.beforeId ? siblings.find((s) => s.id === patch.beforeId) : null
    const after = patch.afterId ? siblings.find((s) => s.id === patch.afterId) : null
    next.position = positionBetween(before?.position ?? null, after?.position ?? null)
  }
  db.update(collections).set(next).where(eq(collections.id, id)).run()
  changed(db, scope, { op: 'update', id })
  return {
    ok: true,
    collection: toRecord({ ...row, ...next } as CollectionRow, itemCounts(db, [id]).get(id) ?? 0),
  }
}

/** Deletes a list. Its notes are never touched (rule 6). */
export function deleteCollection(scope: Scope, id: string, opts: Opts = {}): CollectionResult {
  const db = opts.db ?? getDb()
  const row = liveCollection(scope, id, db)
  if (!row) return { ok: false, error: { code: 'not_found' } }
  const now = nowIso(opts)
  withTransaction((tx) => {
    tx.update(collectionItems)
      .set({ deletedAt: now, updatedAt: now })
      .where(and(eq(collectionItems.collectionId, id), isNull(collectionItems.deletedAt)))
      .run()
    tx.update(collectionShares)
      .set({ deletedAt: now, updatedAt: now })
      .where(and(eq(collectionShares.collectionId, id), isNull(collectionShares.deletedAt)))
      .run()
    tx.update(collections)
      .set({ deletedAt: now, updatedAt: now })
      .where(eq(collections.id, id))
      .run()
  }, db)
  changed(db, scope, { op: 'delete', id })
  return { ok: true }
}

/**
 * Adds a note to the end of a list. A note already in the list moves nothing
 * and comes back with `existing` (rule 5); a note the writer cannot read, or
 * one in the trash, is refused (nothing unverifiable is stored).
 */
export function addItem(
  scope: Scope,
  collectionId: string,
  noteId: string,
  opts: Opts = {},
): CollectionResult {
  const db = opts.db ?? getDb()
  const collection = liveCollection(scope, collectionId, db)
  if (!collection) return { ok: false, error: { code: 'not_found' } }
  // Already in the list: nothing moves, even if the note has since been trashed
  // (rule 5 — the row is the answer, not the note's current state).
  const existing = db
    .select()
    .from(collectionItems)
    .where(
      and(
        eq(collectionItems.collectionId, collectionId),
        eq(collectionItems.noteId, noteId),
        isNull(collectionItems.deletedAt),
      ),
    )
    .get()
  if (existing) {
    return {
      ok: true,
      item: {
        id: existing.id,
        noteId,
        position: existing.position,
        state: 'readable',
        title: null,
      },
      existing: true,
    }
  }
  const page = listStoredPages(scope.workspaceId, true, db).find((p) => p.id === noteId)
  if (!page || page.deletedAt !== null) return { ok: false, error: { code: 'invalid_note' } }
  const live = db
    .select({ id: collectionItems.id, position: collectionItems.position })
    .from(collectionItems)
    .where(and(eq(collectionItems.collectionId, collectionId), isNull(collectionItems.deletedAt)))
    .orderBy(asc(collectionItems.position))
    .all()
  if (collectionIsFull(live.length)) return { ok: false, error: { code: 'collection_full' } }
  const now = nowIso(opts)
  const row: CollectionItemRow = {
    id: newId('cit'),
    collectionId,
    noteId,
    position: positionBetween(live.at(-1)?.position ?? null, null),
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  }
  db.insert(collectionItems).values(row).run()
  changed(db, scope, { op: 'item.add', id: collectionId, noteId })
  return {
    ok: true,
    item: { id: row.id, noteId, position: row.position, state: 'readable', title: page.title },
  }
}

/** Removes a note from a list; the note itself is untouched (rule 6). */
export function removeItem(
  scope: Scope,
  collectionId: string,
  noteId: string,
  opts: Opts = {},
): CollectionResult {
  const db = opts.db ?? getDb()
  const collection = liveCollection(scope, collectionId, db)
  if (!collection) return { ok: false, error: { code: 'not_found' } }
  const row = db
    .select()
    .from(collectionItems)
    .where(
      and(
        eq(collectionItems.collectionId, collectionId),
        eq(collectionItems.noteId, noteId),
        isNull(collectionItems.deletedAt),
      ),
    )
    .get()
  if (!row) return { ok: false, error: { code: 'not_found' } }
  const now = nowIso(opts)
  db.update(collectionItems)
    .set({ deletedAt: now, updatedAt: now })
    .where(eq(collectionItems.id, row.id))
    .run()
  changed(db, scope, { op: 'item.remove', id: collectionId, noteId })
  return { ok: true }
}

/** Drag reorder (rule 3): one row with a fresh fractional position. */
export function moveItem(
  scope: Scope,
  collectionId: string,
  noteId: string,
  to: { beforeNoteId?: string; afterNoteId?: string },
  opts: Opts = {},
): CollectionResult {
  const db = opts.db ?? getDb()
  const collection = liveCollection(scope, collectionId, db)
  if (!collection) return { ok: false, error: { code: 'not_found' } }
  const row = db
    .select()
    .from(collectionItems)
    .where(
      and(
        eq(collectionItems.collectionId, collectionId),
        eq(collectionItems.noteId, noteId),
        isNull(collectionItems.deletedAt),
      ),
    )
    .get()
  if (!row) return { ok: false, error: { code: 'not_found' } }
  const siblings = db
    .select()
    .from(collectionItems)
    .where(and(eq(collectionItems.collectionId, collectionId), isNull(collectionItems.deletedAt)))
    .orderBy(asc(collectionItems.position))
    .all()
    .filter((sibling) => sibling.id !== row.id)
  // `afterNoteId` is the row the note lands behind (the lower bound) and
  // `beforeNoteId` the row it lands in front of (the upper bound).
  const behind = to.afterNoteId
    ? siblings.find((sibling) => sibling.noteId === to.afterNoteId)
    : null
  const ahead = to.beforeNoteId
    ? siblings.find((sibling) => sibling.noteId === to.beforeNoteId)
    : null
  const now = nowIso(opts)
  const position = positionBetween(behind?.position ?? null, ahead?.position ?? null)
  db.update(collectionItems)
    .set({ position, updatedAt: now })
    .where(eq(collectionItems.id, row.id))
    .run()
  changed(db, scope, { op: 'item.move', id: collectionId, noteId })
  return { ok: true, item: { id: row.id, noteId, position, state: 'readable', title: null } }
}

export interface CollectionShareRecord {
  principalKind: string
  principalId: string
  role: 'view' | 'edit'
}

/** Shares a list with a person or a link (KNW-522): a LIST role, never note access. */
export function shareCollection(
  scope: Scope,
  collectionId: string,
  input: { principalKind: string; principalId: string; role: string },
  opts: Opts = {},
): CollectionResult {
  const db = opts.db ?? getDb()
  const collection = liveCollection(scope, collectionId, db)
  if (!collection) return { ok: false, error: { code: 'not_found' } }
  if (input.role !== 'view' && input.role !== 'edit')
    return { ok: false, error: { code: 'invalid_role' } }
  if (input.principalKind !== 'user' && input.principalKind !== 'link')
    return { ok: false, error: { code: 'invalid_principal' } }
  const principalId = input.principalId.trim()
  if (!principalId) return { ok: false, error: { code: 'invalid_principal' } }
  const now = nowIso(opts)
  const existing = db
    .select()
    .from(collectionShares)
    .where(
      and(
        eq(collectionShares.collectionId, collectionId),
        eq(collectionShares.principalKind, input.principalKind),
        eq(collectionShares.principalId, principalId),
        isNull(collectionShares.deletedAt),
      ),
    )
    .get()
  if (existing) {
    db.update(collectionShares)
      .set({ role: input.role, updatedAt: now })
      .where(eq(collectionShares.id, existing.id))
      .run()
  } else {
    db.insert(collectionShares)
      .values({
        id: newId('csh'),
        collectionId,
        principalKind: input.principalKind,
        principalId,
        role: input.role,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
      })
      .run()
  }
  changed(db, scope, { op: 'share', id: collectionId, principalKind: input.principalKind })
  return { ok: true }
}

/** Revokes a share at once (KNW-522 rule 4). */
export function revokeShare(
  scope: Scope,
  collectionId: string,
  principal: { principalKind: string; principalId: string },
  opts: Opts = {},
): CollectionResult {
  const db = opts.db ?? getDb()
  const collection = liveCollection(scope, collectionId, db)
  if (!collection) return { ok: false, error: { code: 'not_found' } }
  const row = db
    .select()
    .from(collectionShares)
    .where(
      and(
        eq(collectionShares.collectionId, collectionId),
        eq(collectionShares.principalKind, principal.principalKind),
        eq(collectionShares.principalId, principal.principalId),
        isNull(collectionShares.deletedAt),
      ),
    )
    .get()
  if (!row) return { ok: false, error: { code: 'not_found' } }
  const now = nowIso(opts)
  db.update(collectionShares)
    .set({ deletedAt: now, updatedAt: now })
    .where(eq(collectionShares.id, row.id))
    .run()
  changed(db, scope, { op: 'unshare', id: collectionId, principalKind: principal.principalKind })
  return { ok: true }
}

/** The list's current shares, for the share dialog. */
export function listShares(
  scope: Scope,
  collectionId: string,
  opts: Opts = {},
): CollectionShareRecord[] {
  const db = opts.db ?? getDb()
  if (!liveCollection(scope, collectionId, db)) return []
  return db
    .select()
    .from(collectionShares)
    .where(and(eq(collectionShares.collectionId, collectionId), isNull(collectionShares.deletedAt)))
    .all()
    .map((row) => ({
      principalKind: row.principalKind,
      principalId: row.principalId,
      role: row.role as 'view' | 'edit',
    }))
}

/**
 * The owner's manual cleanup (KNW-521 rules 3 to 6): removes the items whose
 * note no longer exists at all, keeps trashed notes listed, and reports what
 * it did. Never runs on its own.
 */
export function cleanupCollection(
  scope: Scope,
  collectionId: string,
  opts: Opts = {},
): { ok: true; removed: number; keptTrashed: number } | { ok: false; error: CollectionError } {
  const db = opts.db ?? getDb()
  const collection = liveCollection(scope, collectionId, db)
  if (!collection) return { ok: false, error: { code: 'not_found' } }
  const items = db
    .select()
    .from(collectionItems)
    .where(and(eq(collectionItems.collectionId, collectionId), isNull(collectionItems.deletedAt)))
    .all()
  const ids = items.map((item) => item.noteId)
  const existing = new Set<string>(
    ids.length === 0
      ? []
      : db
          .select({ id: workspacePages.id })
          .from(workspacePages)
          .where(inArray(workspacePages.id, ids))
          .all()
          .map((r) => r.id),
  )
  const trashed = new Set(
    listStoredPages(scope.workspaceId, true, db)
      .filter((p) => p.deletedAt !== null)
      .map((p) => p.id),
  )
  const now = nowIso(opts)
  const gone = items.filter((item) => !existing.has(item.noteId))
  if (gone.length > 0) {
    withTransaction((tx) => {
      for (const item of gone) {
        tx.update(collectionItems)
          .set({ deletedAt: now, updatedAt: now })
          .where(eq(collectionItems.id, item.id))
          .run()
      }
    }, db)
  }
  changed(db, scope, { op: 'cleanup', id: collectionId, removed: gone.length })
  return {
    ok: true,
    removed: gone.length,
    keptTrashed: items.filter((item) => existing.has(item.noteId) && trashed.has(item.noteId))
      .length,
  }
}
