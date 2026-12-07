/**
 * Tag registry (spec 04.02 PGS-050, migration 196): tags as first-class
 * objects with a normalized uniqueness key, nesting, color contrast safety,
 * and transactional rename/merge.
 *
 * Sync shape (the integrator's ruling): both tables sync, text ids are
 * device-safe, deletes are tombstones (`deletedAt`) so the sync engine can
 * carry them, `updatedAt` is the last-write-wins clock, and neither table is
 * SKIP-listed. Natural keys: `tags.nameNormalized` and
 * `tag_links.(tagId, targetKind, targetId)`, each unique over live rows only
 * (partial indexes from migration 196).
 *
 * Rename and merge are tombstone-plus-relink in ONE transaction, never a hard
 * delete, and the returned `undo` closure runs the exact inverse as a second
 * single transaction (rule 2: one transaction, one undo step).
 *
 * What this slice does NOT do: inline `#tag` text inside page blocks is not
 * rewritten yet. `rewriteTagUsages` is the named seam — it rewrites the
 * JSON-array tag fields (cards, quotes, ideas, quick captures) today, and the
 * block lane calls the same function for block text when that lands.
 */
import { and, asc, eq, isNull, sql } from 'drizzle-orm'
import { checkTagColor, normalizeTagName } from '@learning-hub/core/tags/normalize'
import { getDb, type LearningHubDB } from '../client'
import { cards, ideas, quickCaptures, quotes, tagLinks, tags, type TagRow } from '../schema'
import { appendEvent } from './webhooks'
import { withTransaction } from '../transaction'

type Opts = { db?: LearningHubDB; now?: string }

/** The local-first build has one workspace; events are recorded against it. */
const LOCAL_WORKSPACE_ID = 'local'

const newId = (prefix: string) => `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 20)}`
const nowIso = (opts?: Opts) => opts?.now ?? new Date().toISOString()

export interface TagRecord {
  id: string
  name: string
  nameNormalized: string
  color: string | null
  description: string | null
  parentId: string | null
  count?: number
}

const toRecord = (row: TagRow): TagRecord => ({
  id: row.id,
  name: row.displayName,
  nameNormalized: row.nameNormalized,
  color: row.color,
  description: row.description,
  parentId: row.parentId,
})

export type TagError =
  | { code: 'empty_name' }
  | { code: 'contrast'; ratio: number; theme: string; minimum: number }
  | { code: 'parent_missing' }
  | { code: 'not_found' }
  | { code: 'has_children'; children: TagRecord[] }

export type TagResult =
  | { ok: true; tag: TagRecord; existing?: boolean; undo?: () => void }
  | { ok: false; error: TagError }

/** All live tags in name order, optionally with live-usage counts. */
export function listTags(opts: Opts & { withCounts?: boolean } = {}): TagRecord[] {
  const db = opts.db ?? getDb()
  const rows = db
    .select()
    .from(tags)
    .where(isNull(tags.deletedAt))
    .orderBy(asc(tags.displayName))
    .all()
  if (!opts.withCounts) return rows.map(toRecord)
  const counts = db
    .select({ tagId: tagLinks.tagId, n: sql<number>`count(*)` })
    .from(tagLinks)
    .where(isNull(tagLinks.deletedAt))
    .groupBy(tagLinks.tagId)
    .all()
  const byId = new Map(counts.map((c) => [c.tagId, c.n]))
  return rows.map((row) => ({ ...toRecord(row), count: byId.get(row.id) ?? 0 }))
}

/** Live tags nested under their parents (rule 3), roots first, name order. */
export function tagTree(opts: Opts = {}): (TagRecord & { children: TagRecord[] })[] {
  const flat = listTags(opts)
  const byParent = new Map<string | null, TagRecord[]>()
  for (const tag of flat) {
    const list = byParent.get(tag.parentId) ?? []
    list.push(tag)
    byParent.set(tag.parentId, list)
  }
  return (byParent.get(null) ?? []).map((root) => ({
    ...root,
    children: byParent.get(root.id) ?? [],
  }))
}

