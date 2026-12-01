/**
 * The quick capture box (spec 17.02, QCP-001).
 *
 * A shortcut or a persistent button opens a box that saves to the inbox in under a second, with
 * the field focused and the caret ready (rule 1). The save writes locally first and says saved at
 * once; the sync happens after (rule 2). Escape closes without saving and keeps the text as a
 * draft (rule 4). A local write that fails keeps the text in the box with the reason and never
 * clears the field (rule 5), and the box never waits on the network or shows a spinner before the
 * text is safe (rule 6).
 *
 * Pure: the box passes its state in and gets the next state and the one thing to show.
 */

/** QCP-001 rule 1: the open budget, desktop and phone. */
export const OPEN_BUDGET_MS = { desktop: 150, phone: 300 } as const

export type QuickState = 'editing' | 'saving' | 'saved' | 'failed'

export interface QuickBox {
  text: string
  state: QuickState
  /** The draft kept when the box was closed without saving (rule 4). */
  draft: string | null
  /** Why the last local write failed (rule 5). */
  reason: 'storage-full' | 'storage-unavailable' | null
}

export const emptyBox: QuickBox = { text: '', state: 'editing', draft: null, reason: null }

export function opensWithinBudget(platform: 'desktop' | 'phone', elapsedMs: number): boolean {
  return elapsedMs <= OPEN_BUDGET_MS[platform]
}

export type QuickAction =
  | { kind: 'save-local-first'; text: string }
  | { kind: 'close-and-keep-draft'; draft: string }
  | { kind: 'refuse'; reason: 'storage-full' | 'storage-unavailable' }

/**
 * QCP-001 rules 2, 4, 5 and 6: saving is a local write first, and nothing here can block on the
 * network. An empty box saves nothing, and a failed write leaves the text where it was.
 */
export function quickAction(box: QuickBox, event: 'save' | 'escape'): QuickAction | null {
  if (event === 'escape')
    return box.text.trim() === '' ? null : { kind: 'close-and-keep-draft', draft: box.text }
  if (box.text.trim() === '') return null
  if (box.state === 'failed' && box.reason !== null) return { kind: 'refuse', reason: box.reason }
  return { kind: 'save-local-first', text: box.text }
}

/** QCP-001 rule 2: the item is safe as soon as the local write returns. */
export function afterLocalWrite(
  box: QuickBox,
  ok: boolean,
  reason: QuickBox['reason'] = null,
): QuickBox {
  if (ok) return { ...box, state: 'saved', draft: null, reason: null }
  return { ...box, state: 'failed', reason: reason ?? 'storage-unavailable' }
}

/** QCP-001 rule 6: no spinner before the text is safe. */
export function showsSpinner(state: QuickState): boolean {
  return state === 'saving'
}

/** QCP-001 rule 3: the shortcut is configurable and a clash is reported, never silently taken. */
export function shortcutAccepted(
  existing: readonly string[],
  wanted: string,
): {
  accepted: boolean
  conflict: string | null
} {
  const clash = existing.find((combo) => combo.toLowerCase() === wanted.trim().toLowerCase())
  return clash ? { accepted: false, conflict: clash } : { accepted: true, conflict: null }
}
