/**
 * Theme collections (spec 07 MKT-1400): a small ordered set of themes that belong together, installed
 * one theme at a time. Pure rules, no I/O.
 *
 * Two things the shape itself enforces. There is no price field, and the schema is strict, so a
 * collection that carries one is refused rather than quietly stripped. And an item is a theme
 * reference and nothing else: a collection cannot hold a collection, so the model stays flat.
 */
import { z } from 'zod'

export const COLLECTION_MIN_ITEMS = 2
export const COLLECTION_MAX_ITEMS = 20
export const COLLECTION_TITLE_MAX = 80
export const COLLECTION_DESCRIPTION_MAX = 400
export const COLLECTION_NOTE_MAX = 140

/** An item is a published theme reference, with the one line saying why it belongs. */
export const collectionItemSchema = z
  .object({
    themeId: z.string().min(1),
    note: z.string().max(COLLECTION_NOTE_MAX).optional(),
  })
  .strict()

export const collectionOwnerSchema = z
  .object({
    kind: z.enum(['user', 'team']),
    id: z.string().min(1),
  })
  .strict()

export const collectionSchema = z
  .object({
    id: z.string().min(1),
    title: z.string().min(1).max(COLLECTION_TITLE_MAX),
    description: z.string().max(COLLECTION_DESCRIPTION_MAX).optional(),
    owner: collectionOwnerSchema,
    items: z.array(collectionItemSchema).min(COLLECTION_MIN_ITEMS).max(COLLECTION_MAX_ITEMS),
  })
  .strict()

export type ThemeCollection = z.infer<typeof collectionSchema>
export type CollectionItem = z.infer<typeof collectionItemSchema>

export type CollectionError =
  | { code: 'too_few_items'; min: number }
  | { code: 'too_many_items'; max: number }
  | { code: 'nested_collection' }
  | { code: 'price_not_allowed'; field: string }
  | { code: 'invalid'; detail: string }
  | { code: 'not_a_theme'; themeId: string }

/**
 * Parses a collection from stored or submitted JSON. A price anywhere is refused by name, a nested
 * collection is refused as nesting, and anything else that fails says which field failed.
 */
export function parseCollection(
  raw: unknown,
): { ok: true; collection: ThemeCollection } | { ok: false; error: CollectionError } {
  if (raw && typeof raw === 'object') {
    const record = raw as Record<string, unknown>
    for (const key of Object.keys(record)) {
      if (/price|amount|cost|currency/i.test(key)) {
        return { ok: false, error: { code: 'price_not_allowed', field: key } }
      }
    }
    const items = record.items
    if (Array.isArray(items)) {
      for (const item of items) {
        if (item && typeof item === 'object') {
          const keys = Object.keys(item as Record<string, unknown>)
          if (keys.includes('items') || keys.includes('collectionId')) {
            return { ok: false, error: { code: 'nested_collection' } }
          }
          for (const key of keys) {
            if (/price|amount|cost|currency/i.test(key)) {
              return { ok: false, error: { code: 'price_not_allowed', field: `items.${key}` } }
            }
          }
        }
      }
      if (items.length < COLLECTION_MIN_ITEMS) {
        return { ok: false, error: { code: 'too_few_items', min: COLLECTION_MIN_ITEMS } }
      }
      if (items.length > COLLECTION_MAX_ITEMS) {
        return { ok: false, error: { code: 'too_many_items', max: COLLECTION_MAX_ITEMS } }
      }
    }
  }

  const parsed = collectionSchema.safeParse(raw)
  if (!parsed.success) {
    const first = parsed.error.issues[0]
    return {
      ok: false,
      error: {
        code: 'invalid',
        detail: first ? `${first.path.join('.') || 'collection'}: ${first.message}` : 'collection',
      },
    }
  }
  return { ok: true, collection: parsed.data }
}

/**
 * Whether an owner may edit a collection. A team collection is editable by the space's editors, which
 * the caller resolves into `isSpaceEditor`; this file does not read a roster.
 */
export function canEditCollection(
  collection: ThemeCollection,
  actor: { userId: string; isSpaceEditor: boolean },
): boolean {
  if (collection.owner.kind === 'user') return collection.owner.id === actor.userId
  return actor.isSpaceEditor
}

/** Order is manual and the owner sets it: this is the reorder, and nothing else sorts the list. */
export function reorderCollection(
  collection: ThemeCollection,
  from: number,
  to: number,
): { ok: true; collection: ThemeCollection } | { ok: false; error: CollectionError } {
  const items = [...collection.items]
  if (from < 0 || from >= items.length || to < 0 || to >= items.length) {
    return { ok: false, error: { code: 'invalid', detail: 'items: index out of range' } }
  }
  const [moved] = items.splice(from, 1)
  items.splice(to, 0, moved!)
  return { ok: true, collection: { ...collection, items } }
}

/** Adding an item refuses a theme that is not published, and refuses going over the limit. */
export function addToCollection(
  collection: ThemeCollection,
  item: CollectionItem,
  theme: { id: string; state: 'published' | 'removed' | 'deprecated' },
): { ok: true; collection: ThemeCollection } | { ok: false; error: CollectionError } {
  if (theme.id !== item.themeId || theme.state !== 'published') {
    return { ok: false, error: { code: 'not_a_theme', themeId: item.themeId } }
  }
  if (collection.items.length >= COLLECTION_MAX_ITEMS) {
    return { ok: false, error: { code: 'too_many_items', max: COLLECTION_MAX_ITEMS } }
  }
  if (collection.items.some((existing) => existing.themeId === item.themeId)) {
    return {
      ok: false,
      error: { code: 'invalid', detail: 'items: theme already in the collection' },
    }
  }
  return { ok: true, collection: { ...collection, items: [...collection.items, item] } }
}

/**
 * Installing from a collection is one theme at a time, with its own confirmation. This returns the next
 * single theme to offer, never the whole set: there is no function here that installs them all.
 */
export function nextInstallStep(
  collection: ThemeCollection,
  installedThemeIds: string[],
): { themeId: string; note?: string } | null {
  const next = collection.items.find((item) => !installedThemeIds.includes(item.themeId))
  return next ? { themeId: next.themeId, ...(next.note ? { note: next.note } : {}) } : null
}

/** Deleting a collection uninstalls nothing, and this says so in the only place it could be forgotten. */
export function deleteCollection(): { uninstalls: 0 } {
  return { uninstalls: 0 }
}
