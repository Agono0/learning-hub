/**
 * Manual collections storage (spec 05 KNW-520, KNW-521). A collection belongs to one owner in one
 * workspace; its items are page ids in a stored order. Nothing here touches a page, so deleting a
 * collection or an item never deletes a page. Every function takes the owner from the caller's
 * session and never reads it from a request body.
 */
import { randomUUID } from 'node:crypto'
import { and, asc, eq, inArray } from 'drizzle-orm'
import {
  addToCollection,
  applyCollectionOrder,
  collectionNameKey,
  moveInCollection,
  normalizeCollectionInput,
  viewCollection,
  type CollectionPageFact,
  type CollectionProblem,
  type CollectionView,
} from '@learning-hub/core/knowledge/collections'
import { getDb, type LearningHubDB } from '../index'
import { pageCollectionItems, pageCollections, workspacePages } from '../schema'
import type { PageCollectionRow } from '../schema'
import { assertStoredWorkspace } from './workspaces'
import { withTransaction } from '../transaction'

export class PageCollectionError extends Error {
  readonly problem:
    'not-found' | 'page-not-found' | 'name-taken' | 'full' | 'bad-order' | CollectionProblem
  constructor(problem: PageCollectionError['problem'], message: string) {
    super(message)
    this.problem = problem
  }
}

export interface PageCollectionSummary {
  id: string
  name: string
  icon: string | null
  description: string
  itemCount: number
  createdAt: number
  updatedAt: number
}

export interface PageCollectionDetail extends PageCollectionSummary {
  view: CollectionView
}

type Scope = { workspaceId: string; ownerId: string }

function itemsOf(db: LearningHubDB, collectionId: string): string[] {
  return db
    .select()
    .from(pageCollectionItems)
    .where(eq(pageCollectionItems.collectionId, collectionId))
    .orderBy(asc(pageCollectionItems.position))
    .all()
    .map((r) => r.pageId)
}

function owned(db: LearningHubDB, scope: Scope, id: string): PageCollectionRow {
  assertStoredWorkspace(scope.workspaceId, db)
  const row = db
    .select()
    .from(pageCollections)
    .where(
      and(
        eq(pageCollections.id, id),
        eq(pageCollections.workspaceId, scope.workspaceId),
        eq(pageCollections.ownerId, scope.ownerId),
      ),
    )
    .get()
  // Another owner's collection answers the same as a missing one (rule 8: private to its owner).
  if (!row) throw new PageCollectionError('not-found', 'Collection not found')
  return row
}

function writeOrder(
  db: LearningHubDB,
  collectionId: string,
  order: readonly string[],
  now: number,
) {
  const existing = new Map(
    db
      .select()
      .from(pageCollectionItems)
      .where(eq(pageCollectionItems.collectionId, collectionId))
      .all()
      .map((r) => [r.pageId, r.addedAt]),
  )
  db.delete(pageCollectionItems).where(eq(pageCollectionItems.collectionId, collectionId)).run()
  order.forEach((pageId, position) => {
    db.insert(pageCollectionItems)
      .values({ collectionId, pageId, position, addedAt: existing.get(pageId) ?? now })
      .run()
  })
}

function touch(db: LearningHubDB, id: string, now: number) {
  db.update(pageCollections).set({ updatedAt: now }).where(eq(pageCollections.id, id)).run()
}

function checkName(db: LearningHubDB, scope: Scope, nameKey: string, exceptId?: string) {
  const clash = db
    .select()
    .from(pageCollections)
    .where(
      and(
        eq(pageCollections.workspaceId, scope.workspaceId),
        eq(pageCollections.ownerId, scope.ownerId),
        eq(pageCollections.nameKey, nameKey),
      ),
    )
    .get()
  if (clash && clash.id !== exceptId) {
    throw new PageCollectionError('name-taken', 'You already have a collection with that name')
  }
}

