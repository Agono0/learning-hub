/**
 * Theme collections (spec 07 MKT-1400): a small ordered set of themes that belong together, installed
 * one theme at a time. Pure rules, no I/O.
 *
 * Two things the shape itself enforces. There is no price field, and the schema is strict, so a
 * collection that carries one is refused rather than quietly stripped. And an item is a theme
 * reference and nothing else: a collection cannot hold a collection, so the model stays flat.
 */
export const COLLECTION_MIN_ITEMS = 2
export const COLLECTION_MAX_ITEMS = 20
export const COLLECTION_TITLE_MAX = 80
export const COLLECTION_DESCRIPTION_MAX = 400
export const COLLECTION_NOTE_MAX = 140

/** One validation problem: the field it belongs to, and what was wrong with it. */
export interface CollectionIssue {
  path: (string | number)[]
  message: string
}

function typeName(raw: unknown): string {
  if (raw === null) return 'null'
  if (Array.isArray(raw)) return 'array'
  return typeof raw
}

function isPlainObject(raw: unknown): raw is Record<string, unknown> {
  return typeof raw === 'object' && raw !== null && !Array.isArray(raw)
}

function expectObject(
  raw: unknown,
  path: (string | number)[],
  issues: CollectionIssue[],
): raw is Record<string, unknown> {
  if (isPlainObject(raw)) return true
  issues.push({ path, message: `Invalid input: expected object, received ${typeName(raw)}` })
  return false
}

function expectString(
  raw: unknown,
  path: (string | number)[],
  issues: CollectionIssue[],
  min: number,
  max?: number,
): string | undefined {
  if (typeof raw !== 'string') {
    issues.push({ path, message: `Invalid input: expected string, received ${typeName(raw)}` })
    return undefined
  }
  if (raw.length < min) {
    issues.push({ path, message: `Too small: expected string to have >=${min} characters` })
    return undefined
  }
  if (max !== undefined && raw.length > max) {
    issues.push({ path, message: `Too big: expected string to have <=${max} characters` })
    return undefined
  }
  return raw
}

function expectKeys(
  raw: Record<string, unknown>,
  allowed: readonly string[],
  path: (string | number)[],
  issues: CollectionIssue[],
): void {
  const extra = Object.keys(raw).filter((key) => !allowed.includes(key))
  if (extra.length === 0) return
  const quoted = extra.map((key) => `"${key}"`).join(', ')
  issues.push({
    path,
    message: `${extra.length === 1 ? 'Unrecognized key' : 'Unrecognized keys'}: ${quoted}`,
  })
}

/** An item is a published theme reference, with the one line saying why it belongs. */
export interface CollectionItem {
  themeId: string
  note?: string
}

export function validateCollectionItem(
  raw: unknown,
  path: (string | number)[] = [],
): { data: CollectionItem } | { issues: CollectionIssue[] } {
  const issues: CollectionIssue[] = []
  if (!expectObject(raw, path, issues)) return { issues }
  expectKeys(raw, ['themeId', 'note'], path, issues)
  const themeId = expectString(raw.themeId, [...path, 'themeId'], issues, 1)
  const note =
    raw.note === undefined
      ? undefined
      : expectString(raw.note, [...path, 'note'], issues, 0, COLLECTION_NOTE_MAX)
  if (issues.length > 0) return { issues }
  return {
    data:
      note === undefined ? { themeId: themeId as string } : { themeId: themeId as string, note },
  }
}

export interface CollectionOwner {
  kind: 'user' | 'team'
  id: string
}

export function validateCollectionOwner(
  raw: unknown,
  path: (string | number)[] = [],
): { data: CollectionOwner } | { issues: CollectionIssue[] } {
  const issues: CollectionIssue[] = []
  if (!expectObject(raw, path, issues)) return { issues }
  expectKeys(raw, ['kind', 'id'], path, issues)
  const kind = raw.kind
  if (kind !== 'user' && kind !== 'team') {
    issues.push({
      path: [...path, 'kind'],
      message: 'Invalid option: expected one of "user"|"team"',
    })
  }
  const id = expectString(raw.id, [...path, 'id'], issues, 1)
  if (issues.length > 0) return { issues }
  return { data: { kind: kind as 'user' | 'team', id: id as string } }
}

export interface ThemeCollection {
  id: string
  title: string
  description?: string
  owner: CollectionOwner
  items: CollectionItem[]
}

/**
 * Validate a collection from stored or submitted JSON. Strict, like the schema
 * this replaced: an unknown key is refused by name rather than stripped, and the
 * messages are the same ones, because `parseCollection` puts the first issue's
 * path and message into its `invalid` detail.
 */
export function validateCollection(
  raw: unknown,
  path: (string | number)[] = [],
): { data: ThemeCollection } | { issues: CollectionIssue[] } {
  const issues: CollectionIssue[] = []
  if (!expectObject(raw, path, issues)) return { issues }
  expectKeys(raw, ['id', 'title', 'description', 'owner', 'items'], path, issues)

  const id = expectString(raw.id, [...path, 'id'], issues, 1)
  const title = expectString(raw.title, [...path, 'title'], issues, 1, COLLECTION_TITLE_MAX)
  const description =
    raw.description === undefined
      ? undefined
      : expectString(
          raw.description,
          [...path, 'description'],
          issues,
          0,
          COLLECTION_DESCRIPTION_MAX,
        )

  const owner = validateCollectionOwner(raw.owner, [...path, 'owner'])
  if ('issues' in owner) issues.push(...owner.issues)

  let items: CollectionItem[] = []
  const rawItems = raw.items
  if (!Array.isArray(rawItems)) {
    issues.push({
      path: [...path, 'items'],
      message: `Invalid input: expected array, received ${typeName(rawItems)}`,
    })
  } else {
    if (rawItems.length < COLLECTION_MIN_ITEMS) {
      issues.push({
        path: [...path, 'items'],
        message: `Too small: expected array to have >=${COLLECTION_MIN_ITEMS} items`,
      })
    }
    if (rawItems.length > COLLECTION_MAX_ITEMS) {
      issues.push({
        path: [...path, 'items'],
        message: `Too big: expected array to have <=${COLLECTION_MAX_ITEMS} items`,
      })
    }
    items = []
    rawItems.forEach((item, index) => {
      const parsed = validateCollectionItem(item, [...path, 'items', index])
      if ('issues' in parsed) issues.push(...parsed.issues)
      else items.push(parsed.data)
    })
  }

  if (issues.length > 0) return { issues }
  return {
    data: {
      id: id as string,
      title: title as string,
      ...(description === undefined ? {} : { description }),
      owner: (owner as { data: CollectionOwner }).data,
      items,
    },
  }
}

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

  const parsed = validateCollection(raw)
  if ('issues' in parsed) {
    const first = parsed.issues[0]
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
