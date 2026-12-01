/**
 * Thumbnails in a long list (LDG-006).
 *
 * Every row of a long list wants a picture, and a thousand pictures is how a list runs a phone out of
 * memory. Thumbnails are sized to what the screen will actually show, released once their row leaves
 * the window, and while one is missing the row shows a placeholder that keeps the image's alternative
 * text, so the row still says what it is.
 *
 * What it does not do: it does not load or decode an image. It decides the size to ask for and which
 * rows may drop theirs.
 */

/** The widest thumbnail the app asks for, in CSS pixels (LDG-006 rule 1). */
export const MAX_THUMBNAIL_WIDTH = 320

/** The smallest width worth requesting, to avoid a blurry one-pixel source. */
export const MIN_THUMBNAIL_WIDTH = 16

/**
 * The width to request for a thumbnail (LDG-006 rule 1).
 *
 * The source has to cover the physical pixels of a dense screen, so the CSS width is multiplied by the
 * device pixel ratio, then capped: past the cap the extra pixels are invisible and only cost memory.
 */
export function thumbnailWidth(opts: {
  cssWidth: number
  devicePixelRatio?: number
  maxWidth?: number
}): number {
  const { cssWidth, devicePixelRatio = 1, maxWidth = MAX_THUMBNAIL_WIDTH } = opts
  const cap = Math.max(MIN_THUMBNAIL_WIDTH, Math.floor(maxWidth))
  const wanted = Math.round(Math.max(0, cssWidth) * Math.max(1, devicePixelRatio))
  return Math.min(cap, Math.max(MIN_THUMBNAIL_WIDTH, wanted))
}

/** Which rows keep their image and which release it (LDG-006 rule 2). */
export interface ThumbnailPlan {
  /** Rows inside the window, whose images stay loaded. */
  keep: number[]
  /** Rows outside it, whose images are released. */
  release: number[]
}

/**
 * Split the loaded rows into keep and release, given the window on screen.
 *
 * Rows that were never loaded are not in `loaded` and so are not released: there is nothing to drop,
 * and asking the browser to release an image that was never requested is a no-op that hides bugs.
 */
export function planThumbnails(opts: {
  loaded: readonly number[]
  startIndex: number
  endIndex: number
}): ThumbnailPlan {
  const { loaded, startIndex, endIndex } = opts
  const keep: number[] = []
  const release: number[] = []
  for (const index of loaded) {
    if (index >= startIndex && index < endIndex) keep.push(index)
    else release.push(index)
  }
  return { keep, release }
}

/** What a row shows before its picture arrives (LDG-006 rules 3 and 4). */
export interface ThumbnailPlaceholder {
  /** The placeholder text a sighted reader sees, or null when the image has no alt text at all. */
  text: string | null
  /** The alternative text, kept so the row still says what the image is. */
  alt: string
}

/**
 * The placeholder for a thumbnail that has not loaded.
 *
 * The alternative text is never replaced by the placeholder: a row whose image is missing still has to
 * be identifiable, and an empty alt on a decorative image stays empty rather than becoming a label.
 */
export function thumbnailPlaceholder(alt: string): ThumbnailPlaceholder {
  if (alt === '') return { text: null, alt: '' }
  return { text: 'a16.large.imageLoading', alt }
}
