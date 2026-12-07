import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import {
  COLLECTION_DESCRIPTION_MAX,
  COLLECTION_MAX_ITEMS,
  COLLECTION_MIN_ITEMS,
  COLLECTION_NOTE_MAX,
  COLLECTION_TITLE_MAX,
  parseCollection,
  validateCollection,
  validateCollectionItem,
  validateCollectionOwner,
  type CollectionError,
  type ThemeCollection,
} from '../src/online/collection'

// Oracles: the three schemas this change removed, copied verbatim.
const collectionItemSchemaOracle = z
  .object({
    themeId: z.string().min(1),
    note: z.string().max(COLLECTION_NOTE_MAX).optional(),
  })
  .strict()

const collectionOwnerSchemaOracle = z
  .object({
    kind: z.enum(['user', 'team']),
    id: z.string().min(1),
  })
  .strict()

const collectionSchemaOracle = z
  .object({
    id: z.string().min(1),
    title: z.string().min(1).max(COLLECTION_TITLE_MAX),
    description: z.string().max(COLLECTION_DESCRIPTION_MAX).optional(),
    owner: collectionOwnerSchemaOracle,
    items: z.array(collectionItemSchemaOracle).min(COLLECTION_MIN_ITEMS).max(COLLECTION_MAX_ITEMS),
  })
  .strict()

/** The parse this file performed before the conversion, verbatim. */
function parseCollectionOracle(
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

  const parsed = collectionSchemaOracle.safeParse(raw)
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
  return { ok: true, collection: parsed.data as ThemeCollection }
}

const VALID = {
  id: 'collection-1',
  title: 'Morning set',
  owner: { kind: 'user' as const, id: 'user-1' },
  items: [{ themeId: 'theme-a' }, { themeId: 'theme-b', note: 'pairs well' }],
}

const COLLECTION_CASES: unknown[] = [
  undefined,
  null,
  'collection',
  42,
  [],
  {},
  VALID,
  { ...VALID, description: 'x'.repeat(COLLECTION_DESCRIPTION_MAX) },
  { ...VALID, description: 'x'.repeat(COLLECTION_DESCRIPTION_MAX + 1) },
  { ...VALID, description: 5 },
  { ...VALID, id: '' },
  { ...VALID, id: 5 },
  { ...VALID, title: '' },
  { ...VALID, title: 'x'.repeat(COLLECTION_TITLE_MAX) },
  { ...VALID, title: 'x'.repeat(COLLECTION_TITLE_MAX + 1) },
  { ...VALID, owner: { kind: 'space', id: 'u' } },
  { ...VALID, owner: { kind: 'team', id: '' } },
  { ...VALID, owner: { kind: 'user', id: 'u', extra: 1 } },
  { ...VALID, owner: 'user-1' },
  { ...VALID, items: [] },
  { ...VALID, items: [{ themeId: 'only-one' }] },
  { ...VALID, items: Array.from({ length: COLLECTION_MAX_ITEMS }, () => ({ themeId: 'a' })) },
  { ...VALID, items: Array.from({ length: COLLECTION_MAX_ITEMS + 1 }, () => ({ themeId: 'a' })) },
  { ...VALID, items: 'nope' },
  { ...VALID, items: [{ themeId: 'a' }, { themeId: 5 }] },
  { ...VALID, items: [{ themeId: 'a' }, null] },
  { ...VALID, items: [{ themeId: 'a' }, { themeId: '' }] },
  {
    ...VALID,
    items: [{ themeId: 'a' }, { themeId: 'b', note: 'x'.repeat(COLLECTION_NOTE_MAX + 1) }],
  },
  { ...VALID, items: [{ themeId: 'a' }, { themeId: 'b', extra: 1 }] },
  { ...VALID, price: 0 },
  { ...VALID, items: [{ themeId: 'a', price: 5 }, { themeId: 'b' }] },
  { ...VALID, items: [{ themeId: 'a', collectionId: 'other' }, { themeId: 'b' }] },
  { ...VALID, unknownKey: 'refused' },
  { ...VALID, items: [{ themeId: 'a' }, { themeId: 'b', items: [] }] },
]

const label = (v: unknown) => {
  try {
    return JSON.stringify(v) ?? String(v)
  } catch {
    return String(v)
  }
}

describe('collection parse conversion', () => {
  it.each(COLLECTION_CASES.map((v) => [label(v), v] as const))(
    'parseCollection agrees with the oracle on %s',
    (_l, input) => {
      expect(parseCollection(input)).toEqual(parseCollectionOracle(input))
    },
  )

  it('agrees with the item oracle on its own', () => {
    const cases: unknown[] = [
      { themeId: 'a' },
      { themeId: 'a', note: 'x' },
      { themeId: '' },
      { themeId: 5 },
      { themeId: 'a', note: 5 },
      { themeId: 'a', note: 'x'.repeat(COLLECTION_NOTE_MAX + 1) },
      { themeId: 'a', extra: 1 },
      {},
      null,
    ]
    for (const input of cases) {
      const oracle = collectionItemSchemaOracle.safeParse(input)
      const ours = validateCollectionItem(input)
      expect('data' in ours).toBe(oracle.success)
      if (oracle.success) expect(ours).toEqual({ data: oracle.data })
    }
  })

  it('agrees with the owner oracle on its own', () => {
    const cases: unknown[] = [
      { kind: 'user', id: 'u' },
      { kind: 'team', id: 't' },
      { kind: 'space', id: 'u' },
      { kind: 'user', id: '' },
      { kind: 'user', id: 'u', extra: 1 },
      {},
      null,
    ]
    for (const input of cases) {
      const oracle = collectionOwnerSchemaOracle.safeParse(input)
      const ours = validateCollectionOwner(input)
      expect('data' in ours).toBe(oracle.success)
      if (oracle.success) expect(ours).toEqual({ data: oracle.data })
    }
  })

  it('keeps the invalid detail text, which carries the zod message', () => {
    const result = parseCollection({ ...VALID, title: 5 })
    expect(result).toEqual({
      ok: false,
      error: { code: 'invalid', detail: 'title: Invalid input: expected string, received number' },
    })
  })

  it('refuses an unknown key by name rather than stripping it', () => {
    const parsed = validateCollection({ ...VALID, priceTag: 1 })
    expect('issues' in parsed).toBe(true)
    if (!('issues' in parsed)) return
    expect(parsed.issues[0].message).toBe('Unrecognized key: "priceTag"')
  })

  it('reports a nested item failure at its index', () => {
    const parsed = validateCollection({ ...VALID, items: [{ themeId: 'a' }, { themeId: 5 }] })
    expect('issues' in parsed).toBe(true)
    if (!('issues' in parsed)) return
    expect(parsed.issues[0].path).toEqual(['items', 1, 'themeId'])
  })
})
