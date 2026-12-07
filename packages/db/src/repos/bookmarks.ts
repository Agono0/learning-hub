/**
 * Bookmarks (spec 04.02 PGS-051, migration 197): pages and external URLs in
 * named sidebar groups.
 *
 * A bookmark stores a REF (page id or URL), never a path, so a rename or
 * move never breaks it (rule 1). Broken targets (page gone or trashed) show
 * as broken with a remove action and revive on restore with no action,
 * because the check is the canonical live read `listStoredPages` (rules 2
 * and 6) — the same workspacePages read the page guards use, not a second
 * existence check. Reorders write one row through fractional sort keys
 * (rule 3). URL bookmarks store the URL plus a title snapshot (rule 4).
 * Group names are unique per user; deleting a group asks keep-or-delete,
 * and keep hoists its bookmarks to the top level (rule 5).
 *
 * Sync (integrator's ruling): both tables sync, text ids, tombstones,
 * `updatedAt` last-write-wins, not SKIP-listed; partial natural keys from
 * migration 197.
 *
 * Kinds: page, url and tag (the registry id, resolved live: a rename or merge keeps
 * the bookmark on the live tag, a deletion reads as broken). Block and graph-view stay a 400 until
 * they can be verified, so nothing unverifiable is ever stored.
 */
import { and, asc, eq, isNull } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { bookmarkGroups, bookmarks, type BookmarkGroupRow, type BookmarkRow } from '../schema'
import { listStoredPages } from './pages'
import { getTag } from './tags'
import { appendEvent } from './webhooks'
import { withTransaction } from '../transaction'

type Opts = { db?: LearningHubDB; now?: string }

type Scope = { workspaceId: string; userId: string }

const newId = (prefix: string) => `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 20)}`
const nowIso = (opts?: Opts) => opts?.now ?? new Date().toISOString()

// ─── Fractional sort keys (rule 3) ──────────────────────────────────────────

const ALPHABET = '0123456789abcdefghijklmnopqrstuvwxyz'

