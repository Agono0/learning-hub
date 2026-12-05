/**
 * Resuming a notebook (spec 18/46 RSM-007).
 *
 * A notebook opens on the page it was left on, at the zoom it was left at, with the same tool in hand, because
 * finding your place in a drawing is harder than finding it in text. The selection is deliberately not kept:
 * coming back to a page with something selected invites a stroke that deletes it.
 */

export interface InkResume {
  page: number
  /** 1 is the fitted page; the range is clamped so a stored odd value cannot open a page unreadable. */
  zoom: number
  /** The tool that was in hand, by id, or null when the notebook has no tools. */
  toolId: string | null
}

export const INK_ZOOM_MIN = 0.5
export const INK_ZOOM_MAX = 4

/** What a notebook opens with, from whatever was stored, including nothing. */
export function inkResumeFor(stored: Partial<InkResume> | null | undefined): InkResume {
  const page = Number(stored?.page)
  const zoom = Number(stored?.zoom)
  const toolId = stored?.toolId
  return {
    page: Number.isInteger(page) && page >= 1 ? page : 1,
    zoom: Number.isFinite(zoom) ? Math.min(INK_ZOOM_MAX, Math.max(INK_ZOOM_MIN, zoom)) : 1,
    toolId: typeof toolId === 'string' && toolId !== '' ? toolId : null,
  }
}

/**
 * What to store when leaving a notebook. The selection is dropped here rather than at read time, so nothing
 * that could act on it is ever written.
 */
export function inkResumeState(state: InkResume & { selection?: unknown }): InkResume {
  const base = inkResumeFor(state)
  return base
}

/** Restoring after a crash uses the same record, which is why it is written on leave and after every page turn. */
export function inkResumeAfterCrash(stored: Partial<InkResume> | null | undefined): InkResume {
  return inkResumeFor(stored)
}

/**
 * What a notebook opens with when the document's length is known: the same record, with the page
 * clamped to the last page that exists rather than only to 1. `pageClamped` is set when the stored
 * page no longer exists, so the caller can say so instead of landing the reader on a blank page.
 */
export function inkResumeInDocument(
  stored: Partial<InkResume> | null | undefined,
  pageCount: number,
): InkResume & { pageClamped: boolean } {
  const base = inkResumeFor(stored)
  const last = Math.max(1, Math.floor(pageCount))
  const page = Math.min(base.page, last)
  return { ...base, page, pageClamped: page !== base.page }
}

/** The keys a notebook writes, so a reader can see what is remembered. */
export const INK_RESUME_KEYS = ['page', 'zoom', 'toolId'] as const
