/**
 * @file index.ts
 * @description Shortcut override store rules (spec 25, PLAT-973).
 *
 * Pure, no I/O. Bindings are a per-device preference, so overrides live in localStorage rather
 * than a settings column (rule 1). Every read validates against core's schema and returns an empty
 * set when anything is wrong, including off-browser (rules 2-3). The store persists; conflicts are
 * core's `detectConflicts` to report, not this module's to resolve (rule 4). An empty set means
 * the shipped defaults apply, so clearing storage is a full reset (rule 5).
 */
import { shortcutOverridesSchema, type ShortcutOverrides } from '../tasks/shortcuts'

/** The one key the overrides live under (rule 1). */
export const SHORTCUT_OVERRIDES_STORAGE_KEY = 'lh:shortcut-overrides'

/** No settings column carries these; per-device is the documented intent (rule 1). */
export function overridesLiveInSettingsColumn(): false {
  return false
}

/** Tolerant read: bad JSON, a wrong shape, or no storage all yield the empty set (rules 2-3). */
export function parseShortcutOverrides(raw: string | null): ShortcutOverrides {
  if (raw === null || raw === '') return {}
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return {}
  }
  const result = shortcutOverridesSchema.safeParse(parsed)
  return result.success ? result.data : {}
}

/** Server-side rendering reads the empty set; hydration loads the real one (rule 3). */
export function serverOverrides(): ShortcutOverrides {
  return {}
}

/** The store persists and never adjudicates which binding wins (rule 4). */
export function storeAdjudicatesConflicts(): false {
  return false
}

/** Dropping one override returns that action to its default combo (rule 5). */
export function clearOverride(overrides: ShortcutOverrides, id: string): ShortcutOverrides {
  const next = { ...overrides }
  delete next[id]
  return next
}

/** An empty set is the defaults, so a storage clear is a full reset (rule 5). */
export function isEmptyReset(overrides: ShortcutOverrides): boolean {
  return Object.keys(overrides).length === 0
}
