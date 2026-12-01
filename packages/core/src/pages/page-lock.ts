/**
 * A page its user locks (DSG-13800..13801), on the existing `workspace_pages.locked` flag.
 *
 * A locked page keeps every block as it stands. It still scrolls, opens a block's text for reading,
 * keeps its selection, copies and prints. Typing, deleting and moving do nothing, and the app never
 * says why. The app never locks a page by itself and never asks for a password to unlock.
 */
import type { Page } from './types'

export const PAGE_LOCK_ENTRY_KEY = 'designer.pageLock.lock'

export const PAGE_UNLOCK_ENTRY_KEY = 'designer.pageLock.unlock'

export type PageAction =
  'scroll' | 'read' | 'select' | 'copy' | 'print' | 'type' | 'delete' | 'move' | 'edit'

const READ_ONLY_ACTIONS: ReadonlySet<PageAction> = new Set([
  'scroll',
  'read',
  'select',
  'copy',
  'print',
])

/** DSG-13800.6: the lock belongs to one page, so only that page's own flag counts. */
export function isPageLocked(page: Pick<Page, 'locked'>): boolean {
  return page.locked === true
}

/** DSG-13801: what a locked page allows. An unlocked page allows everything. */
export function allowsAction(locked: boolean, action: PageAction): boolean {
  return !locked || READ_ONLY_ACTIONS.has(action)
}

/** The patch the menu entry sends. Locking and unlocking are the same entry. */
export function lockPatch(locked: boolean): { locked: boolean } {
  return { locked: !locked }
}

const DELETE_KEYS = new Set(['Backspace', 'Delete'])

const MOVE_KEYS = new Set(['ArrowUp', 'ArrowDown'])

/**
 * DSG-13801.1..5: what a key press does on a locked page. `ignore` means swallow the key without a
 * message and without clearing the selection. Arrow keys alone move the selection, so only the
 * move-with-modifier chord is swallowed. Copy and select-all stay with the browser.
 */
export function lockedKeyDecision(
  locked: boolean,
  event: { key: string; ctrlKey?: boolean; metaKey?: boolean; altKey?: boolean },
): 'pass' | 'ignore' {
  if (!locked) return 'pass'
  const mod = event.ctrlKey === true || event.metaKey === true
  if (mod && ['c', 'a', 'p', 'f'].includes(event.key.toLowerCase())) return 'pass'
  if (DELETE_KEYS.has(event.key)) return 'ignore'
  if (MOVE_KEYS.has(event.key) && event.altKey === true) return 'ignore'
  if (mod) return 'ignore'
  if (event.key.length === 1 || event.key === 'Enter' || event.key === 'Tab') {
    return event.key === 'Tab' ? 'pass' : 'ignore'
  }
  return 'pass'
}