/** One live tag by id. */
export function getTag(id: string, opts: Opts = {}): TagRecord | null {
  const db = opts.db ?? getDb()
  const row = db
    .select()
    .from(tags)
    .where(and(eq(tags.id, id), isNull(tags.deletedAt)))
    .get()
  return row ? toRecord(row) : null
}

/**
 * Creates a tag, or opens the existing one when the normalized name already
 * exists (rule 1). A color is refused with the measured contrast ratio when
 * it fails either theme (rule 7).
 */
export function createTag(
  input: { name: string; color?: string; description?: string; parentId?: string },
  opts: Opts = {},
): TagResult {
  const db = opts.db ?? getDb()
  const key = normalizeTagName(input.name)
  if (key === '') return { ok: false, error: { code: 'empty_name' } }
  const existing = db
    .select()
    .from(tags)
    .where(and(eq(tags.nameNormalized, key), isNull(tags.deletedAt)))
    .get()
  if (existing) return { ok: true, tag: toRecord(existing), existing: true }
  if (input.color) {
    const verdict = checkTagColor(input.color)
    if (!verdict.ok)
      return {
        ok: false,
        error: {
          code: 'contrast',
          ratio: verdict.ratio,
          theme: verdict.theme,
          minimum: verdict.minimum,
        },
      }
  }
  if (input.parentId && !getTag(input.parentId, opts))
    return { ok: false, error: { code: 'parent_missing' } }
  const now = nowIso(opts)
  const row: TagRow = {
    id: newId('tag'),
    nameNormalized: key,
    displayName: input.name.trim(),
    color: input.color ?? null,
    description: input.description ?? null,
    parentId: input.parentId ?? null,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  }
  db.insert(tags).values(row).run()
  return { ok: true, tag: toRecord(row) }
}

/**
 * The named seam for tag-usage rewrites (rule 2). Rewrites the JSON-array tag
 * fields on cards, quotes, ideas and quick captures, matching by normalized
 * name so spelling variants fold. The block lane calls the same function for
 * inline `#tag` block text when that lands.
 */
export function rewriteTagUsages(fromName: string, toName: string, opts: Opts = {}): number {
  const db = opts.db ?? getDb()
  const fromKey = normalizeTagName(fromName)
  const rewriteRows = (
    rows: { id: string | number; names: string[] | null }[],
    apply: (id: string | number, next: string[]) => void,
  ): number => {
    let rewritten = 0
    for (const row of rows) {
      if (!Array.isArray(row.names)) continue
      let touched = false
      const next = row.names.map((name) => {
        if (typeof name === 'string' && normalizeTagName(name) === fromKey) {
          touched = true
          return toName
        }
        return name
      })
      if (touched) {
        apply(row.id, next)
        rewritten += 1
      }
    }
    return rewritten
  }
  let total = 0
  total += rewriteRows(
    db.select({ id: cards.id, names: cards.tags }).from(cards).all(),
    (id, next) => {
      db.update(cards)
        .set({ tags: next })
        .where(eq(cards.id, id as never))
        .run()
    },
  )
  total += rewriteRows(
    db.select({ id: quotes.id, names: quotes.tags }).from(quotes).all(),
    (id, next) => {
      db.update(quotes)
        .set({ tags: next })
        .where(eq(quotes.id, id as never))
        .run()
    },
  )
  total += rewriteRows(
    db.select({ id: ideas.id, names: ideas.tags }).from(ideas).all(),
    (id, next) => {
      db.update(ideas)
        .set({ tags: next })
        .where(eq(ideas.id, id as never))
        .run()
    },
  )
  total += rewriteRows(
    db.select({ id: quickCaptures.id, names: quickCaptures.tags }).from(quickCaptures).all(),
    (id, next) => {
      db.update(quickCaptures)
        .set({ tags: next })
        .where(eq(quickCaptures.id, id as never))
        .run()
    },
  )
  return total
}

/** Moves every live link onto `toTagId`, tombstoning duplicates the target already has. */
/**
 * Rename and merge mint or pick another registry id, so tag bookmarks (PGS-051,
 * kind `tag`) follow the live tag in the same transaction. A bookmark whose
 * owner already bookmarks the destination folds into it instead of duplicating.
 */
