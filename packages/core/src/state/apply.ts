/**
 * Immediate settings, saved pages and the unsaved warning (BIN-002).
 *
 * Most settings apply the moment they are changed, because that is what a switch looks like it does.
 * A page that needs a save step says so on the page itself, warns before it is left with unsaved
 * changes, and offers a reset back to what is stored.
 *
 * What it does not do: it does not store anything. It decides the mode, the warning and the reset.
 */

/** How a settings page applies its changes. */
export type ApplyMode = 'immediate' | 'saved'

/** A settings page with its pending edits. */
export interface SettingPage {
  id: string
  /** The mode the page declares; omitted means immediate. */
  mode?: ApplyMode
  /** Keys changed since the page opened or since the last save. */
  dirty: readonly string[]
}

/** The mode of a page: immediate unless the page says otherwise (rule 1). */
export function applyMode(page: SettingPage): ApplyMode {
  return page.mode ?? 'immediate'
}

/** True when the page has changes that are not saved yet. */
export function hasUnsaved(page: SettingPage): boolean {
  return applyMode(page) === 'saved' && page.dirty.length > 0
}

/**
 * The warning shown before leaving a saved page with unsaved changes (rule 3).
 *
 * Null on an immediate page and on a saved page with nothing pending: a warning that appears when
 * nothing would be lost is a warning readers learn to dismiss.
 */
export function unsavedWarning(
  page: SettingPage,
): { key: string; params: { count: number } } | null {
  if (!hasUnsaved(page)) return null
  return { key: 'a16.state.unsaved', params: { count: page.dirty.length } }
}

/** The values a reset puts back, which are the stored ones, not the defaults (rule 4). */
export function resetDraft<T extends Record<string, unknown>>(stored: T): T {
  return { ...stored }
}
