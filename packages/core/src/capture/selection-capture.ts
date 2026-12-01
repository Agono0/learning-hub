/**
 * Capture from a browser selection and from the address bar (spec 17.02, QCP-008).
 *
 * The context menu entry saves the selection with the page URL (rule 1). The address bar keyword
 * saves text, and the keyword followed by a URL saves a link (rule 2). A selection over 5,000
 * characters is trimmed with the limit stated and the full text offered as an attachment (rule 3).
 * The save shows a toast with undo for five seconds (rule 4), and the item records its source URL
 * and the selection quote (rule 5).
 *
 * Pure: the service worker passes the selection and the page in, one item comes out.
 */

/** QCP-008 rule 3: the selection cap before the trim is stated. */
export const SELECTION_MAX_CHARS = 5000

/** QCP-008 rule 4: the toast window. */
export const TOAST_UNDO_MS = 5000

/** QCP-008 rule 2: the address bar keyword, with the space that separates it from the text. */
export const OMNIBOX_KEYWORD = 'lh '

export interface SelectionCapture {
  kind: 'text' | 'link'
  text: string
  sourceUrl: string
  sourceQuote: string
  /** QCP-008 rule 3: set when the selection was trimmed, so the limit is stated. */
  trimmed: { limitChars: number; fullTextOffered: true } | null
}

/** QCP-008 rules 1, 3 and 5: the item, its source and its quote. */
export function captureSelection(selection: string, pageUrl: string): SelectionCapture {
  const text = selection
  const trimmed =
    text.length > SELECTION_MAX_CHARS
      ? { limitChars: SELECTION_MAX_CHARS, fullTextOffered: true as const }
      : null
  return {
    kind: 'text',
    text: text.slice(0, SELECTION_MAX_CHARS),
    sourceUrl: pageUrl,
    sourceQuote: text.slice(0, SELECTION_MAX_CHARS),
    trimmed,
  }
}

/** QCP-008 rule 2: the keyword saves text, and a URL after it saves a link. */
export function captureFromOmnibox(input: string): {
  kind: 'text' | 'link' | 'none'
  text: string
} {
  if (!input.startsWith(OMNIBOX_KEYWORD)) return { kind: 'none', text: '' }
  const body = input.slice(OMNIBOX_KEYWORD.length).trim()
  if (body === '') return { kind: 'none', text: '' }
  return { kind: /^(https?:\/\/|www\.)\S+$/i.test(body) ? 'link' : 'text', text: body }
}

/** QCP-008 rule 4: the toast lasts five seconds and its undo removes the item. */
export function toastUndo(
  itemId: string,
  pressed: boolean,
): {
  itemId: string
  removesItem: boolean
  windowMs: number
} {
  return { itemId, removesItem: pressed, windowMs: TOAST_UNDO_MS }
}

/** QCP-008 rule 3: the trim is stated in words with the limit. */
export function trimMessage(limitChars: number): { template: string; limitChars: number } {
  return { template: 'capture.selection.trimmed', limitChars }
}
