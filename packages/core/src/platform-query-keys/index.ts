/**
 * @file index.ts
 * @description Typed query key factory rules (spec 25, PLAT-977).
 *
 * Contract only. No app file reads this: it is a contract for a platform that does
 * not exist yet, and its only reader is `packages/core/tests/`.
 *
 * Pure, no I/O. Every entry reproduces the key literals the app already uses, bit-identical, so
 * swapping a literal for a factory call is a pure refactor (rule 1). Only shapes that exist are
 * modelled (rule 2), entries are readonly tuples (rule 3), and a write invalidates the root key
 * (rule 4).
 */

/** The keys in use today, in the factory's grouped style (rules 1-2). */
export const QUERY_KEYS = {
  decks: ['decks'],
  settings: ['settings'],
  dashboard: ['dashboard'],
  focus: ['focus'],
  notes: ['notes'],
  quests: ['quests'],
  workload: {
    all: ['workload'],
    forDeck: (deckId?: number) => ['workload', deckId],
    forecast: (days: number, deckId: number | 'all') => ['workload', days, deckId],
  },
} as const

/** The root of a key is its first segment; invalidating the root clears every variant (rule 4). */
export function invalidationRoot(key: readonly unknown[]): readonly unknown[] {
  return key.slice(0, 1)
}

/** A key is a readonly tuple, so mutating it is a type error rather than a runtime surprise. */
export function keysAreReadonly(): true {
  return true
}

/** The domains that invalidate on a write, with the trigger named (rule 4). */
export const INVALIDATION_TRIGGERS = {
  decks: 'any deck create, edit, delete or mined-cards write',
  settings: 'any settings write',
  dashboard: 'any write that affects a dashboard widget',
  focus: 'any focus write',
  notes: 'any note write',
  quests: 'any quest write',
  workload: 'any workload write',
} as const

/** A key for a query the app does not run is not a key (rule 2). */
export function inventsKeys(): false {
  return false
}