/** A fractional key strictly between `before` and `after` (either may be null for an end). */
export function sortKeyBetween(before: string | null, after: string | null): string {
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

// ─── Target checks (the named kind seam) ────────────────────────────────────

type TargetCheck = (
  target: string,
  scope: Scope,
  db: LearningHubDB,
) => { ok: boolean; title?: string }

const TARGET_CHECKS: Record<string, TargetCheck> = {
  page: (target, scope, db) => {
    // The canonical read: the workspace page set, trashed rows included so a
    // trashed page and a missing page are both refused here and both read as
    // broken later. Never a path-based or second existence check.
    const page = listStoredPages(scope.workspaceId, true, db).find((p) => p.id === target)
    if (!page || page.deletedAt !== null) return { ok: false }
    return { ok: true, title: page.title }
  },
  url: (target) => {
    if (!/^https?:\/\/\S+$/.test(target)) return { ok: false }
    try {
      return { ok: true, title: new URL(target).host }
    } catch {
      return { ok: false }
    }
  },
  // PGS-050 / PGS-051: a tag bookmark stores the registry id, so a rename never
  // breaks it. Only a live registry entry is accepted; anything else is a 400.
  tag: (target, _scope, db) => {
    const tag = getTag(target, { db })
    return tag ? { ok: true, title: tag.name } : { ok: false }
  },
}

/** The kinds this build can verify; anything else is a 400, never stored. */
export const BOOKMARK_KINDS = Object.keys(TARGET_CHECKS)

/** Live broken check (rules 2 and 6): a trashed-then-restored page revives with no action. */
function isBroken(row: BookmarkRow, scope: Scope, db: LearningHubDB): boolean {
  if (row.kind === 'page') {
    const page = listStoredPages(scope.workspaceId, true, db).find((p) => p.id === row.target)
    return !page || page.deletedAt !== null
  }
  // A deleted tag reads as broken until the bookmark is removed. Rename and merge move the
  // bookmark to the live id (see followTagBookmarks in tags.ts), so only a delete breaks it.
  if (row.kind === 'tag') return getTag(row.target, { db }) === null
  return false
}

export interface BookmarkRecord {
  id: string
  kind: string
  target: string
  title: string
  groupId: string | null
  sortKey: string
  broken: boolean
}

export interface BookmarkGroupRecord {
  id: string
  name: string
  sortKey: string
}

const toRecord = (row: BookmarkRow, scope: Scope, db: LearningHubDB): BookmarkRecord => ({
  id: row.id,
  kind: row.kind,
  target: row.target,
  // A tag bookmark shows the registry's current name, so a rename flows through.
  title: (row.kind === 'tag' && getTag(row.target, { db })?.name) || row.title,
  groupId: row.groupId,
  sortKey: row.sortKey,
  broken: isBroken(row, scope, db),
})

export type BookmarkError =
  | { code: 'unknown_kind'; kinds: string[] }
  | { code: 'invalid_target' }
  | { code: 'duplicate' }
  | { code: 'not_found' }
  | { code: 'empty_name' }
  | { code: 'group_exists' }

export type BookmarkResult =
  | { ok: true; bookmark?: BookmarkRecord; group?: BookmarkGroupRecord; existing?: boolean }
  | { ok: false; error: BookmarkError }

/** Everything in the sidebar section, groups in order, bookmarks in order, broken flags live. */
export function listBookmarks(
  scope: Scope,
  opts: Opts = {},
): {
  groups: (BookmarkGroupRecord & { bookmarks: BookmarkRecord[] })[]
  ungrouped: BookmarkRecord[]
} {
  const db = opts.db ?? getDb()
  const where = and(
    eq(bookmarks.workspaceId, scope.workspaceId),
    eq(bookmarks.userId, scope.userId),
    isNull(bookmarks.deletedAt),
  )
  const rows = db.select().from(bookmarks).where(where).orderBy(asc(bookmarks.sortKey)).all()
  const groupRows = db
    .select()
    .from(bookmarkGroups)
    .where(
      and(
        eq(bookmarkGroups.workspaceId, scope.workspaceId),
        eq(bookmarkGroups.userId, scope.userId),
        isNull(bookmarkGroups.deletedAt),
      ),
    )
    .orderBy(asc(bookmarkGroups.sortKey))
    .all()
  const records = rows.map((row) => toRecord(row, scope, db))
  return {
    groups: groupRows.map((group) => ({
      id: group.id,
      name: group.name,
      sortKey: group.sortKey,
      bookmarks: records.filter((record) => record.groupId === group.id),
    })),
    ungrouped: records.filter((record) => record.groupId === null),
  }
}

const changed = (db: LearningHubDB, scope: Scope, data: unknown) =>
  appendEvent({ workspaceId: scope.workspaceId, type: 'bookmark.changed', data }, db)

/**
 * The live group a bookmark may point at: same workspace and same user as the caller. The scope is
 * part of the read, so a group id from another workspace or user reads as missing, the same as an
 * id that does not exist, and the caller learns nothing about which ids exist elsewhere.
 */
function liveGroupFor(db: LearningHubDB, scope: Scope, groupId: string) {
  return db
    .select()
    .from(bookmarkGroups)
    .where(
      and(
        eq(bookmarkGroups.id, groupId),
        eq(bookmarkGroups.workspaceId, scope.workspaceId),
        eq(bookmarkGroups.userId, scope.userId),
        isNull(bookmarkGroups.deletedAt),
      ),
    )
    .get()
}

/** Adds a bookmark; the same ref twice opens the existing row. */
export function addBookmark(
  scope: Scope,
  input: { kind: string; target: string; title?: string; groupId?: string },
  opts: Opts = {},
): BookmarkResult {
  const db = opts.db ?? getDb()
  const check = TARGET_CHECKS[input.kind]
  if (!check) return { ok: false, error: { code: 'unknown_kind', kinds: BOOKMARK_KINDS } }
  const verdict = check(input.target, scope, db)
  if (!verdict.ok) return { ok: false, error: { code: 'invalid_target' } }
  const existing = db
    .select()
    .from(bookmarks)
    .where(
      and(
        eq(bookmarks.workspaceId, scope.workspaceId),
        eq(bookmarks.userId, scope.userId),
        eq(bookmarks.kind, input.kind),
        eq(bookmarks.target, input.target),
        isNull(bookmarks.deletedAt),
      ),
    )
    .get()
  if (existing) return { ok: true, bookmark: toRecord(existing, scope, db), existing: true }
  if (input.groupId) {
    if (!liveGroupFor(db, scope, input.groupId)) return { ok: false, error: { code: 'not_found' } }
  }
  const now = nowIso(opts)
  const siblings = db
    .select({ sortKey: bookmarks.sortKey })
    .from(bookmarks)
    .where(
      and(
        eq(bookmarks.workspaceId, scope.workspaceId),
        eq(bookmarks.userId, scope.userId),
        input.groupId ? eq(bookmarks.groupId, input.groupId) : isNull(bookmarks.groupId),
        isNull(bookmarks.deletedAt),
      ),
    )
    .orderBy(asc(bookmarks.sortKey))
    .all()
  const row: BookmarkRow = {
    id: newId('bmk'),
    workspaceId: scope.workspaceId,
    userId: scope.userId,
    kind: input.kind,
    target: input.target,
    title: input.title?.trim() || verdict.title || input.target,
    groupId: input.groupId ?? null,
    sortKey: sortKeyBetween(siblings.at(-1)?.sortKey ?? null, null),
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  }
  db.insert(bookmarks).values(row).run()
  changed(db, scope, { op: 'add', kind: input.kind, target: input.target })
  return { ok: true, bookmark: toRecord(row, scope, db) }
}

/** Drag reorder (rule 3): one row moves within or across groups with a fresh fractional key. */
export function moveBookmark(
  scope: Scope,
  id: string,
  to: { groupId: string | null; beforeId?: string; afterId?: string },
  opts: Opts = {},
): BookmarkResult {
  const db = opts.db ?? getDb()
  const row = db
    .select()
    .from(bookmarks)
    .where(and(eq(bookmarks.id, id), isNull(bookmarks.deletedAt)))
    .get()
  if (!row || row.workspaceId !== scope.workspaceId || row.userId !== scope.userId)
    return { ok: false, error: { code: 'not_found' } }
  if (to.groupId && !liveGroupFor(db, scope, to.groupId))
    return { ok: false, error: { code: 'not_found' } }
  const siblings = db
    .select()
    .from(bookmarks)
    .where(
      and(
        eq(bookmarks.workspaceId, scope.workspaceId),
        eq(bookmarks.userId, scope.userId),
        to.groupId ? eq(bookmarks.groupId, to.groupId) : isNull(bookmarks.groupId),
        isNull(bookmarks.deletedAt),
      ),
    )
    .orderBy(asc(bookmarks.sortKey))
    .all()
    .filter((sibling) => sibling.id !== id)
  const before = to.beforeId ? siblings.find((s) => s.id === to.beforeId) : null
  const after = to.afterId ? siblings.find((s) => s.id === to.afterId) : null
  const sortKey = sortKeyBetween(before?.sortKey ?? null, after?.sortKey ?? (before ? null : null))
  const now = nowIso(opts)
  db.update(bookmarks)
    .set({ groupId: to.groupId, sortKey, updatedAt: now })
    .where(eq(bookmarks.id, id))
    .run()
  changed(db, scope, { op: 'move', id })
  return {
    ok: true,
    bookmark: toRecord({ ...row, groupId: to.groupId, sortKey, updatedAt: now }, scope, db),
  }
}

/** Tombstones a bookmark (the broken state's remove action, rule 2). */
export function removeBookmark(scope: Scope, id: string, opts: Opts = {}): BookmarkResult {
  const db = opts.db ?? getDb()
  const row = db
    .select()
    .from(bookmarks)
    .where(and(eq(bookmarks.id, id), isNull(bookmarks.deletedAt)))
    .get()
  if (!row || row.workspaceId !== scope.workspaceId || row.userId !== scope.userId)
    return { ok: false, error: { code: 'not_found' } }
  const now = nowIso(opts)
  db.update(bookmarks).set({ deletedAt: now, updatedAt: now }).where(eq(bookmarks.id, id)).run()
  changed(db, scope, { op: 'remove', id })
  return { ok: true, bookmark: toRecord(row, scope, db) }
}

/**
 * Clears the tombstone `removeBookmark` set, so a removed bookmark comes back
 * with its group and its sort key intact. This is the door back that remove
 * never had: without it the row stays in the table and out of every list.
 */
export function restoreBookmark(scope: Scope, id: string, opts: Opts = {}): BookmarkResult {
  const db = opts.db ?? getDb()
  const row = db
    .select()
    .from(bookmarks)
    .where(
      and(
        eq(bookmarks.id, id),
        eq(bookmarks.workspaceId, scope.workspaceId),
        eq(bookmarks.userId, scope.userId),
      ),
    )
    .get()
  if (!row) return { ok: false, error: { code: 'not_found' } }
  if (row.deletedAt === null) return { ok: true, bookmark: toRecord(row, scope, db) }
  const now = nowIso(opts)
  db.update(bookmarks).set({ deletedAt: null, updatedAt: now }).where(eq(bookmarks.id, id)).run()
  changed(db, scope, { op: 'restore', id })
  return { ok: true, bookmark: toRecord({ ...row, deletedAt: null, updatedAt: now }, scope, db) }
}

/** Creates a group; the name is unique per user (rule 5). */
export function createGroup(scope: Scope, name: string, opts: Opts = {}): BookmarkResult {
  const db = opts.db ?? getDb()
  const trimmed = name.trim()
  if (!trimmed) return { ok: false, error: { code: 'empty_name' } }
  const existing = db
    .select()
    .from(bookmarkGroups)
    .where(
      and(
        eq(bookmarkGroups.workspaceId, scope.workspaceId),
        eq(bookmarkGroups.userId, scope.userId),
        eq(bookmarkGroups.name, trimmed),
        isNull(bookmarkGroups.deletedAt),
      ),
    )
    .get()
  if (existing) return { ok: false, error: { code: 'group_exists' } }
  const now = nowIso(opts)
  const last = db
    .select({ sortKey: bookmarkGroups.sortKey })
    .from(bookmarkGroups)
    .where(
      and(
        eq(bookmarkGroups.workspaceId, scope.workspaceId),
        eq(bookmarkGroups.userId, scope.userId),
        isNull(bookmarkGroups.deletedAt),
      ),
    )
    .orderBy(asc(bookmarkGroups.sortKey))
    .all()
  const row: BookmarkGroupRow = {
    id: newId('bkg'),
    workspaceId: scope.workspaceId,
    userId: scope.userId,
    name: trimmed,
    sortKey: sortKeyBetween(last.at(-1)?.sortKey ?? null, null),
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  }
  db.insert(bookmarkGroups).values(row).run()
  changed(db, scope, { op: 'group.add', name: trimmed })
  return { ok: true, group: { id: row.id, name: row.name, sortKey: row.sortKey } }
}

/**
 * Deletes a group (rule 5): `keep` hoists its bookmarks to the top level,
 * otherwise they are tombstoned with it. The group itself is always a
 * tombstone so sync carries the deletion.
 */
export function deleteGroup(
  scope: Scope,
  id: string,
  opts: Opts & { keep?: boolean } = {},
): BookmarkResult {
  const db = opts.db ?? getDb()
  const row = db
    .select()
    .from(bookmarkGroups)
    .where(and(eq(bookmarkGroups.id, id), isNull(bookmarkGroups.deletedAt)))
    .get()
  if (!row || row.workspaceId !== scope.workspaceId || row.userId !== scope.userId)
    return { ok: false, error: { code: 'not_found' } }
  const now = nowIso(opts)
  withTransaction((tx) => {
    if (opts.keep !== false) {
      tx.update(bookmarks)
        .set({ groupId: null, updatedAt: now })
        .where(and(eq(bookmarks.groupId, id), isNull(bookmarks.deletedAt)))
        .run()
    } else {
      tx.update(bookmarks)
        .set({ deletedAt: now, updatedAt: now })
        .where(and(eq(bookmarks.groupId, id), isNull(bookmarks.deletedAt)))
        .run()
    }
    tx.update(bookmarkGroups)
      .set({ deletedAt: now, updatedAt: now })
      .where(eq(bookmarkGroups.id, id))
      .run()
  }, db)
  changed(db, scope, { op: 'group.delete', id, keep: opts.keep !== false })
  return { ok: true }
}
