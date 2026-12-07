/**
 * When the settings page may write.
 *
 * The page keeps its form in local state that starts at defaults and is filled from the stored
 * row once the read lands. Save and the theme picker both send the whole form, so a write before
 * the read has landed (or after it failed) would overwrite the stored provider, retention window,
 * session length and reminders with defaults. This says why a write must not happen yet.
 */
export type SettingsReadStatus = 'pending' | 'error' | 'success'

export type SettingsSubmitBlock = 'loading' | 'failed' | 'locked'

export function settingsSubmitBlock(input: {
  status: SettingsReadStatus
  /** True only when the stored settings row is actually in hand. */
  hasStored: boolean
  /** A Max Focus session freezes the device's settings. */
  locked: boolean
}): SettingsSubmitBlock | null {
  if (!input.hasStored) return input.status === 'error' ? 'failed' : 'loading'
  if (input.locked) return 'locked'
  return null
}

/** The theme picker has no lock rule of its own: it is held only while the stored row is missing. */
export function themeControlBlock(block: SettingsSubmitBlock | null): boolean {
  return block === 'loading' || block === 'failed'
}
