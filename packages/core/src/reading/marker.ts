/**
 * Where the reader's eyes left off (spec 18/42 PTN-006).
 *
 * After an interruption the reader comes back to a page and has to find the line again. A marker on the last
 * paragraph read saves that search, and it is a bar plus a word rather than a colour alone, because a coloured
 * bar says nothing to a reader who cannot see it. Nothing here tracks eyes: the marker is the last paragraph
 * that was on screen, which is what the position record already holds.
 */

export interface ReadingMarker {
  /** The paragraph the marker sits on, or null when there is none to show. */
  paragraphId: string | null
  /** The words beside the bar, so the marker is readable and not only visible. */
  labelKey: string
}

/** The catalog key of the marker's word, kept here so the marker cannot be drawn without it. */
export const MARKER_LABEL_KEY = 'l6.reader.marker.resume'

/** Whether the marker is shown at all; a reader can turn it off and keep the position record. */
export function markerEnabled(stored: unknown): boolean {
  return stored !== false && stored !== 'false'
}

/**
 * The marker for a page: the last paragraph read, unless the page changed, in which case there is nothing to
 * point at yet. Clearing on a page change is what stops an old marker from pointing at a paragraph that is no
 * longer where it was.
 */
export function markerFor(
  stored: { paragraphId: string | null; page: number } | null,
  currentPage: number,
  opts: { enabled?: boolean } = {},
): ReadingMarker | null {
  if (opts.enabled === false) return null
  if (!stored || stored.paragraphId === null) return null
  if (stored.page !== currentPage) return null
  return { paragraphId: stored.paragraphId, labelKey: MARKER_LABEL_KEY }
}

/** What resuming reads out, so a screen reader hears the same thing the bar shows. */
export function resumeAnnouncement(marker: ReadingMarker | null): string {
  return marker ? MARKER_LABEL_KEY : ''
}
