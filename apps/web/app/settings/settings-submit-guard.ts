/**
 * When the settings page may write.
 *
 * The page keeps its form in local state that starts at defaults and is filled from the stored
 * row once the read lands. Save and the theme picker both send the whole form, so a write before
 * the read has landed (or after it failed) would overwrite the stored provider, retention window,
 * session length and reminders with defaults. This says why a write must not happen yet.
 *
 * The lock is the second reason, and it has a three-valued answer of its own. PUT /api/settings
 * answers 423 while a Max Focus session runs, so the page reads the lock from GET /api/focus/max
 * to hold Save before the refusal instead of after it. A read that did not answer is not the answer
 * "no session is running": taken as one, it left the form open during a session, the save came back
 * 423, and the error taxonomy has no branch for 423 - so the person was told something unexpected
 * had happened rather than that a session holds their settings. `unknown` holds the form instead.
 */
export type SettingsReadStatus = 'pending' | 'error' | 'success'

/** What the page knows about the lock: a running session, none, or a read that has not answered. */
export type SettingsLockState = 'open' | 'locked' | 'unknown'

export type SettingsSubmitBlock = 'loading' | 'failed' | 'locked' | 'lock-unknown'

export function settingsSubmitBlock(input: {
  status: SettingsReadStatus
  /** True only when the stored settings row is actually in hand. */
  hasStored: boolean
  /** The lock as the page read it; `unknown` until that read answers. */
  lock: SettingsLockState
}): SettingsSubmitBlock | null {
  if (!input.hasStored) return input.status === 'error' ? 'failed' : 'loading'
  if (input.lock === 'locked') return 'locked'
  if (input.lock === 'unknown') return 'lock-unknown'
  return null
}

/**
 * The theme picker writes the same row, so every reason a save is blocked blocks it too - the lock
 * included. A picker left live during a session applied the theme locally and lost it to the same
 * 423 on the next load.
 */
export function themeControlBlock(block: SettingsSubmitBlock | null): boolean {
  return block !== null
}
