/**
 * Designer template packs (spec 06.05 DSG-400, migration 298).
 *
 * Install records the pack version and every local id it created, so an update can skip what the
 * user edited and a removal can take back only what the pack still owns. Installing a pack that is
 * already installed is a conflict rather than a silent second copy; after a removal the rows are
 * gone and the pack can be installed again.
 *
 * AS-BUILT: `./template-builder.ts` and the `template_installs` table already record one installed
 * copy of a released template (spec 49 VTB-450), with its own apply and update history, served by
 * `/api/templates/installs`. This module is the pack level record DSG-400 needs: which pack and
 * version created which local item, so an update can skip what the user edited and a removal can
 * take back only what the pack owns. It neither replaces nor duplicates that path, and no new route
 * was added for it because the install surface already exists there.
 */
import { and, asc, eq } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { templatePackItems, templatePacks, type TemplatePackRow } from '../schema'
import type { Transaction } from '../transaction'

type Db = LearningHubDB | Transaction

export class PackConflictError extends Error {
  readonly status: 409 | 404
  constructor(message: string, status: 409 | 404 = 409) {
    super(message)
    this.name = 'PackConflictError'
    this.status = status
  }
}

export interface PackItemInput {
  itemId: string
  localId: string
  kind: string
  direction?: 'ltr' | 'rtl'
}

/** Prefix for items a removal left behind because the user had edited them. */
export const DETACHED_PACK_PREFIX = 'detached:'

export function getPack(packId: string, db: Db = getDb()): TemplatePackRow | null {
  return db.select().from(templatePacks).where(eq(templatePacks.packId, packId)).get() ?? null
}

/** Items in install order, so a caller can rely on the order the pack declared. */
export function listPackItems(packId: string, db: Db = getDb()) {
  return db
    .select()
    .from(templatePackItems)
    .where(eq(templatePackItems.packId, packId))
    .orderBy(asc(templatePackItems.id))
    .all()
}

/** Record an install. A pack that is already installed is a conflict, not a second copy. */
export function recordInstall(
  input: { packId: string; version: number; items: readonly PackItemInput[] },
  db: Db = getDb(),
): TemplatePackRow {
  if (!input.packId?.trim()) throw new PackConflictError('A pack needs an id.')
  if (!Number.isInteger(input.version) || input.version < 1) {
    throw new PackConflictError('A pack needs a version.')
  }
  if (getPack(input.packId, db)) throw new PackConflictError('This pack is already installed.')
  const row = db
    .insert(templatePacks)
    .values({ packId: input.packId, version: input.version })
    .returning()
    .get()
  for (const item of input.items) {
    db.insert(templatePackItems)
      .values({
        packId: input.packId,
        itemId: item.itemId,
        localId: item.localId,
        kind: item.kind,
        direction: item.direction ?? 'ltr',
        installedVersion: input.version,
        editedSinceInstall: 0,
      })
      .run()
  }
  return row
}

/** Mark an item as edited by the user, which makes every later update skip it. */
export function markItemEdited(packId: string, itemId: string, db: Db = getDb()): void {
  const existing = db
    .select()
    .from(templatePackItems)
    .where(and(eq(templatePackItems.packId, packId), eq(templatePackItems.itemId, itemId)))
    .get()
  if (!existing) throw new PackConflictError('No such pack item.', 404)
  db.update(templatePackItems)
    .set({ editedSinceInstall: 1 })
    .where(and(eq(templatePackItems.packId, packId), eq(templatePackItems.itemId, itemId)))
    .run()
}

export interface PackUpdateResult {
  updated: string[]
  skipped: Array<{ itemId: string; reason: 'edited-since-install' }>
  version: number
}

/** Apply a newer pack version to the items the user left alone. */
export function applyPackUpdate(
  input: { packId: string; version: number; itemIds: readonly string[] },
  db: Db = getDb(),
): PackUpdateResult {
  const pack = getPack(input.packId, db)
  if (!pack) throw new PackConflictError('This pack is not installed.', 404)
  if (input.version <= pack.version)
    throw new PackConflictError('This pack version is already applied.')
  const updated: string[] = []
  const skipped: PackUpdateResult['skipped'] = []
  for (const itemId of input.itemIds) {
    const item = db
      .select()
      .from(templatePackItems)
      .where(and(eq(templatePackItems.packId, input.packId), eq(templatePackItems.itemId, itemId)))
      .get()
    if (!item) continue
    if (item.editedSinceInstall === 1) {
      skipped.push({ itemId, reason: 'edited-since-install' })
      continue
    }
    db.update(templatePackItems)
      .set({ installedVersion: input.version })
      .where(and(eq(templatePackItems.packId, input.packId), eq(templatePackItems.itemId, itemId)))
      .run()
    updated.push(itemId)
  }
  db.update(templatePacks)
    .set({ version: input.version })
    .where(eq(templatePacks.packId, input.packId))
    .run()
  return { updated, skipped, version: input.version }
}

export interface PackRemovalResult {
  removed: string[]
  kept: string[]
}

/** Remove a pack: take back the items it still owns, keep the ones the user edited. */
export function removePack(packId: string, db: Db = getDb()): PackRemovalResult {
  const pack = getPack(packId, db)
  if (!pack) throw new PackConflictError('This pack is not installed.', 404)
  const items = listPackItems(packId, db)
  const removed: string[] = []
  const kept: string[] = []
  for (const item of items) {
    if (item.editedSinceInstall === 1) {
      kept.push(item.localId)
      db.update(templatePackItems)
        .set({ packId: `${DETACHED_PACK_PREFIX}${packId}` })
        .where(eq(templatePackItems.id, item.id))
        .run()
      continue
    }
    removed.push(item.localId)
    db.delete(templatePackItems).where(eq(templatePackItems.id, item.id)).run()
  }
  db.delete(templatePacks).where(eq(templatePacks.packId, packId)).run()
  return { removed, kept }
}