function clean(raw: { name: string; icon?: string | null; description?: string | null }) {
  const r = normalizeCollectionInput(raw)
  if (!r.ok) throw new PageCollectionError(r.problem, `Invalid collection: ${r.problem}`)
  return r.value
}

export function createPageCollection(
  scope: Scope,
  input: { name: string; icon?: string | null; description?: string | null },
  db: LearningHubDB = getDb(),
): PageCollectionSummary {
  return withTransaction((tx) => {
    const h = tx as unknown as LearningHubDB
    assertStoredWorkspace(scope.workspaceId, h)
    const value = clean(input)
    const nameKey = collectionNameKey(value.name)
    checkName(h, scope, nameKey)
    const now = Date.now()
    const id = randomUUID()
    h.insert(pageCollections)
      .values({
        id,
        workspaceId: scope.workspaceId,
        ownerId: scope.ownerId,
        name: value.name,
        nameKey,
        icon: value.icon,
        description: value.description,
        createdAt: now,
        updatedAt: now,
      })
      .run()
    return { id, ...value, itemCount: 0, createdAt: now, updatedAt: now }
  }, db)
}

export function listPageCollections(
  scope: Scope,
  db: LearningHubDB = getDb(),
): PageCollectionSummary[] {
  assertStoredWorkspace(scope.workspaceId, db)
  const rows = db
    .select()
    .from(pageCollections)
    .where(
      and(
        eq(pageCollections.workspaceId, scope.workspaceId),
        eq(pageCollections.ownerId, scope.ownerId),
      ),
    )
    .orderBy(asc(pageCollections.nameKey))
    .all()
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    icon: r.icon,
    description: r.description,
    itemCount: itemsOf(db, r.id).length,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  }))
}

export function getPageCollection(
  scope: Scope,
  id: string,
  db: LearningHubDB = getDb(),
): PageCollectionDetail {
  const row = owned(db, scope, id)
  const order = itemsOf(db, id)
  const pages = order.length
    ? db
        .select()
        .from(workspacePages)
        .where(
          and(eq(workspacePages.workspaceId, scope.workspaceId), inArray(workspacePages.id, order)),
        )
        .all()
    : []
  const facts = new Map<string, CollectionPageFact>(
    pages.map((p) => [
      p.id,
      { id: p.id, title: p.title, trashed: p.deletedAt !== null, readable: true },
    ]),
  )
  return {
    id: row.id,
    name: row.name,
    icon: row.icon,
    description: row.description,
    itemCount: order.length,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    view: viewCollection(order, facts),
  }
}

export function updatePageCollection(
  scope: Scope,
  id: string,
  input: { name?: string; icon?: string | null; description?: string | null },
  db: LearningHubDB = getDb(),
): PageCollectionSummary {
  return withTransaction((tx) => {
    const h = tx as unknown as LearningHubDB
    const row = owned(h, scope, id)
    const value = clean({
      name: input.name ?? row.name,
      icon: input.icon === undefined ? row.icon : input.icon,
      description: input.description ?? row.description,
    })
    const nameKey = collectionNameKey(value.name)
    checkName(h, scope, nameKey, id)
    const now = Date.now()
    h.update(pageCollections)
      .set({ ...value, nameKey, updatedAt: now })
      .where(eq(pageCollections.id, id))
      .run()
    return {
      id,
      ...value,
      itemCount: itemsOf(h, id).length,
      createdAt: row.createdAt,
      updatedAt: now,
    }
  }, db)
}

/** Delete the collection and its item rows. The pages stay (rule 6). */
export function deletePageCollection(scope: Scope, id: string, db: LearningHubDB = getDb()): void {
  withTransaction((tx) => {
    const h = tx as unknown as LearningHubDB
    owned(h, scope, id)
    h.delete(pageCollectionItems).where(eq(pageCollectionItems.collectionId, id)).run()
    h.delete(pageCollections).where(eq(pageCollections.id, id)).run()
  }, db)
}

