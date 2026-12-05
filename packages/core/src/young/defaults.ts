/**
 * The changed defaults in young members mode (COL-901).
 */

export const YOUNG_MODE_DEFAULTS = {
  directMessages: false,
  guestAccess: false,
  publicLinks: false,
  nameDisplay: 'first_name',
  presence: 'shared_pages_only',
} as const

export type YoungModeDefaults = typeof YOUNG_MODE_DEFAULTS

/** The list shown to owners: each changed default in plain words. */
export function changedDefaultsList(): { key: keyof YoungModeDefaults; value: string }[] {
  return Object.entries(YOUNG_MODE_DEFAULTS).map(([key, value]) => ({
    key: key as keyof YoungModeDefaults,
    value: String(value),
  }))
}

/**
 * The first name shows in shared content. The given name comes first in both
 * Western and Arabic order; a family-first order takes the last word.
 */
export function firstNameForDisplay(fullName: string, order: 'given_first' | 'family_first'): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return ''
  return order === 'family_first' ? parts[parts.length - 1] : parts[0]
}

/** Presence shows only inside shared pages while the mode is on. */
export function presenceVisible(context: 'shared_page' | 'elsewhere', youngMode: boolean): boolean {
  return youngMode ? context === 'shared_page' : true
}