function followTagBookmarks(
  db: LearningHubDB,
  fromTagId: string,
  toTagId: string,
  now: string,
): void {
  db.run(sql`UPDATE bookmarks SET deleted_at = ${now}, updated_at = ${now}
    WHERE kind = 'tag' AND target = ${fromTagId} AND deleted_at IS NULL
    AND EXISTS (SELECT 1 FROM bookmarks b2 WHERE b2.workspace_id = bookmarks.workspace_id
      AND b2.user_id = bookmarks.user_id AND b2.kind = 'tag' AND b2.target = ${toTagId}
      AND b2.deleted_at IS NULL)`)
  db.run(sql`UPDATE bookmarks SET target = ${toTagId}, updated_at = ${now}
    WHERE kind = 'tag' AND target = ${fromTagId} AND deleted_at IS NULL`)
}

function relinkTags(
  db: LearningHubDB,
  fromTagId: string,
  toTagId: string,
  now: string,
): { moved: number; folded: number } {
  const links = db
    .select()
    .from(tagLinks)
    .where(and(eq(tagLinks.tagId, fromTagId), isNull(tagLinks.deletedAt)))
    .all()
  let moved = 0
  let folded = 0
  for (const link of links) {
    const duplicate = db
      .select({ id: tagLinks.id })
      .from(tagLinks)
      .where(
        and(
          eq(tagLinks.tagId, toTagId),
          eq(tagLinks.targetKind, link.targetKind),
          eq(tagLinks.targetId, link.targetId),
          isNull(tagLinks.deletedAt),
        ),
      )
      .get()
    if (duplicate) {
      db.update(tagLinks)
        .set({ deletedAt: now, updatedAt: now })
        .where(eq(tagLinks.id, link.id))
        .run()
      folded += 1
    } else {
      db.update(tagLinks)
        .set({ tagId: toTagId, updatedAt: now })
        .where(eq(tagLinks.id, link.id))
        .run()
      moved += 1
    }
  }
  return { moved, folded }
}

/**
 * Rename as tombstone-plus-relink in one transaction: the old row is
 * tombstoned, a new row carries the new name, every live link moves, and the
 * JSON-array usages are rewritten. Never a hard delete. The returned `undo`
 * closure runs the exact inverse (rename back) as one transaction.
 */
export function renameTag(id: string, renameTo: string, opts: Opts = {}): TagResult {
  const db = opts.db ?? getDb()
  const source = db
    .select()
    .from(tags)
    .where(and(eq(tags.id, id), isNull(tags.deletedAt)))
    .get()
  if (!source) return { ok: false, error: { code: 'not_found' } }
  const key = normalizeTagName(renameTo)
  if (key === '') return { ok: false, error: { code: 'empty_name' } }
  const clash = db
    .select()
    .from(tags)
    .where(and(eq(tags.nameNormalized, key), isNull(tags.deletedAt)))
    .get()
  if (clash && clash.id !== id) return { ok: true, tag: toRecord(clash), existing: true }
  const now = nowIso(opts)
  const oldName = source.displayName
  let created!: TagRow
  withTransaction((tx) => {
    created = {
      id: newId('tag'),
      nameNormalized: key,
      displayName: renameTo.trim(),
      color: source.color,
      description: source.description,
      parentId: source.parentId,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    }
    tx.insert(tags).values(created).run()
    relinkTags(tx as unknown as LearningHubDB, source.id, created.id, now)
    followTagBookmarks(tx as unknown as LearningHubDB, source.id, created.id, now)
    tx.update(tags).set({ deletedAt: now, updatedAt: now }).where(eq(tags.id, source.id)).run()
  }, db)
  rewriteTagUsages(oldName, renameTo.trim(), opts)
  appendEvent(
    {
      workspaceId: LOCAL_WORKSPACE_ID,
      type: 'tag.renamed',
      data: { from: oldName, to: renameTo.trim(), tagId: created.id },
    },
    db,
  )
  return {
    ok: true,
    tag: toRecord(created),
    undo: () => {
      renameTag(created.id, oldName, opts)
    },
  }
}

/**
 * Merge as tombstone-plus-relink in one transaction: the source row is
 * tombstoned, its live links move onto the target (duplicates fold), and the
 * JSON-array usages take the target's display name. Emits `tag.merged`.
 */
