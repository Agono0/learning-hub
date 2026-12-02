/**
 * Resume for ink and notebooks (spec 18.46 RSM-007). Page and zoom come back; a selection does not.
 */

export interface InkView {
  page: number
  zoom: number
  tool: string
}

export interface InkSaved extends InkView {
  /** Rule 3: a selection is never restored, so it is not stored. */
  selection?: never
  savedAt: number
}

export interface InkRestore extends InkView {
  /** Set when the page no longer exists, so the caller lands on the last page instead of a blank one. */
  pageClamped: boolean
}

/** Rules 1 and 2: page, zoom and the tool that was in hand. */
export function saveInk(view: InkView, savedAt: number): InkSaved {
  return { page: view.page, zoom: view.zoom, tool: view.tool, savedAt }
}

/**
 * Rules 4 and 5: the same restore runs after a crash, from the last saved view. A page past the end of
 * the document lands on the last page rather than an empty one.
 */
export function restoreInk(saved: InkSaved, pageCount: number): InkRestore {
  const last = Math.max(1, pageCount)
  const page = Math.min(Math.max(1, saved.page), last)
  return { page, zoom: saved.zoom, tool: saved.tool, pageClamped: page !== saved.page }
}