/** Add a page at the end. `added` is false when it was already there (rule 5). */
export function addPageCollectionItem(
  scope: Scope,
  id: string,
  pageId: string,
  db: LearningHubDB = getDb(),
): { added: boolean; itemCount: number } {
  return withTransaction((tx) => {
    const h = tx as unknown as LearningHubDB
    owned(h, scope, id)
    const page = h
      .select()
      .from(workspacePages)
      .where(and(eq(workspacePages.id, pageId), eq(workspacePages.workspaceId, scope.workspaceId)))
      .get()
    if (!page || page.deletedAt !== null) {
      throw new PageCollectionError('page-not-found', 'Page not found')
    }
    const order = itemsOf(h, id)
    const next = addToCollection(order, pageId)
    if (next.full) throw new PageCollectionError('full', 'A collection holds up to 2000 pages')
    if (next.added) {
      const now = Date.now()
      h.insert(pageCollectionItems)
        .values({ collectionId: id, pageId, position: order.length, addedAt: now })
        .run()
      touch(h, id, now)
    }
    return { added: next.added, itemCount: next.order.length }
  }, db)
}

/** Drop one page from the list; the others keep their relative order (rule 8). Idempotent. */
export function removePageCollectionItem(
  scope: Scope,
  id: string,
  pageId: string,
  db: LearningHubDB = getDb(),
): { removed: boolean; itemCount: number } {
  return withTransaction((tx) => {
    const h = tx as unknown as LearningHubDB
    owned(h, scope, id)
    const order = itemsOf(h, id)
    const next = order.filter((p) => p !== pageId)
    const removed = next.length !== order.length
    if (removed) {
      const now = Date.now()
      writeOrder(h, id, next, now)
      touch(h, id, now)
    }
    return { removed, itemCount: next.length }
  }, db)
}

/** Reorder: move one page to an index, or replace the whole order with a permutation. */
export function reorderPageCollection(
  scope: Scope,
  id: string,
  change: { pageId: string; toIndex: number } | { order: string[] },
  db: LearningHubDB = getDb(),
): string[] {
  return withTransaction((tx) => {
    const h = tx as unknown as LearningHubDB
    owned(h, scope, id)
    const order = itemsOf(h, id)
    const next =
      'order' in change
        ? applyCollectionOrder(order, change.order)
        : moveInCollection(order, change.pageId, change.toIndex)
    if (!next)
      throw new PageCollectionError('bad-order', 'That order does not match the collection')
    const now = Date.now()
    writeOrder(h, id, next, now)
    touch(h, id, now)
    return next
  }, db)
}

/**
 * Owner cleanup (rules 3, 5, 6): remove items whose page was purged, and any trashed page the
 * owner names. Never runs by itself; the owner calls it after seeing the list in `view.removed`.
 */
export function cleanupPageCollection(
  scope: Scope,
  id: string,
  opts: { includeTrashed?: string[] } = {},
  db: LearningHubDB = getDb(),
): { removed: string[]; itemCount: number } {
  return withTransaction((tx) => {
    const h = tx as unknown as LearningHubDB
    owned(h, scope, id)
    const order = itemsOf(h, id)
    const rows = order.length
      ? h
          .select()
          .from(workspacePages)
          .where(
            and(
              eq(workspacePages.workspaceId, scope.workspaceId),
              inArray(workspacePages.id, order),
            ),
          )
          .all()
      : []
    const live = new Map(rows.map((p) => [p.id, p]))
    const named = new Set(opts.includeTrashed ?? [])
    const removed = order.filter((p) => {
      const page = live.get(p)
      return !page || (page.deletedAt !== null && named.has(p))
    })
    if (removed.length) {
      const drop = new Set(removed)
      const now = Date.now()
      writeOrder(
        h,
        id,
        order.filter((p) => !drop.has(p)),
        now,
      )
      touch(h, id, now)
    }
    return { removed, itemCount: order.length - removed.length }
  }, db)
}