export function mergeTags(id: string, mergeIntoId: string, opts: Opts = {}): TagResult {
  const db = opts.db ?? getDb()
  const pair = db
    .select()
    .from(tags)
    .where(and(isNull(tags.deletedAt)))
    .all()
  const source = pair.find((row) => row.id === id)
  const target = pair.find((row) => row.id === mergeIntoId)
  if (!source || !target) return { ok: false, error: { code: 'not_found' } }
  const now = nowIso(opts)
  withTransaction((tx) => {
    relinkTags(tx as unknown as LearningHubDB, source.id, target.id, now)
    followTagBookmarks(tx as unknown as LearningHubDB, source.id, target.id, now)
    tx.update(tags).set({ deletedAt: now, updatedAt: now }).where(eq(tags.id, source.id)).run()
  }, db)
  rewriteTagUsages(source.displayName, target.displayName, opts)
  appendEvent(
    {
      workspaceId: LOCAL_WORKSPACE_ID,
      type: 'tag.merged',
      data: { from: source.displayName, into: target.displayName, tagId: target.id },
    },
    db,
  )
  return {
    ok: true,
    tag: toRecord(target),
    undo: () => {
      const restored = createTag(
        { name: source.displayName, color: source.color ?? undefined },
        opts,
      )
      if (restored.ok) mergeTags(target.id, restored.tag.id, opts)
    },
  }
}

/**
 * Tombstones a tag and its live links (rule: deletes propagate through sync).
 * Deleting a parent asks first (rule 3): with children and no `force`, the
 * refusal lists them; with `force` the children move up to the deleted tag's
 * own parent rather than being deleted.
 */
export function deleteTag(id: string, opts: Opts & { force?: boolean } = {}): TagResult {
  const db = opts.db ?? getDb()
  const source = db
    .select()
    .from(tags)
    .where(and(eq(tags.id, id), isNull(tags.deletedAt)))
    .get()
  if (!source) return { ok: false, error: { code: 'not_found' } }
  const children = db
    .select()
    .from(tags)
    .where(and(eq(tags.parentId, id), isNull(tags.deletedAt)))
    .all()
  if (children.length > 0 && !opts.force)
    return { ok: false, error: { code: 'has_children', children: children.map(toRecord) } }
  const now = nowIso(opts)
  withTransaction((tx) => {
    for (const child of children)
      tx.update(tags)
        .set({ parentId: source.parentId, updatedAt: now })
        .where(eq(tags.id, child.id))
        .run()
    tx.update(tagLinks)
      .set({ deletedAt: now, updatedAt: now })
      .where(and(eq(tagLinks.tagId, id), isNull(tagLinks.deletedAt)))
      .run()
    tx.update(tags).set({ deletedAt: now, updatedAt: now }).where(eq(tags.id, id)).run()
  }, db)
  appendEvent(
    { workspaceId: LOCAL_WORKSPACE_ID, type: 'tag.deleted', data: { name: source.displayName } },
    db,
  )
  return { ok: true, tag: toRecord(source) }
}

/**
 * The filtered view behind a tag page (rule 6): the total comes from a COUNT
 * so a tag with more than 10,000 usages shows a number without loading every
 * row, and the items page is bounded by limit/offset.
 */
export function getTagView(
  id: string,
  opts: Opts & { limit?: number; offset?: number } = {},
): { total: number; items: { targetKind: string; targetId: string }[] } | null {
  const db = opts.db ?? getDb()
  if (!getTag(id, opts)) return null
  const where = and(eq(tagLinks.tagId, id), isNull(tagLinks.deletedAt))
  const total =
    db
      .select({ n: sql<number>`count(*)` })
      .from(tagLinks)
      .where(where)
      .get()?.n ?? 0
  const items = db
    .select({ targetKind: tagLinks.targetKind, targetId: tagLinks.targetId })
    .from(tagLinks)
    .where(where)
    .orderBy(asc(tagLinks.createdAt))
    .limit(opts.limit ?? 50)
    .offset(opts.offset ?? 0)
    .all()
  return { total, items }
}
