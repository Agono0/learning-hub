/**
 * Theme collections (spec 07 MKT-1400). The rules live in `@learning-hub/core/online`
 * (`collection.ts`): 2 to 20 themes, a manual order, no price anywhere, no nesting. A collection is
 * parsed on the way in and parsed again on the way out, so a stored collection that a later rule would
 * refuse is refused rather than served.
 *
 * Installing takes one theme from a collection. A collection is not installed as a whole, because the
 * only thing a collection promises is the order a person put its themes in.
 */
import { desc, eq } from 'drizzle-orm'
import {
  parseCollection,
  type CollectionError,
  type ThemeCollection,
} from '@learning-hub/core/online/collection'
import { getDb, type LearningHubDB } from '../client'
import { themeCollections } from '../schema'

export type CollectionRepoError =
  CollectionError | { code: 'not_found' } | { code: 'stored_invalid' }

function newId(): string {
  const bytes = new Uint8Array(8)
  globalThis.crypto.getRandomValues(bytes)
  return `col_${Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')}`
}

function toCollection(row: typeof themeCollections.$inferSelect): ThemeCollection | null {
  let items: unknown
  try {
    items = JSON.parse(row.itemsJson)
  } catch {
    return null
  }
  const parsed = parseCollection({
    id: row.id,
    title: row.title,
    description: row.description ?? undefined,
    owner: { kind: row.ownerKind, id: row.ownerId },
    items,
  })
  return parsed.ok ? parsed.collection : null
}

export function createThemeCollection(
  raw: unknown,
  now: string = new Date().toISOString(),
  database?: LearningHubDB,
): { ok: true; collection: ThemeCollection } | { ok: false; error: CollectionRepoError } {
  const db = database ?? getDb()
  const withId =
    raw && typeof raw === 'object' && !('id' in (raw as Record<string, unknown>))
      ? { ...(raw as Record<string, unknown>), id: newId() }
      : raw
  const parsed = parseCollection(withId)
  if (!parsed.ok) return { ok: false, error: parsed.error }
  db.insert(themeCollections)
    .values({
      id: parsed.collection.id,
      title: parsed.collection.title,
      description: parsed.collection.description ?? null,
      ownerKind: parsed.collection.owner.kind,
      ownerId: parsed.collection.owner.id,
      itemsJson: JSON.stringify(parsed.collection.items),
      installs: 0,
      createdAt: now,
      updatedAt: now,
    })
    .run()
  return { ok: true, collection: parsed.collection }
}

export function listThemeCollections(database?: LearningHubDB): {
  id: string
  title: string
  description: string | null
  owner: ThemeCollection['owner']
  itemCount: number
  installs: number
}[] {
  const db = database ?? getDb()
  return db
    .select()
    .from(themeCollections)
    .orderBy(desc(themeCollections.createdAt))
    .all()
    .map((row) => {
      const collection = toCollection(row)
      return {
        id: row.id,
        title: row.title,
        description: row.description,
        owner: { kind: row.ownerKind, id: row.ownerId },
        itemCount: collection?.items.length ?? 0,
        themeIds: collection?.items.map((item) => item.themeId) ?? [],
        installs: row.installs,
      }
    })
}

export function getThemeCollection(
  id: string,
  database?: LearningHubDB,
):
  | { ok: true; collection: ThemeCollection; installs: number }
  | { ok: false; error: CollectionRepoError } {
  const db = database ?? getDb()
  const row = db.select().from(themeCollections).where(eq(themeCollections.id, id)).get()
  if (!row) return { ok: false, error: { code: 'not_found' } }
  const collection = toCollection(row)
  if (!collection) return { ok: false, error: { code: 'stored_invalid' } }
  return { ok: true, collection, installs: row.installs }
}

/**
 * Installs one theme from a collection. The theme has to be one the collection lists, and the count goes
 * up by one: a collection is never installed as a whole and nothing here touches anyone's theme.
 */
export function installFromCollection(
  id: string,
  themeId: string,
  database?: LearningHubDB,
): { ok: true; themeId: string; installs: number } | { ok: false; error: CollectionRepoError } {
  const db = database ?? getDb()
  const read = getThemeCollection(id, db)
  if (!read.ok) return read
  const listed = read.collection.items.some((item) => item.themeId === themeId)
  if (!listed) return { ok: false, error: { code: 'not_a_theme', themeId } }
  const installs = read.installs + 1
  db.update(themeCollections)
    .set({ installs, updatedAt: new Date().toISOString() })
    .where(eq(themeCollections.id, id))
    .run()
  return { ok: true, themeId, installs }
}
