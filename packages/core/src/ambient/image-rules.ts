/**
 * Image and audio format rules for ambient assets (spec 08 file 09, AMB-955).
 *
 * The rules that decide what a bundled image may be, what an upload becomes,
 * and when a file is refused. Nothing here reads or writes image bytes: the
 * conversion itself belongs to the platform pipeline, and this module is the
 * decision layer both the build and the picker call, so they cannot disagree.
 */

/** Rule 2 and rule 3 numbers, in one place. */
export const IMAGE_RULES = {
  /** Rule 2: background images cap at this long edge. */
  backgroundLongEdge: 2560,
  /** Rule 2: thumbnails are 320 px. */
  thumbnailEdge: 320,
  /** Rule 2: blurred placeholders are 32 px. */
  placeholderEdge: 32,
  /** Rule 1: PNG is allowed only for transparency under this size. */
  pngTransparencyMaxBytes: 100 * 1024,
  /** Rule 3: uploads convert to WebP at this quality. */
  uploadQuality: 82,
} as const

export type ImageFormat = 'webp' | 'avif' | 'png' | 'jpeg' | 'gif' | 'heic' | 'tiff'

export interface ImageFacts {
  format: ImageFormat
  bytes: number
  width: number
  height: number
  /** Animated source (GIF or an animated WebP). */
  animated?: boolean
  /** The image actually needs transparency. */
  hasAlpha?: boolean
}

/** Rule 2: true when the long edge fits the cap. */
export function fitsLongEdge(width: number, height: number, cap: number): boolean {
  return Math.max(width, height) <= cap
}

export type BundledImageVerdict =
  | { ok: true; store: 'webp' | 'avif' | 'png'; convert: boolean; notes: string[] }
  | {
      ok: false
      reason: 'unsupported-format' | 'png-without-transparency' | 'png-too-large' | 'over-long-edge'
    }

/**
 * Rules 1 and 2: what a bundled image may be stored as. WebP ships, AVIF is an
 * alternative the build may produce, and PNG survives only when the image
 * needs transparency and stays under 100 KB. Anything over the long edge cap
 * is refused rather than shipped at the wrong size.
 */
export function bundledImageVerdict(image: ImageFacts): BundledImageVerdict {
  const notes: string[] = []
  if (!fitsLongEdge(image.width, image.height, IMAGE_RULES.backgroundLongEdge)) {
    return { ok: false, reason: 'over-long-edge' }
  }
  if (image.format === 'webp' || image.format === 'avif') {
    return { ok: true, store: image.format, convert: false, notes }
  }
  if (image.format === 'png') {
    if (!image.hasAlpha) return { ok: false, reason: 'png-without-transparency' }
    if (image.bytes > IMAGE_RULES.pngTransparencyMaxBytes)
      return { ok: false, reason: 'png-too-large' }
    return { ok: true, store: 'png', convert: false, notes }
  }
  if (image.format === 'jpeg' || image.format === 'heic' || image.format === 'tiff') {
    notes.push('converted to WebP for the bundle')
    return { ok: true, store: 'webp', convert: true, notes }
  }
  return { ok: false, reason: 'unsupported-format' }
}

export type UploadPlan =
  | {
      ok: true
      /** Rule 3: always WebP, always at the fixed quality. */
      store: 'webp'
      quality: number
      /** Rule 7: an animated file keeps its first frame and says so. */
      firstFrameOnly: boolean
      notes: string[]
    }
  | { ok: false; reason: 'unsupported-format' | 'converted-too-large'; resultingBytes?: number }

/**
 * Rules 3, 6 and 7 for a user upload. `convertedBytes` is the size the
 * pipeline produced, so the cap is applied AFTER conversion; passing it as
 * undefined means the pipeline has not run yet and no cap is claimed.
 */
export function uploadPlan(
  image: ImageFacts,
  convertedBytes?: number,
  maxBytes?: number,
): UploadPlan {
  // AVIF is a bundle format, not something the picker accepts from a user.
  if (image.format === 'avif') return { ok: false, reason: 'unsupported-format' }
  const notes: string[] = []
  if (image.format === 'heic' || image.format === 'tiff') {
    notes.push('original format is not kept')
  }
  if (image.animated) notes.push('animated: first frame kept')
  if (maxBytes !== undefined && convertedBytes !== undefined && convertedBytes > maxBytes) {
    return { ok: false, reason: 'converted-too-large', resultingBytes: convertedBytes }
  }
  return {
    ok: true,
    store: 'webp',
    quality: IMAGE_RULES.uploadQuality,
    firstFrameOnly: Boolean(image.animated),
    notes,
  }
}
